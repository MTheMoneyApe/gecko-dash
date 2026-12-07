const FALLBACK_MAINNET_RPCS = [
  'https://solana-rpc.publicnode.com',
  'https://rpc.ankr.com/solana',
  'https://api.mainnet-beta.solana.com',
];

const MAX_BODY_BYTES = 32 * 1024; // 32 KB
const MAX_BATCH_CALLS = 5;

export const ALLOWED_RPC_METHODS = new Set([
  'getLatestBlockhash',
  'sendTransaction',
  'getSignatureStatuses',
  'getBalance',
  'getParsedTokenAccountsByOwner',
  'getMinimumBalanceForRentExemption',
  'getTransaction',
  'getAccountInfo',
  'getFeeForMessage',
]);

export function isAllowedCorsOrigin(origin?: string): boolean {
  if (!origin) return true; // Same-origin or server-to-server without Origin header
  if (
    origin === 'https://geckodash.vercel.app' ||
    origin === 'http://localhost:5173' ||
    origin === 'http://127.0.0.1:5173'
  ) {
    return true;
  }
  return /^https:\/\/[a-zA-Z0-9-]+\.vercel\.app$/.test(origin);
}

export default async function handler(req: any, res: any) {
  const origin = typeof req?.headers?.origin === 'string' ? req.headers.origin : undefined;
  res.setHeader('Vary', 'Origin');

  if (!isAllowedCorsOrigin(origin)) {
    res.status(403).json({ error: 'CORS origin not allowed' });
    return;
  }

  if (origin) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  }

  if (req.method === 'OPTIONS') {
    res.status(204).end();
    return;
  }

  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Method not allowed. Use POST for JSON-RPC.' });
    return;
  }

  let bodyPayload: string;
  let parsedBody: unknown;

  if (typeof req.body === 'string') {
    bodyPayload = req.body;
    if (Buffer.byteLength(bodyPayload, 'utf8') > MAX_BODY_BYTES) {
      res.status(413).json({ error: 'Payload too large (max 32 KB)' });
      return;
    }
    try {
      parsedBody = JSON.parse(bodyPayload || '{}');
    } catch {
      res.status(400).json({ error: 'Invalid JSON-RPC payload' });
      return;
    }
  } else {
    parsedBody = req.body ?? {};
    try {
      bodyPayload = JSON.stringify(parsedBody);
    } catch {
      res.status(400).json({ error: 'Invalid JSON-RPC payload' });
      return;
    }
    if (Buffer.byteLength(bodyPayload, 'utf8') > MAX_BODY_BYTES) {
      res.status(413).json({ error: 'Payload too large (max 32 KB)' });
      return;
    }
  }

  // Enforce batch limit and strict RPC method allowlist
  const items = Array.isArray(parsedBody) ? parsedBody : [parsedBody];
  if (items.length === 0 || items.length > MAX_BATCH_CALLS) {
    res.status(400).json({
      error: `RPC batch size must be between 1 and ${MAX_BATCH_CALLS}`,
    });
    return;
  }

  for (const item of items) {
    const method = (item as { method?: unknown })?.method;
    if (typeof method !== 'string' || !ALLOWED_RPC_METHODS.has(method)) {
      res.status(403).json({
        error: `RPC method not allowed: ${String(method ?? 'unknown')}`,
      });
      return;
    }
  }

  // Deterministic fixed order so getLatestBlockhash, sendTransaction and getSignatureStatuses hit the same node
  const endpoints = [
    process.env.SOLANA_MAINNET_RPC_URL?.trim(),
    ...FALLBACK_MAINNET_RPCS,
  ].filter((u): u is string => Boolean(u));

  const errors: string[] = [];

  for (const url of endpoints) {
    try {
      const upstream = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: bodyPayload,
      });

      const text = await upstream.text();
      if (upstream.status === 403 || upstream.status === 429 || upstream.status >= 500) {
        errors.push(`${url} -> HTTP ${upstream.status}`);
        continue;
      }

      try {
        const parsed = JSON.parse(text);
        const errCode = parsed?.error?.code;
        const errMsg = String(parsed?.error?.message ?? '').toLowerCase();
        if (
          errCode === 429 ||
          errCode === -32005 ||
          errMsg.includes('rate limit') ||
          errMsg.includes('too many requests')
        ) {
          errors.push(`${url} -> RPC rate-limit (${errCode})`);
          continue;
        }
      } catch {
        // Not JSON, pass through if HTTP OK
      }

      res.setHeader('Content-Type', 'application/json');
      res.setHeader('Cache-Control', 'no-store');
      res.status(upstream.status).send(text);
      return;
    } catch (err) {
      errors.push(`${url} -> ${err instanceof Error ? err.message : String(err)}`);
    }
  }

  res.status(502).json({
    jsonrpc: '2.0',
    error: {
      code: -32000,
      message: `All Solana Mainnet RPCs failed: ${errors.join(' | ')}`,
    },
    id: null,
  });
}
