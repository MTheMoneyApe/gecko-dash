const PRO_BASE = 'https://pro-api.coingecko.com/api/v3';
const DEMO_BASE = 'https://api.coingecko.com/api/v3';
const GECKOTERMINAL_BASE = 'https://api.geckoterminal.com/api/v2';

const SOLANA_MINT_REGEX = /^[1-9A-HJ-NP-Za-km-z]{32,44}$/;
const RESPONSE_CACHE_TTL_MS = 30_000;
const AUTH_FALLBACK_STATUSES = new Set([400, 401, 403]);

type CgAuthTier = 'pro' | 'demo';
type CgResolvedTier = CgAuthTier | 'public';
type TokenSource =
  | 'coingecko-analyst'
  | 'coingecko-demo'
  | 'coingecko-public'
  | 'coingecko-onchain'
  | 'fallback';

interface TokenPayload {
  id: string;
  symbol: string;
  name: string;
  address: string;
  image: string;
  priceUsd: number;
  priceChange24h: number;
  volume24h: number;
  source: TokenSource;
  cached: boolean;
  feedStatus: 'LIVE' | 'CACHÉ' | 'DEMO';
}

interface HttpStatusError extends Error {
  status: number;
}

const KNOWN_IDS: Record<
  string,
  { id: string; symbol: string; name: string; address: string; image: string }
> = {
  SOL: {
    id: 'solana',
    symbol: 'SOL',
    name: 'Solana',
    address: 'So11111111111111111111111111111111111111112',
    image: 'https://assets.coingecko.com/coins/images/4128/small/solana.png',
  },
  BONK: {
    id: 'bonk',
    symbol: 'BONK',
    name: 'Bonk',
    address: 'DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263',
    image: 'https://assets.coingecko.com/coins/images/28600/small/bonk.jpg',
  },
  WIF: {
    id: 'dogwifcoin',
    symbol: 'WIF',
    name: 'dogwifhat',
    address: 'EKpQGSJtjMFqKZ9KQanSqYXRcF8fBopzLHYxdM65zcjm',
    image: 'https://assets.coingecko.com/coins/images/33566/small/dogwifhat.jpg',
  },
  JUP: {
    id: 'jupiter-exchange-solana',
    symbol: 'JUP',
    name: 'Jupiter',
    address: 'JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN',
    image: 'https://assets.coingecko.com/coins/images/34188/small/jup.png',
  },
  POPCAT: {
    id: 'popcat',
    symbol: 'POPCAT',
    name: 'Popcat',
    address: '7GCihgDB8fe6KNjn2MYtkzZcRjQy3t9GHdC8uHYmW2hr',
    image: 'https://assets.coingecko.com/coins/images/33760/small/popcat.jpg',
  },
};

// Warm-lambda caches (tier auto-detection + short-lived market response cache)
let cachedTier: { apiKey: string; tier: CgAuthTier } | null = null;
const responseCache = new Map<
  string,
  { data: TokenPayload | TokenPayload[]; expiresAt: number }
>();

export function resetTokenProxyStateForTests(): void {
  cachedTier = null;
  responseCache.clear();
}

function createHttpError(status: number): HttpStatusError {
  const err = new Error(`HTTP ${status}`) as HttpStatusError;
  err.status = status;
  return err;
}

function isAuthTierMismatchError(err: unknown): boolean {
  const status = (err as { status?: unknown })?.status;
  return typeof status === 'number' && AUTH_FALLBACK_STATUSES.has(status);
}

async function fetchJson(url: string, headers: Record<string, string> = {}): Promise<any> {
  const response = await fetch(url, { headers });
  if (!response.ok) {
    throw createHttpError(response.status);
  }
  return response.json();
}

function tierToSource(tier: CgResolvedTier): TokenSource {
  if (tier === 'pro') return 'coingecko-analyst';
  if (tier === 'demo') return 'coingecko-demo';
  return 'coingecko-public';
}

function getTierConfig(tier: CgAuthTier, apiKey: string): {
  base: string;
  headers: Record<string, string>;
} {
  if (tier === 'pro') {
    return { base: PRO_BASE, headers: { 'x-cg-pro-api-key': apiKey } };
  }
  return { base: DEMO_BASE, headers: { 'x-cg-demo-api-key': apiKey } };
}

/**
 * Fetch CoinGecko v3 JSON with automatic Pro -> Demo fallback on HTTP 400/401/403
 * and warm-lambda tier caching, plus unauthenticated public fallback.
 */
async function fetchCoinGeckoJson(
  path: string,
  apiKey?: string
): Promise<{ json: any; tier: CgResolvedTier }> {
  if (apiKey) {
    const primary: CgAuthTier =
      cachedTier && cachedTier.apiKey === apiKey ? cachedTier.tier : 'pro';
    const secondary: CgAuthTier = primary === 'pro' ? 'demo' : 'pro';

    try {
      const cfg = getTierConfig(primary, apiKey);
      const json = await fetchJson(`${cfg.base}${path}`, cfg.headers);
      cachedTier = { apiKey, tier: primary };
      return { json, tier: primary };
    } catch (primaryErr) {
      if (isAuthTierMismatchError(primaryErr)) {
        try {
          const cfg = getTierConfig(secondary, apiKey);
          const json = await fetchJson(`${cfg.base}${path}`, cfg.headers);
          cachedTier = { apiKey, tier: secondary };
          return { json, tier: secondary };
        } catch {
          // Fall through to unauthenticated public fallback below
        }
      }
    }
  }

  const pubJson = await fetchJson(`${DEMO_BASE}${path}`);
  return { json: pubJson, tier: 'public' };
}

async function fetchOnchainTokenByMint(
  mint: string,
  apiKey?: string
): Promise<TokenPayload | null> {
  const onchainPath = `/onchain/networks/solana/tokens/${encodeURIComponent(mint)}`;

  const parseOnchain = (json: any): TokenPayload | null => {
    const attr = json?.data?.attributes;
    if (!attr) return null;
    const priceUsd = parseFloat(attr.price_usd ?? '0');
    const change24h = parseFloat(
      attr.price_change_percentage?.h24 ?? attr.price_change_percentage_24h ?? '0'
    );
    const volume24h = parseFloat(attr.volume_usd?.h24 ?? '0');
    return {
      id: attr.coingecko_coin_id || mint,
      symbol: (attr.symbol || 'SPL').toUpperCase(),
      name: attr.name || 'Solana Token',
      address: mint,
      image: attr.image_url || '',
      priceUsd: Number.isFinite(priceUsd) ? priceUsd : 0,
      priceChange24h: Number.isFinite(change24h) ? change24h : 0,
      volume24h: Number.isFinite(volume24h) ? volume24h : 0,
      source: 'coingecko-onchain',
      cached: false,
      feedStatus: 'LIVE',
    };
  };

  if (apiKey) {
    const primary: CgAuthTier =
      cachedTier && cachedTier.apiKey === apiKey ? cachedTier.tier : 'pro';
    const secondary: CgAuthTier = primary === 'pro' ? 'demo' : 'pro';

    try {
      const cfg = getTierConfig(primary, apiKey);
      const json = await fetchJson(`${cfg.base}${onchainPath}`, cfg.headers);
      cachedTier = { apiKey, tier: primary };
      const parsed = parseOnchain(json);
      if (parsed) return parsed;
    } catch (primaryErr) {
      if (isAuthTierMismatchError(primaryErr)) {
        try {
          const cfg = getTierConfig(secondary, apiKey);
          const json = await fetchJson(`${cfg.base}${onchainPath}`, cfg.headers);
          cachedTier = { apiKey, tier: secondary };
          const parsed = parseOnchain(json);
          if (parsed) return parsed;
        } catch {
          // Fall through to GeckoTerminal public onchain endpoint
        }
      }
    }
  }

  try {
    const json = await fetchJson(
      `${GECKOTERMINAL_BASE}/networks/solana/tokens/${encodeURIComponent(mint)}`
    );
    return parseOnchain(json);
  } catch {
    return null;
  }
}

async function searchGeckoTerminalSolanaPool(query: string): Promise<TokenPayload | null> {
  try {
    const json = await fetchJson(
      `${GECKOTERMINAL_BASE}/search/pools?query=${encodeURIComponent(query)}&network=solana`
    );
    const pools = Array.isArray(json?.data) ? json.data : [];
    if (pools.length === 0) return null;

    const pool = pools[0];
    const attr = pool?.attributes ?? {};
    const baseTokenId: string = pool?.relationships?.base_token?.data?.id ?? '';
    const address = baseTokenId.startsWith('solana_')
      ? baseTokenId.replace('solana_', '')
      : '';
    const priceUsd = parseFloat(attr.base_token_price_usd ?? '0');
    const change24h = parseFloat(attr.price_change_percentage?.h24 ?? '0');
    const volume24h = parseFloat(attr.volume_usd?.h24 ?? '0');
    const poolName: string = attr.name ?? query;
    const symbol = poolName.split('/')[0]?.trim().toUpperCase() || query.toUpperCase();

    return {
      id: address || symbol.toLowerCase(),
      symbol,
      name: symbol,
      address,
      image: '',
      priceUsd: Number.isFinite(priceUsd) ? priceUsd : 0,
      priceChange24h: Number.isFinite(change24h) ? change24h : 0,
      volume24h: Number.isFinite(volume24h) ? volume24h : 0,
      source: 'coingecko-onchain',
      cached: false,
      feedStatus: 'LIVE',
    };
  } catch {
    return null;
  }
}

function markAsCached<T extends TokenPayload | TokenPayload[]>(payload: T): T {
  if (Array.isArray(payload)) {
    return payload.map((item) => ({
      ...item,
      cached: true,
      feedStatus: item.source === 'fallback' ? 'DEMO' : 'CACHÉ',
    })) as T;
  }
  return {
    ...payload,
    cached: true,
    feedStatus: payload.source === 'fallback' ? 'DEMO' : 'CACHÉ',
  } as T;
}

const SAFE_QUERY_REGEX = /^[a-zA-Z0-9._-]{1,64}$/;
const ALLOWED_QUERY_KEYS = new Set([
  'q',
  'ticker',
  'symbol',
  'mint',
  'id',
  'query',
  'search',
  'address',
  'batch',
  'refresh',
]);
const TOKEN_PARAM_KEYS = ['q', 'ticker', 'symbol', 'mint', 'id', 'query', 'search', 'address'] as const;

export function sanitizeTokenQuery(raw: unknown): string | null {
  const str = Array.isArray(raw) ? raw[0] : raw;
  if (typeof str !== 'string') return 'SOL';
  const trimmed = str.trim();
  if (!trimmed) return 'SOL';
  if (trimmed.toLowerCase().includes('%2e') || trimmed.includes('/') || trimmed.includes('\\')) {
    return null;
  }
  let decoded = trimmed;
  try {
    decoded = decodeURIComponent(trimmed);
  } catch {
    return null;
  }
  if (
    decoded.includes('..') ||
    decoded.includes('/') ||
    decoded.includes('\\') ||
    !SAFE_QUERY_REGEX.test(decoded)
  ) {
    return null;
  }
  return decoded;
}

export default async function handler(req: any, res: any) {
  const rawQueryObj = (req?.query && typeof req.query === 'object' ? req.query : {}) as Record<
    string,
    unknown
  >;

  for (const key of Object.keys(rawQueryObj)) {
    if (!ALLOWED_QUERY_KEYS.has(key)) {
      return res.status(400).json({ error: `Invalid query parameter: ${key}` });
    }
  }

  const rawBatch = Array.isArray(rawQueryObj.batch) ? rawQueryObj.batch[0] : rawQueryObj.batch;
  if (
    rawBatch !== undefined &&
    rawBatch !== 'true' &&
    rawBatch !== '1' &&
    rawBatch !== 'false' &&
    rawBatch !== '0'
  ) {
    return res.status(400).json({ error: 'Invalid batch parameter.' });
  }
  const isBatch = rawBatch === 'true' || rawBatch === '1';

  const rawRefresh = Array.isArray(rawQueryObj.refresh)
    ? rawQueryObj.refresh[0]
    : rawQueryObj.refresh;
  if (
    rawRefresh !== undefined &&
    rawRefresh !== 'true' &&
    rawRefresh !== '1' &&
    rawRefresh !== 'false' &&
    rawRefresh !== '0'
  ) {
    return res.status(400).json({ error: 'Invalid refresh parameter.' });
  }
  const forceRefresh = rawRefresh === 'true' || rawRefresh === '1';

  let resolvedQuery: string | null = null;
  for (const key of TOKEN_PARAM_KEYS) {
    if (rawQueryObj[key] !== undefined) {
      const sanitized = sanitizeTokenQuery(rawQueryObj[key]);
      if (!sanitized) {
        return res.status(400).json({ error: `Invalid ${key} parameter.` });
      }
      if (!resolvedQuery) {
        resolvedQuery = sanitized;
      }
    }
  }

  const query = resolvedQuery ?? 'SOL';
  const apiKey = process.env.COINGECKO_API_KEY?.trim() || undefined;
  const cacheControl = forceRefresh
    ? 'no-store'
    : 's-maxage=30, stale-while-revalidate=60';

  if (isBatch) {
    const cacheKey = 'batch';
    if (!forceRefresh) {
      const cached = responseCache.get(cacheKey);
      if (cached && cached.expiresAt > Date.now() && Array.isArray(cached.data)) {
        res.setHeader('Cache-Control', cacheControl);
        return res.status(200).json(markAsCached(cached.data));
      }
    }

    const orderedKeys = ['SOL', 'BONK', 'WIF', 'JUP', 'POPCAT'] as const;
    const idsParam = orderedKeys.map((k) => KNOWN_IDS[k].id).join(',');
    const batchPath = `/simple/price?ids=${encodeURIComponent(
      idsParam
    )}&vs_currencies=usd&include_24hr_change=true&include_24hr_vol=true`;

    try {
      const { json, tier } = await fetchCoinGeckoJson(batchPath, apiKey);
      const source = tierToSource(tier);
      const list: TokenPayload[] = orderedKeys.map((sym) => {
        const meta = KNOWN_IDS[sym];
        const entry = json?.[meta.id];
        const hasPrice = typeof entry?.usd === 'number';
        return {
          id: meta.id,
          symbol: meta.symbol,
          name: meta.name,
          address: meta.address,
          image: meta.image,
          priceUsd: hasPrice ? entry.usd : 0,
          priceChange24h: typeof entry?.usd_24h_change === 'number' ? entry.usd_24h_change : 0,
          volume24h: typeof entry?.usd_24h_vol === 'number' ? entry.usd_24h_vol : 0,
          source: hasPrice ? source : 'fallback',
          cached: false,
          feedStatus: hasPrice ? 'LIVE' : 'DEMO',
        };
      });

      if (list.some((item) => item.source !== 'fallback')) {
        responseCache.set(cacheKey, {
          data: list,
          expiresAt: Date.now() + RESPONSE_CACHE_TTL_MS,
        });
      }

      res.setHeader('Cache-Control', cacheControl);
      return res.status(200).json(list);
    } catch {
      res.setHeader('Cache-Control', 'no-store');
      return res.status(502).json({ error: 'CoinGecko batch unavailable' });
    }
  }

  const cacheKey = `q:${query.toUpperCase()}`;
  if (!forceRefresh) {
    const cached = responseCache.get(cacheKey);
    if (cached && cached.expiresAt > Date.now() && !Array.isArray(cached.data)) {
      res.setHeader('Cache-Control', cacheControl);
      return res.status(200).json(markAsCached(cached.data));
    }
  }

  const isMint = SOLANA_MINT_REGEX.test(query);

  if (isMint) {
    const onchain = await fetchOnchainTokenByMint(query, apiKey);
    if (onchain) {
      responseCache.set(cacheKey, {
        data: onchain,
        expiresAt: Date.now() + RESPONSE_CACHE_TTL_MS,
      });
      res.setHeader('Cache-Control', cacheControl);
      return res.status(200).json(onchain);
    }
  } else {
    try {
      const known = KNOWN_IDS[query.toUpperCase()];
      let coinId = known?.id;
      let symbol = known?.symbol ?? query.toUpperCase();
      let name = known?.name ?? query;
      let image = known?.image ?? '';
      const address = known?.address ?? '';

      if (!coinId) {
        const { json: searchJson } = await fetchCoinGeckoJson(
          `/search?query=${encodeURIComponent(query)}`,
          apiKey
        );
        const coins = Array.isArray(searchJson?.coins) ? searchJson.coins : [];
        if (coins.length > 0) {
          const match =
            coins.find((c: any) => c.symbol?.toUpperCase() === query.toUpperCase()) ?? coins[0];
          coinId = match.id;
          symbol = (match.symbol || symbol).toUpperCase();
          name = match.name || name;
          image = match.large || match.thumb || '';
        }
      }

      if (coinId) {
        const { json: priceJson, tier } = await fetchCoinGeckoJson(
          `/simple/price?ids=${encodeURIComponent(
            coinId
          )}&vs_currencies=usd&include_24hr_change=true&include_24hr_vol=true`,
          apiKey
        );
        const entry = priceJson?.[coinId];
        if (entry && typeof entry.usd === 'number') {
          const payload: TokenPayload = {
            id: coinId,
            symbol,
            name,
            address,
            image,
            priceUsd: entry.usd,
            priceChange24h: typeof entry.usd_24h_change === 'number' ? entry.usd_24h_change : 0,
            volume24h: typeof entry.usd_24h_vol === 'number' ? entry.usd_24h_vol : 0,
            source: tierToSource(tier),
            cached: false,
            feedStatus: 'LIVE',
          };
          responseCache.set(cacheKey, {
            data: payload,
            expiresAt: Date.now() + RESPONSE_CACHE_TTL_MS,
          });
          res.setHeader('Cache-Control', cacheControl);
          return res.status(200).json(payload);
        }
      }
    } catch {
      // Fall through to GeckoTerminal pool search
    }

    const poolToken = await searchGeckoTerminalSolanaPool(query);
    if (poolToken) {
      responseCache.set(cacheKey, {
        data: poolToken,
        expiresAt: Date.now() + RESPONSE_CACHE_TTL_MS,
      });
      res.setHeader('Cache-Control', cacheControl);
      return res.status(200).json(poolToken);
    }
  }

  res.setHeader('Cache-Control', 'no-store');
  return res.status(200).json({
    id: query.toLowerCase(),
    symbol: query.toUpperCase().slice(0, 8),
    name: query.toUpperCase(),
    address: isMint ? query : '',
    image: KNOWN_IDS[query.toUpperCase()]?.image ?? '',
    priceUsd: 0.0042,
    priceChange24h: 12.4,
    volume24h: 125000,
    source: 'fallback',
    cached: false,
    feedStatus: 'DEMO',
  });
}
