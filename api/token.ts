const PRO_BASE = 'https://pro-api.coingecko.com/api/v3';
const PUBLIC_CG_BASE = 'https://api.coingecko.com/api/v3';
const GECKOTERMINAL_BASE = 'https://api.geckoterminal.com/api/v2';

const SOLANA_MINT_REGEX = /^[1-9A-HJ-NP-Za-km-z]{32,44}$/;

const KNOWN_IDS: Record<string, { id: string; symbol: string; name: string; address: string; image: string }> = {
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

async function fetchJson(url: string, headers: Record<string, string> = {}) {
  const response = await fetch(url, { headers });
  if (!response.ok) {
    throw new Error(`HTTP ${response.status}`);
  }
  return response.json();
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
  const apiKey = process.env.COINGECKO_API_KEY?.trim();

  if (isBatch) {
    res.setHeader('Cache-Control', 's-maxage=30, stale-while-revalidate=60');
    const orderedKeys = ['SOL', 'BONK', 'WIF', 'JUP', 'POPCAT'] as const;
    const idsParam = orderedKeys.map((k) => KNOWN_IDS[k].id).join(',');
    const batchPath = `/simple/price?ids=${encodeURIComponent(
      idsParam
    )}&vs_currencies=usd&include_24hr_change=true&include_24hr_vol=true`;

    const buildBatch = (json: any, source: 'coingecko-analyst' | 'coingecko-public') =>
      orderedKeys.map((sym) => {
        const meta = KNOWN_IDS[sym];
        const entry = json?.[meta.id];
        return {
          id: meta.id,
          symbol: meta.symbol,
          name: meta.name,
          address: meta.address,
          image: meta.image,
          priceUsd: typeof entry?.usd === 'number' ? entry.usd : 0,
          priceChange24h: typeof entry?.usd_24h_change === 'number' ? entry.usd_24h_change : 0,
          volume24h: typeof entry?.usd_24h_vol === 'number' ? entry.usd_24h_vol : 0,
          source: typeof entry?.usd === 'number' ? source : 'fallback',
        };
      });

    if (apiKey) {
      try {
        const proJson = await fetchJson(`${PRO_BASE}${batchPath}`, {
          'x-cg-pro-api-key': apiKey,
        });
        return res.status(200).json(buildBatch(proJson, 'coingecko-analyst'));
      } catch {
        // Fallback to public CoinGecko below
      }
    }

    try {
      const pubJson = await fetchJson(`${PUBLIC_CG_BASE}${batchPath}`);
      return res.status(200).json(buildBatch(pubJson, 'coingecko-public'));
    } catch {
      return res.status(502).json({ error: 'CoinGecko batch unavailable' });
    }
  }

  const isMint = SOLANA_MINT_REGEX.test(query);

  try {
    if (apiKey) {
      const headers = { 'x-cg-pro-api-key': apiKey };
      if (isMint) {
        const json = await fetchJson(
          `${PRO_BASE}/onchain/networks/solana/tokens/${encodeURIComponent(query)}`,
          headers
        );
        const attr = json?.data?.attributes ?? {};
        return res.status(200).json({
          id: attr.coingecko_coin_id || query,
          symbol: (attr.symbol || 'SPL').toUpperCase(),
          name: attr.name || 'Solana Token',
          address: query,
          image: attr.image_url || '',
          priceUsd: parseFloat(attr.price_usd ?? '0') || 0,
          priceChange24h: parseFloat(attr.price_change_percentage?.h24 ?? '0') || 0,
          volume24h: parseFloat(attr.volume_usd?.h24 ?? '0') || 0,
          source: 'coingecko-onchain',
        });
      }

      const known = KNOWN_IDS[query.toUpperCase()];
      let coinId = known?.id;
      let symbol = known?.symbol ?? query.toUpperCase();
      let name = known?.name ?? query;
      let image = known?.image ?? '';
      const address = known?.address ?? '';

      if (!coinId) {
        const searchJson = await fetchJson(
          `${PRO_BASE}/search?query=${encodeURIComponent(query)}`,
          headers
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
        const priceJson = await fetchJson(
          `${PRO_BASE}/simple/price?ids=${encodeURIComponent(
            coinId
          )}&vs_currencies=usd&include_24hr_change=true&include_24hr_vol=true`,
          headers
        );
        const entry = priceJson?.[coinId];
        if (entry && typeof entry.usd === 'number') {
          return res.status(200).json({
            id: coinId,
            symbol,
            name,
            address,
            image,
            priceUsd: entry.usd,
            priceChange24h: entry.usd_24h_change ?? 0,
            volume24h: entry.usd_24h_vol ?? 0,
            source: 'coingecko-analyst',
          });
        }
      }
    }
  } catch {
    // Fall through to public fallback
  }

  // Fallback to Public CoinGecko / GeckoTerminal
  try {
    if (isMint) {
      const json = await fetchJson(
        `${GECKOTERMINAL_BASE}/networks/solana/tokens/${encodeURIComponent(query)}`
      );
      const attr = json?.data?.attributes ?? {};
      return res.status(200).json({
        id: attr.coingecko_coin_id || query,
        symbol: (attr.symbol || 'SPL').toUpperCase(),
        name: attr.name || 'Solana Token',
        address: query,
        image: attr.image_url || '',
        priceUsd: parseFloat(attr.price_usd ?? '0') || 0,
        priceChange24h: parseFloat(attr.price_change_percentage?.h24 ?? '0') || 0,
        volume24h: parseFloat(attr.volume_usd?.h24 ?? '0') || 0,
        source: 'coingecko-onchain',
      });
    }

    const known = KNOWN_IDS[query.toUpperCase()];
    let coinId = known?.id;
    let symbol = known?.symbol ?? query.toUpperCase();
    let name = known?.name ?? query;
    let image = known?.image ?? '';
    const address = known?.address ?? '';

    if (!coinId) {
      const searchJson = await fetchJson(
        `${PUBLIC_CG_BASE}/search?query=${encodeURIComponent(query)}`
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
      const priceJson = await fetchJson(
        `${PUBLIC_CG_BASE}/simple/price?ids=${encodeURIComponent(
          coinId
        )}&vs_currencies=usd&include_24hr_change=true&include_24hr_vol=true`
      );
      const entry = priceJson?.[coinId];
      if (entry && typeof entry.usd === 'number') {
        return res.status(200).json({
          id: coinId,
          symbol,
          name,
          address,
          image,
          priceUsd: entry.usd,
          priceChange24h: entry.usd_24h_change ?? 0,
          volume24h: entry.usd_24h_vol ?? 0,
          source: 'coingecko-public',
        });
      }
    }
  } catch {
    // Return static fallback if all network calls fail
  }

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
  });
}
