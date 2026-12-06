export interface ResolvedDomain {
  domain: string | null;
  tld: 'skr' | 'sol' | null;
  checkedAt: number;
}

const CACHE_KEY = 'gecko-dash:domain-cache:v1';
const CACHE_TTL_MS = 24 * 60 * 60 * 1000; // 24 hours
const SOLANA_PUBKEY_RE = /^[1-9A-HJ-NP-Za-km-z]{32,44}$/;

const memoryCache = new Map<string, ResolvedDomain>();
const inflight = new Map<string, Promise<ResolvedDomain>>();
let storageLoaded = false;

function ensureStorageLoaded() {
  if (storageLoaded || typeof window === 'undefined') return;
  storageLoaded = true;
  try {
    const raw = localStorage.getItem(CACHE_KEY);
    if (!raw) return;
    const parsed = JSON.parse(raw) as Record<string, ResolvedDomain>;
    const now = Date.now();
    for (const [wallet, entry] of Object.entries(parsed)) {
      if (entry && typeof entry.checkedAt === 'number' && now - entry.checkedAt < CACHE_TTL_MS) {
        memoryCache.set(wallet, entry);
      }
    }
  } catch {
    // ignore storage errors
  }
}

function persistStorage() {
  if (typeof window === 'undefined') return;
  try {
    const obj: Record<string, ResolvedDomain> = {};
    const now = Date.now();
    for (const [wallet, entry] of memoryCache.entries()) {
      if (now - entry.checkedAt < CACHE_TTL_MS) {
        obj[wallet] = entry;
      }
    }
    localStorage.setItem(CACHE_KEY, JSON.stringify(obj));
  } catch {
    // ignore storage quota errors
  }
}

export function isSolanaWalletAddress(value: string): boolean {
  return SOLANA_PUBKEY_RE.test(value.trim());
}

export function formatWalletShort(wallet: string): string {
  const clean = wallet.trim();
  if (clean.length <= 12) return clean;
  return `${clean.slice(0, 4)}...${clean.slice(-4)}`;
}

async function fetchJsonSafe(url: string, timeoutMs = 4500): Promise<any | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, { signal: controller.signal });
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

async function lookupAllDomainsSkr(wallet: string): Promise<string | null> {
  const reverse = await fetchJsonSafe(
    `https://api.alldomains.id/reverse-lookup/${encodeURIComponent(wallet)}`
  );
  if (reverse) {
    const candidate =
      typeof reverse === 'string'
        ? reverse
        : reverse?.domain || reverse?.name || reverse?.result || null;
    if (typeof candidate === 'string' && candidate.toLowerCase().endsWith('.skr')) {
      return candidate;
    }
  }

  const list = await fetchJsonSafe(
    `https://api.alldomains.id/domains/${encodeURIComponent(wallet)}`
  );
  const arr = Array.isArray(list) ? list : Array.isArray(list?.domains) ? list.domains : [];
  for (const item of arr) {
    const name =
      typeof item === 'string'
        ? item
        : item?.domain_name || item?.domain || item?.name || '';
    if (typeof name === 'string' && name.toLowerCase().endsWith('.skr')) {
      return name;
    }
  }
  return null;
}

async function lookupBonfidaSol(wallet: string): Promise<string | null> {
  const fav = await fetchJsonSafe(
    `https://sns-sdk-proxy.bonfida.workers.dev/favorite-domain/${encodeURIComponent(wallet)}`
  );
  const favName = fav?.result?.reverse || fav?.reverse || fav?.result;
  if (typeof favName === 'string' && favName.trim().length > 0 && !favName.includes('error')) {
    return favName.endsWith('.sol') ? favName : `${favName}.sol`;
  }

  const domains = await fetchJsonSafe(
    `https://sns-sdk-proxy.bonfida.workers.dev/domains/${encodeURIComponent(wallet)}`
  );
  const arr = Array.isArray(domains?.result)
    ? domains.result
    : Array.isArray(domains)
    ? domains
    : [];
  for (const item of arr) {
    const raw =
      typeof item === 'string' ? item : item?.domain || item?.name || '';
    if (typeof raw === 'string' && raw.trim().length > 0) {
      return raw.endsWith('.sol') ? raw : `${raw}.sol`;
    }
  }
  return null;
}

export async function resolveSolanaDomain(wallet: string): Promise<ResolvedDomain> {
  const clean = wallet.trim();
  if (!isSolanaWalletAddress(clean)) {
    return { domain: null, tld: null, checkedAt: Date.now() };
  }

  ensureStorageLoaded();
  const cached = memoryCache.get(clean);
  if (cached && Date.now() - cached.checkedAt < CACHE_TTL_MS) {
    return cached;
  }

  const existing = inflight.get(clean);
  if (existing) return existing;

  const task = (async (): Promise<ResolvedDomain> => {
    try {
      const [skrDomain, solDomain] = await Promise.all([
        lookupAllDomainsSkr(clean),
        lookupBonfidaSol(clean),
      ]);

      const resolved: ResolvedDomain = skrDomain
        ? { domain: skrDomain, tld: 'skr', checkedAt: Date.now() }
        : solDomain
        ? { domain: solDomain, tld: 'sol', checkedAt: Date.now() }
        : { domain: null, tld: null, checkedAt: Date.now() };

      memoryCache.set(clean, resolved);
      persistStorage();
      return resolved;
    } finally {
      inflight.delete(clean);
    }
  })();

  inflight.set(clean, task);
  return task;
}

export function getCachedSolanaDomain(wallet: string): ResolvedDomain | null {
  ensureStorageLoaded();
  const cached = memoryCache.get(wallet.trim());
  if (cached && Date.now() - cached.checkedAt < CACHE_TTL_MS) {
    return cached;
  }
  return null;
}

export async function resolveSolanaDomainsBatch(
  wallets: string[]
): Promise<Record<string, ResolvedDomain>> {
  const unique = Array.from(
    new Set(wallets.map((w) => w.trim()).filter(isSolanaWalletAddress))
  );
  const results = await Promise.all(
    unique.map(async (w) => [w, await resolveSolanaDomain(w)] as const)
  );
  return Object.fromEntries(results);
}
