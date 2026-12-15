import type { LiveTokenData, TokenDataSource } from '../types/game';

const PUBLIC_CG_BASE = 'https://api.coingecko.com/api/v3';
const GECKOTERMINAL_BASE = 'https://api.geckoterminal.com/api/v2';

const CACHE_TTL_MS = 60_000;
const cache = new Map<string, { data: LiveTokenData; expiresAt: number }>();

export const QUICK_TOKEN_SYMBOLS = ['SOL', 'BONK', 'WIF', 'JUP', 'POPCAT'] as const;

interface KnownSolanaToken {
  id: string;
  symbol: string;
  name: string;
  address: string;
  image: string;
  fallbackPrice: number;
  fallbackChange24h: number;
  fallbackVolume24h: number;
}

export const KNOWN_SOLANA_TOKENS: Record<string, KnownSolanaToken> = {
  SOL: {
    id: 'solana',
    symbol: 'SOL',
    name: 'Solana',
    address: 'So11111111111111111111111111111111111111112',
    image: 'https://assets.coingecko.com/coins/images/4128/small/solana.png',
    fallbackPrice: 184.2,
    fallbackChange24h: 3.4,
    fallbackVolume24h: 3_420_000_000,
  },
  BONK: {
    id: 'bonk',
    symbol: 'BONK',
    name: 'Bonk',
    address: 'DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263',
    image: 'https://assets.coingecko.com/coins/images/28600/small/bonk.jpg',
    fallbackPrice: 0.000031,
    fallbackChange24h: 14.2,
    fallbackVolume24h: 412_000_000,
  },
  WIF: {
    id: 'dogwifcoin',
    symbol: 'WIF',
    name: 'dogwifhat',
    address: 'EKpQGSJtjMFqKZ9KQanSqYXRcF8fBopzLHYxdM65zcjm',
    image: 'https://assets.coingecko.com/coins/images/33566/small/dogwifhat.jpg',
    fallbackPrice: 2.18,
    fallbackChange24h: -6.4,
    fallbackVolume24h: 385_000_000,
  },
  JUP: {
    id: 'jupiter-exchange-solana',
    symbol: 'JUP',
    name: 'Jupiter',
    address: 'JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN',
    image: 'https://assets.coingecko.com/coins/images/34188/small/jup.png',
    fallbackPrice: 1.09,
    fallbackChange24h: 8.7,
    fallbackVolume24h: 195_000_000,
  },
  POPCAT: {
    id: 'popcat',
    symbol: 'POPCAT',
    name: 'Popcat',
    address: '7GCihgDB8fe6KNjn2MYtkzZcRjQy3t9GHdC8uHYmW2hr',
    image: 'https://assets.coingecko.com/coins/images/33760/small/popcat.jpg',
    fallbackPrice: 1.42,
    fallbackChange24h: 22.5,
    fallbackVolume24h: 164_000_000,
  },
};

const SOLANA_MINT_REGEX = /^[1-9A-HJ-NP-Za-km-z]{32,44}$/;

export function isSolanaMintAddress(input: string): boolean {
  return SOLANA_MINT_REGEX.test(input.trim());
}

export function formatUsdPrice(price: number): string {
  if (!Number.isFinite(price) || price <= 0) return '$0.00';
  if (price >= 1) {
    return `$${price.toLocaleString('en-US', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })}`;
  }
  if (price >= 0.01) return `$${price.toFixed(4)}`;
  if (price >= 0.0001) return `$${price.toFixed(6)}`;
  return `$${price.toFixed(8)}`;
}

async function fetchJsonWithTimeout(
  url: string,
  options: { timeoutMs?: number; forceRefresh?: boolean } = {}
) {
  const { timeoutMs = 6000, forceRefresh = false } = options;
  const controller = new AbortController();
  const id = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      signal: controller.signal,
      cache: forceRefresh ? 'no-store' : 'default',
    });
    if (!res.ok) {
      throw new Error(`HTTP ${res.status}`);
    }
    const contentType = res.headers.get('content-type') ?? '';
    if (url.startsWith('/api/') && contentType && !contentType.includes('application/json')) {
      throw new Error('Non-JSON response from /api proxy');
    }
    const payload = await res.json();
    if (url.startsWith('/api/token')) {
      const items = Array.isArray(payload) ? payload : [payload];
      const cdnCached =
        !forceRefresh &&
        (Number(res.headers.get('age')) > 0 ||
          ['HIT', 'STALE'].includes(res.headers.get('x-vercel-cache') ?? ''));
      for (const quote of items) {
        if (!quote || typeof quote !== 'object') continue;
        if (forceRefresh && quote.source !== 'fallback') {
          quote.cached = false;
          quote.feedStatus = 'LIVE';
        } else if (cdnCached && quote.source !== 'fallback') {
          quote.cached = true;
          quote.feedStatus = 'CACHÉ';
        }
      }
    }
    return payload;
  } finally {
    clearTimeout(id);
  }
}

async function fetchFromCoinGeckoSimple(
  coinId: string,
  meta: { symbol: string; name: string; address: string; image: string },
  forceRefresh = false
): Promise<LiveTokenData> {
  const url = `${PUBLIC_CG_BASE}/simple/price?ids=${encodeURIComponent(
    coinId
  )}&vs_currencies=usd&include_24hr_change=true&include_24hr_vol=true`;

  const json = await fetchJsonWithTimeout(url, { forceRefresh });
  const entry = json?.[coinId];
  if (!entry || typeof entry.usd !== 'number') {
    throw new Error('Missing price entry in /simple/price');
  }

  return {
    id: coinId,
    symbol: meta.symbol.toUpperCase(),
    name: meta.name,
    address: meta.address,
    image: meta.image,
    priceUsd: entry.usd,
    priceChange24h: typeof entry.usd_24h_change === 'number' ? entry.usd_24h_change : 0,
    volume24h: typeof entry.usd_24h_vol === 'number' ? entry.usd_24h_vol : 0,
    source: 'coingecko-public',
    cached: false,
    feedStatus: 'LIVE',
  };
}

async function searchCoinGeckoBySymbol(
  query: string,
  forceRefresh = false
): Promise<LiveTokenData> {
  const searchUrl = `${PUBLIC_CG_BASE}/search?query=${encodeURIComponent(query)}`;
  const searchJson = await fetchJsonWithTimeout(searchUrl, { forceRefresh });
  const coins = Array.isArray(searchJson?.coins) ? searchJson.coins : [];
  if (coins.length === 0) {
    throw new Error('No coins found in /search');
  }

  const upper = query.trim().toUpperCase();
  const match =
    coins.find((c: { symbol?: string }) => c.symbol?.toUpperCase() === upper) ?? coins[0];

  const known = KNOWN_SOLANA_TOKENS[match.symbol?.toUpperCase() ?? ''];
  return await fetchFromCoinGeckoSimple(
    match.id,
    {
      symbol: match.symbol ?? upper,
      name: match.name ?? upper,
      address: known?.address ?? '',
      image: match.large || match.thumb || known?.image || '',
    },
    forceRefresh
  );
}

async function fetchOnchainByAddress(
  address: string,
  forceRefresh = false
): Promise<LiveTokenData> {
  const url = `${GECKOTERMINAL_BASE}/networks/solana/tokens/${encodeURIComponent(address)}`;
  const json = await fetchJsonWithTimeout(url, { forceRefresh });
  const attr = json?.data?.attributes;
  if (!attr) {
    throw new Error('Invalid onchain token response');
  }

  const priceUsd = parseFloat(attr.price_usd ?? '0');
  const vol24 = parseFloat(attr.volume_usd?.h24 ?? '0');
  const change24h = parseFloat(
    attr.price_change_percentage?.h24 ?? attr.price_change_percentage_24h ?? '0'
  );

  const source: TokenDataSource = 'coingecko-onchain';

  return {
    id: attr.coingecko_coin_id || address,
    symbol: (attr.symbol || 'SPL').toUpperCase(),
    name: attr.name || 'Solana Token',
    address,
    image: attr.image_url || '',
    priceUsd: Number.isFinite(priceUsd) ? priceUsd : 0,
    priceChange24h: Number.isFinite(change24h) ? change24h : 0,
    volume24h: Number.isFinite(vol24) ? vol24 : 0,
    source,
    cached: false,
    feedStatus: 'LIVE',
  };
}

async function searchGeckoTerminalPool(
  query: string,
  forceRefresh = false
): Promise<LiveTokenData> {
  const url = `${GECKOTERMINAL_BASE}/search/pools?query=${encodeURIComponent(
    query
  )}&network=solana`;
  const json = await fetchJsonWithTimeout(url, { forceRefresh });
  const pools = Array.isArray(json?.data) ? json.data : [];
  if (pools.length === 0) {
    throw new Error('No Solana pools found on GeckoTerminal');
  }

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
}

function getLocalFallback(query: string): LiveTokenData {
  const upper = query.trim().toUpperCase();
  const known =
    KNOWN_SOLANA_TOKENS[upper] ??
    Object.values(KNOWN_SOLANA_TOKENS).find(
      (t) => t.address.toLowerCase() === query.trim().toLowerCase()
    );

  if (known) {
    return {
      id: known.id,
      symbol: known.symbol,
      name: known.name,
      address: known.address,
      image: known.image,
      priceUsd: known.fallbackPrice,
      priceChange24h: known.fallbackChange24h,
      volume24h: known.fallbackVolume24h,
      source: 'fallback',
      cached: false,
      feedStatus: 'DEMO',
    };
  }

  return {
    id: query.toLowerCase(),
    symbol: isSolanaMintAddress(query) ? 'SPL' : upper.slice(0, 8),
    name: isSolanaMintAddress(query) ? 'Solana Long Tail' : upper,
    address: isSolanaMintAddress(query) ? query.trim() : '',
    image: '',
    priceUsd: 0.0042,
    priceChange24h: 12.4,
    volume24h: 125_000,
    source: 'fallback',
    cached: false,
    feedStatus: 'DEMO',
  };
}

export async function fetchLiveSolanaToken(
  query: string,
  options: { forceRefresh?: boolean } = {}
): Promise<LiveTokenData> {
  const clean = query.trim();
  if (!clean) {
    return getLocalFallback('SOL');
  }

  const forceRefresh = Boolean(options.forceRefresh);
  const cacheKey = clean.toUpperCase();
  if (!forceRefresh) {
    const cached = cache.get(cacheKey);
    if (cached && cached.expiresAt > Date.now()) {
      return { ...cached.data, cached: true, feedStatus: 'CACHÉ' };
    }
  }

  const isMint = isSolanaMintAddress(clean);
  const known = KNOWN_SOLANA_TOKENS[clean.toUpperCase()];

  let result: LiveTokenData | null = null;

  // 1. Always route through our Vercel serverless proxy /api/token first (uses server-side COINGECKO_API_KEY)
  try {
    const proxyUrl = `/api/token?q=${encodeURIComponent(clean)}${forceRefresh ? '&refresh=1' : ''}`;
    const proxyData = await fetchJsonWithTimeout(proxyUrl, {
      timeoutMs: 6500,
      forceRefresh,
    });
    if (proxyData && proxyData.source !== 'fallback' && typeof proxyData.priceUsd === 'number') {
      const isCached = forceRefresh ? false : Boolean(proxyData.cached);
      result = {
        ...(proxyData as LiveTokenData),
        cached: isCached,
        feedStatus: isCached ? 'CACHÉ' : 'LIVE',
      };
    }
  } catch {
    result = null;
  }

  // 2. Graceful fallback if /api/token is unreachable (e.g., plain `vite dev`)
  if (!result) {
    try {
      if (isMint) {
        result = await fetchOnchainByAddress(clean, forceRefresh);
      } else if (known) {
        result = await fetchFromCoinGeckoSimple(known.id, known, forceRefresh);
      } else {
        try {
          result = await searchCoinGeckoBySymbol(clean, forceRefresh);
        } catch {
          result = await searchGeckoTerminalPool(clean, forceRefresh);
        }
      }
    } catch {
      if (!isMint) {
        try {
          result = await searchGeckoTerminalPool(clean, forceRefresh);
        } catch {
          result = null;
        }
      }
    }
  }

  if (!result) {
    return getLocalFallback(clean);
  }

  if (result.source !== 'fallback') {
    cache.set(cacheKey, {
      data: { ...result, cached: false, feedStatus: 'LIVE' },
      expiresAt: Date.now() + CACHE_TTL_MS,
    });
  }
  return result;
}

export async function fetchQuickTokens(
  forceRefresh: boolean | { forceRefresh?: boolean } = false
): Promise<LiveTokenData[]> {
  const force = typeof forceRefresh === 'boolean' ? forceRefresh : Boolean(forceRefresh?.forceRefresh);

  if (!force) {
    const cachedAll = QUICK_TOKEN_SYMBOLS.map((sym) => cache.get(sym));
    if (cachedAll.every((c) => c && c.expiresAt > Date.now())) {
      return cachedAll.map((c) => ({ ...c!.data, cached: true, feedStatus: 'CACHÉ' }));
    }
  }

  // 1. Always route through our Vercel serverless proxy /api/token?batch=true first
  try {
    const proxyUrl = `/api/token?batch=true${force ? '&refresh=1' : ''}`;
    const batchData = await fetchJsonWithTimeout(proxyUrl, {
      timeoutMs: 7000,
      forceRefresh: force,
    });
    if (
      Array.isArray(batchData) &&
      batchData.length > 0 &&
      batchData.some((item) => item && item.source !== 'fallback')
    ) {
      const list: LiveTokenData[] = (batchData as LiveTokenData[]).map((item) => {
        if (item.source === 'fallback') {
          return { ...item, cached: false, feedStatus: 'DEMO' };
        }
        const isCached = force ? false : Boolean(item.cached);
        return {
          ...item,
          cached: isCached,
          feedStatus: isCached ? 'CACHÉ' : 'LIVE',
        };
      });

      list.forEach((item) => {
        if (item?.symbol && item.source !== 'fallback') {
          cache.set(item.symbol.toUpperCase(), {
            data: { ...item, cached: false, feedStatus: 'LIVE' },
            expiresAt: Date.now() + 30_000,
          });
        }
      });
      return list;
    }
  } catch {
    // Fallback below if /api/token is unreachable (e.g., plain `vite dev`)
  }

  // 2. Graceful fallback for plain `vite dev` when /api/token is not running
  try {
    const idsParam = QUICK_TOKEN_SYMBOLS.map((s) => KNOWN_SOLANA_TOKENS[s].id).join(',');
    const url = `${PUBLIC_CG_BASE}/simple/price?ids=${encodeURIComponent(
      idsParam
    )}&vs_currencies=usd&include_24hr_change=true&include_24hr_vol=true`;
    const json = await fetchJsonWithTimeout(url, { timeoutMs: 6500, forceRefresh: force });
    const list: LiveTokenData[] = QUICK_TOKEN_SYMBOLS.map((sym) => {
      const meta = KNOWN_SOLANA_TOKENS[sym];
      const entry = json?.[meta.id];
      const hasPrice = typeof entry?.usd === 'number';
      const item: LiveTokenData = {
        id: meta.id,
        symbol: meta.symbol,
        name: meta.name,
        address: meta.address,
        image: meta.image,
        priceUsd: hasPrice ? entry.usd : meta.fallbackPrice,
        priceChange24h:
          typeof entry?.usd_24h_change === 'number'
            ? entry.usd_24h_change
            : meta.fallbackChange24h,
        volume24h:
          typeof entry?.usd_24h_vol === 'number'
            ? entry.usd_24h_vol
            : meta.fallbackVolume24h,
        source: hasPrice ? 'coingecko-public' : 'fallback',
        cached: false,
        feedStatus: hasPrice ? 'LIVE' : 'DEMO',
      };
      if (hasPrice) {
        cache.set(sym, { data: item, expiresAt: Date.now() + 30_000 });
      }
      return item;
    });
    return list;
  } catch {
    const results = await Promise.all(
      QUICK_TOKEN_SYMBOLS.map((sym) => fetchLiveSolanaToken(sym, { forceRefresh: force }))
    );
    return results;
  }
}
