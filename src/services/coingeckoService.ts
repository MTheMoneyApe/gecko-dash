import type { LiveTokenData, TokenDataSource } from '../types/game';

const PRO_BASE = 'https://pro-api.coingecko.com/api/v3';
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
  if (price >= 1) return `$${price.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  if (price >= 0.01) return `$${price.toFixed(4)}`;
  if (price >= 0.0001) return `$${price.toFixed(6)}`;
  return `$${price.toFixed(8)}`;
}

function getApiKey(): string | undefined {
  if (!import.meta.env.DEV) return undefined;
  const key = import.meta.env.VITE_COINGECKO_API_KEY;
  return typeof key === 'string' && key.trim().length > 0 ? key.trim() : undefined;
}

function buildProHeaders(usePro: boolean, apiKey?: string): Record<string, string> {
  if (import.meta.env.DEV && usePro && apiKey) {
    return { 'x-cg-pro-api-key': apiKey };
  }
  return {};
}

async function fetchJsonWithTimeout(url: string, headers: Record<string, string> = {}, timeoutMs = 6000) {
  const controller = new AbortController();
  const id = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, { headers, signal: controller.signal });
    if (!res.ok) {
      throw new Error(`HTTP ${res.status}`);
    }
    const payload = await res.json();
    if (url.startsWith('/api/token') && (Number(res.headers.get('age')) > 0 ||
        ['HIT', 'STALE'].includes(res.headers.get('x-vercel-cache') ?? ''))) {
      for (const quote of Array.isArray(payload) ? payload : [payload]) quote.cached = true;
    }
    return payload;
  } finally {
    clearTimeout(id);
  }
}

async function fetchFromCoinGeckoSimple(
  coinId: string,
  meta: { symbol: string; name: string; address: string; image: string },
  usePro: boolean,
  apiKey?: string
): Promise<LiveTokenData> {
  const base = usePro ? PRO_BASE : PUBLIC_CG_BASE;
  const headers = buildProHeaders(usePro, apiKey);
  const url = `${base}/simple/price?ids=${encodeURIComponent(
    coinId
  )}&vs_currencies=usd&include_24hr_change=true&include_24hr_vol=true`;

  const json = await fetchJsonWithTimeout(url, headers);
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
    source: usePro ? 'coingecko-analyst' : 'coingecko-public',
  };
}

async function searchCoinGeckoBySymbol(
  query: string,
  usePro: boolean,
  apiKey?: string
): Promise<LiveTokenData> {
  const base = usePro ? PRO_BASE : PUBLIC_CG_BASE;
  const headers = buildProHeaders(usePro, apiKey);
  const searchUrl = `${base}/search?query=${encodeURIComponent(query)}`;
  const searchJson = await fetchJsonWithTimeout(searchUrl, headers);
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
    usePro,
    apiKey
  );
}

async function fetchOnchainByAddress(
  address: string,
  usePro: boolean,
  apiKey?: string
): Promise<LiveTokenData> {
  const base = usePro ? `${PRO_BASE}/onchain` : GECKOTERMINAL_BASE;
  const headers = buildProHeaders(usePro, apiKey);
  const url = `${base}/networks/solana/tokens/${encodeURIComponent(address)}`;
  const json = await fetchJsonWithTimeout(url, headers);
  const attr = json?.data?.attributes;
  if (!attr) {
    throw new Error('Invalid onchain token response');
  }

  const priceUsd = parseFloat(attr.price_usd ?? '0');
  const vol24 = parseFloat(attr.volume_usd?.h24 ?? '0');
  // Check if pools/price_change_percentage exist, otherwise default to 0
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
  };
}

async function searchGeckoTerminalPool(query: string): Promise<LiveTokenData> {
  const url = `${GECKOTERMINAL_BASE}/search/pools?query=${encodeURIComponent(
    query
  )}&network=solana`;
  const json = await fetchJsonWithTimeout(url);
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

  const cacheKey = clean.toUpperCase();
  if (!options.forceRefresh) {
    const cached = cache.get(cacheKey);
    if (cached && cached.expiresAt > Date.now()) {
      return { ...cached.data, cached: true };
    }
  }

  const apiKey = getApiKey();
  const isMint = isSolanaMintAddress(clean);
  const known = KNOWN_SOLANA_TOKENS[clean.toUpperCase()];

  let result: LiveTokenData | null = null;

  // 0. In production, use the Vercel serverless proxy /api/token?q=
  if (import.meta.env.PROD) {
    try {
      const proxyData = await fetchJsonWithTimeout(
        `/api/token?q=${encodeURIComponent(clean)}`
      );
      if (proxyData && proxyData.source !== 'fallback' && typeof proxyData.priceUsd === 'number') {
        result = proxyData as LiveTokenData;
      }
    } catch {
      result = null;
    }
  }

  // 1. In dev (or if proxy unavailable), try Pro API if VITE_COINGECKO_API_KEY is configured
  if (!result && apiKey) {
    try {
      if (isMint) {
        result = await fetchOnchainByAddress(clean, true, apiKey);
      } else if (known) {
        result = await fetchFromCoinGeckoSimple(known.id, known, true, apiKey);
      } else {
        result = await searchCoinGeckoBySymbol(clean, true, apiKey);
      }
    } catch {
      result = null;
    }
  }

  // 2. Fallback to Public CoinGecko / GeckoTerminal Onchain API
  if (!result) {
    try {
      if (isMint) {
        result = await fetchOnchainByAddress(clean, false);
      } else if (known) {
        result = await fetchFromCoinGeckoSimple(known.id, known, false);
      } else {
        try {
          result = await searchCoinGeckoBySymbol(clean, false);
        } catch {
          result = await searchGeckoTerminalPool(clean);
        }
      }
    } catch {
      // 3. Final fallback to GeckoTerminal pool search if CoinGecko public fails
      if (!isMint) {
        try {
          result = await searchGeckoTerminalPool(clean);
        } catch {
          result = null;
        }
      }
    }
  }

  if (!result) {
    result = getLocalFallback(clean);
  }

  cache.set(cacheKey, { data: result, expiresAt: Date.now() + CACHE_TTL_MS });
  return result;
}

export async function fetchQuickTokens(forceRefresh = false): Promise<LiveTokenData[]> {
  if (!forceRefresh) {
    const cachedAll = QUICK_TOKEN_SYMBOLS.map((sym) => cache.get(sym));
    if (cachedAll.every((c) => c && c.expiresAt > Date.now())) {
      return cachedAll.map((c) => ({ ...c!.data, cached: true }));
    }
  }

  if (import.meta.env.PROD) {
    try {
      const batchData = await fetchJsonWithTimeout('/api/token?batch=true', {}, 7000);
      if (Array.isArray(batchData) && batchData.length > 0) {
        const list = batchData as LiveTokenData[];
        list.forEach((item) => {
          if (item?.symbol) {
            cache.set(item.symbol.toUpperCase(), {
              data: item,
              expiresAt: Date.now() + 30_000,
            });
          }
        });
        return list;
      }
    } catch {
      // Fallback below
    }
  }

  try {
    const idsParam = QUICK_TOKEN_SYMBOLS.map((s) => KNOWN_SOLANA_TOKENS[s].id).join(',');
    const url = `${PUBLIC_CG_BASE}/simple/price?ids=${encodeURIComponent(
      idsParam
    )}&vs_currencies=usd&include_24hr_change=true&include_24hr_vol=true`;
    const json = await fetchJsonWithTimeout(url, {}, 6500);
    const list: LiveTokenData[] = QUICK_TOKEN_SYMBOLS.map((sym) => {
      const meta = KNOWN_SOLANA_TOKENS[sym];
      const entry = json?.[meta.id];
      const item: LiveTokenData = {
        id: meta.id,
        symbol: meta.symbol,
        name: meta.name,
        address: meta.address,
        image: meta.image,
        priceUsd: typeof entry?.usd === 'number' ? entry.usd : meta.fallbackPrice,
        priceChange24h:
          typeof entry?.usd_24h_change === 'number'
            ? entry.usd_24h_change
            : meta.fallbackChange24h,
        volume24h:
          typeof entry?.usd_24h_vol === 'number'
            ? entry.usd_24h_vol
            : meta.fallbackVolume24h,
        source: typeof entry?.usd === 'number' ? 'coingecko-public' : 'fallback',
      };
      cache.set(sym, { data: item, expiresAt: Date.now() + 30_000 });
      return item;
    });
    return list;
  } catch {
    const results = await Promise.all(
      QUICK_TOKEN_SYMBOLS.map((sym) => fetchLiveSolanaToken(sym, { forceRefresh }))
    );
    return results;
  }
}
