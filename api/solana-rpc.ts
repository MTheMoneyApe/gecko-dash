const FALLBACK_MAINNET_RPCS = [
  'https://solana-rpc.publicnode.com',
  'https://rpc.ankr.com/solana',
  'https://api.mainnet-beta.solana.com',
];

export default async function handler(req: any, res: any) {
  if (req.method === 'OPTIONS') {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
    res.status(204).end();
    return;
  }

  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Method not allowed. Use POST for JSON-RPC.' });
    return;
  }

  let bodyPayload = req.body;
  if (typeof bodyPayload !== 'string') {
    try {
      bodyPayload = JSON.stringify(bodyPayload ?? {});
    } catch {
      res.status(400).json({ error: 'Invalid JSON-RPC payload' });
      return;
    }
  }

  // Deterministic fixed order so getLatestBlockhash, sendRawTransaction and getSignatureStatuses hit the same node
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

      // Check for JSON-RPC rate-limit error inside 200 payload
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
