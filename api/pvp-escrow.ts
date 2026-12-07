import crypto from 'node:crypto';

const BASE58_ALPHABET = '123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz';
const BASE58_MAP = new Map<string, number>(
  Array.from(BASE58_ALPHABET).map((ch, idx) => [ch, idx])
);

export function decodeBase58(input: string): Uint8Array {
  if (!input || typeof input !== 'string') {
    throw new Error('Invalid Base58 input');
  }
  let zeros = 0;
  while (zeros < input.length && input[zeros] === '1') {
    zeros++;
  }
  const bytes: number[] = [];
  for (let i = zeros; i < input.length; i++) {
    const val = BASE58_MAP.get(input[i]);
    if (val === undefined) {
      throw new Error(`Invalid Base58 character: ${input[i]}`);
    }
    let carry = val;
    for (let j = 0; j < bytes.length; j++) {
      carry += bytes[j] * 58;
      bytes[j] = carry & 0xff;
      carry >>= 8;
    }
    while (carry > 0) {
      bytes.push(carry & 0xff);
      carry >>= 8;
    }
  }
  for (let i = 0; i < zeros; i++) {
    bytes.push(0);
  }
  return Uint8Array.from(bytes.reverse());
}

export function encodeBase58(bytes: Uint8Array): string {
  if (!bytes || bytes.length === 0) return '';
  const digits: number[] = [0];
  for (let i = 0; i < bytes.length; i++) {
    let carry = bytes[i];
    for (let j = 0; j < digits.length; j++) {
      carry += digits[j] << 8;
      digits[j] = carry % 58;
      carry = Math.floor(carry / 58);
    }
    while (carry > 0) {
      digits.push(carry % 58);
      carry = Math.floor(carry / 58);
    }
  }
  let out = '';
  for (let i = 0; i < bytes.length && bytes[i] === 0; i++) {
    out += '1';
  }
  for (let i = digits.length - 1; i >= 0; i--) {
    out += BASE58_ALPHABET[digits[i]];
  }
  return out;
}

const DEFAULT_TREASURY = 'BS51qs912q5bBP22QGbCVRzJkYhc5brkQ2WhnAsx97kn';
const NATIVE_SOL_MINT = 'So11111111111111111111111111111111111111112';
const SYSTEM_PROGRAM_ID = '11111111111111111111111111111111';
const TOKEN_PROGRAM_ID = 'TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA';
const ASSOCIATED_TOKEN_PROGRAM_ID = 'ATokenGPvbdGVxr1b2hvZbsiqW5xWH25efTNsLJA8knL';
const COMPUTE_BUDGET_PROGRAM_ID = 'ComputeBudget111111111111111111111111111111';
const MEMO_PROGRAM_ID = 'MemoSq4gqABAXKb96qnH8TysNcWxMyWCqXgDLGmfcHr';

const LAMPORTS_PER_SOL = 1_000_000_000;
const PLATFORM_FEE_BPS = 500; // 5%
const MAX_DEPOSIT_AGE_SECONDS = 900; // 15 minutes

const MAINNET_RPCS = [
  process.env.SOLANA_MAINNET_RPC_URL?.trim(),
  'https://solana-rpc.publicnode.com',
  'https://rpc.ankr.com/solana',
  'https://api.mainnet-beta.solana.com',
].filter((u): u is string => Boolean(u));

const DEVNET_RPC = 'https://api.devnet.solana.com';

// Ed25519 PKCS#8 DER header for a 32-byte raw private seed (RFC 8410)
const ED25519_PKCS8_PREFIX = Buffer.from('302e020100300506032b657004220420', 'hex');

class HttpError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

export interface EscrowPubkeyLike {
  toBase58(): string;
  toBytes?(): Uint8Array;
}

export interface EscrowKeypairLike {
  publicKey: EscrowPubkeyLike;
  secretKey: Uint8Array;
}

export interface RpcClient {
  getParsedTransaction(
    signature: string,
    opts?: { commitment?: string; maxSupportedTransactionVersion?: number }
  ): Promise<any>;
  getSignaturesForAddress(
    pubkey: EscrowPubkeyLike | string,
    opts?: { limit?: number }
  ): Promise<any[]>;
  getLatestBlockhash(commitment?: string): Promise<{ blockhash: string }>;
  getMinimumBalanceForRentExemption(size: number): Promise<number>;
  getBalance(pubkey: EscrowPubkeyLike | string): Promise<number>;
  getParsedAccountInfo?(pubkey: EscrowPubkeyLike | string): Promise<any>;
  sendRawTransaction?(
    rawTx: Uint8Array,
    opts?: { skipPreflight?: boolean; maxRetries?: number }
  ): Promise<string>;
  getSignatureStatuses?(
    signatures: string[],
    opts?: { searchTransactionHistory?: boolean }
  ): Promise<{ value: Array<{ err: any; confirmationStatus?: string } | null> }>;
}

export interface SolanaInstruction {
  programId: string;
  keys: Array<{ pubkey: string; isSigner: boolean; isWritable: boolean }>;
  data: Uint8Array;
}

export interface SolanaLegacyTx {
  feePayer: string;
  recentBlockhash: string;
  instructions: SolanaInstruction[];
}

export interface EscrowDeps {
  getKeypair?: () => EscrowKeypairLike | null;
  getConnection?: (network?: string) => Promise<RpcClient>;
  sendAndConfirm?: (
    connection: RpcClient,
    tx: SolanaLegacyTx,
    signer: EscrowKeypairLike
  ) => Promise<string>;
}

// --- Pure BigInt Ed25519 curve check for ATA PDA derivation ---
const ED25519_P = (1n << 255n) - 19n;

function modP(a: bigint): bigint {
  const r = a % ED25519_P;
  return r >= 0n ? r : r + ED25519_P;
}

function modPowP(base: bigint, exp: bigint): bigint {
  let res = 1n;
  let b = modP(base);
  let e = exp;
  while (e > 0n) {
    if (e & 1n) res = (res * b) % ED25519_P;
    e >>= 1n;
    b = (b * b) % ED25519_P;
  }
  return res;
}

function modInvP(a: bigint): bigint {
  return modPowP(a, ED25519_P - 2n);
}

const ED25519_D = modP(-121665n * modInvP(121666n));
const ED25519_SQRT_M1 = modPowP(2n, (ED25519_P - 1n) / 4n);

function isOnEd25519Curve(bytes: Uint8Array): boolean {
  if (bytes.length !== 32) return false;
  let y = 0n;
  for (let i = 0; i < 32; i++) {
    y |= BigInt(bytes[i]) << BigInt(8 * i);
  }
  const sign = (y >> 255n) & 1n;
  y &= (1n << 255n) - 1n;
  if (y >= ED25519_P) return false;
  const y2 = modP(y * y);
  const u = modP(y2 - 1n);
  const v = modP(ED25519_D * y2 + 1n);
  if (v === 0n) return false;
  const x2 = modP(u * modInvP(v));
  if (x2 === 0n) return sign === 0n;
  const x = modPowP(x2, (ED25519_P + 3n) / 8n);
  if (modP(x * x) === x2) return true;
  const xAlt = modP(x * ED25519_SQRT_M1);
  return modP(xAlt * xAlt) === x2;
}

export function deriveAssociatedTokenAddress(ownerBase58: string, mintBase58: string): string {
  const ownerBytes = decodeBase58(ownerBase58);
  const mintBytes = decodeBase58(mintBase58);
  const tokenProgBytes = decodeBase58(TOKEN_PROGRAM_ID);
  const ataProgBytes = decodeBase58(ASSOCIATED_TOKEN_PROGRAM_ID);
  const marker = Buffer.from('ProgramDerivedAddress', 'utf8');

  for (let nonce = 255; nonce >= 0; nonce--) {
    const hash = crypto
      .createHash('sha256')
      .update(ownerBytes)
      .update(tokenProgBytes)
      .update(mintBytes)
      .update(Uint8Array.from([nonce]))
      .update(ataProgBytes)
      .update(marker)
      .digest();
    if (!isOnEd25519Curve(hash)) {
      return encodeBase58(hash);
    }
  }
  throw new Error('Unable to derive Associated Token Address');
}

// --- Native Solana Legacy Transaction Serialization & Signing ---
function encodeCompactU16(val: number): Uint8Array {
  const out: number[] = [];
  let rem = val;
  while (rem >= 0x80) {
    out.push((rem & 0x7f) | 0x80);
    rem >>= 7;
  }
  out.push(rem & 0x7f);
  return Uint8Array.from(out);
}

function uint32LE(val: number): Uint8Array {
  const buf = new Uint8Array(4);
  const view = new DataView(buf.buffer);
  view.setUint32(0, val >>> 0, true);
  return buf;
}

function uint64LE(val: bigint): Uint8Array {
  const buf = new Uint8Array(8);
  const view = new DataView(buf.buffer);
  view.setBigUint64(0, val, true);
  return buf;
}

export function serializeAndSignLegacyTx(
  tx: SolanaLegacyTx,
  secretKey: Uint8Array
): Uint8Array {
  if (secretKey.length !== 64) {
    throw new Error('Invalid 64-byte Solana secretKey');
  }

  const accountMeta = new Map<string, { isSigner: boolean; isWritable: boolean }>();
  const addMeta = (pubkey: string, isSigner: boolean, isWritable: boolean) => {
    const prev = accountMeta.get(pubkey);
    if (prev) {
      prev.isSigner = prev.isSigner || isSigner;
      prev.isWritable = prev.isWritable || isWritable;
    } else {
      accountMeta.set(pubkey, { isSigner, isWritable });
    }
  };

  // feePayer is always a writable signer
  addMeta(tx.feePayer, true, true);
  for (const ix of tx.instructions) {
    for (const k of ix.keys) {
      addMeta(k.pubkey, k.isSigner, k.isWritable);
    }
    addMeta(ix.programId, false, false);
  }

  const writableSigners: string[] = [tx.feePayer];
  const readonlySigners: string[] = [];
  const writableNonSigners: string[] = [];
  const readonlyNonSigners: string[] = [];

  for (const [pubkey, meta] of accountMeta.entries()) {
    if (pubkey === tx.feePayer) continue;
    if (meta.isSigner && meta.isWritable) writableSigners.push(pubkey);
    else if (meta.isSigner && !meta.isWritable) readonlySigners.push(pubkey);
    else if (!meta.isSigner && meta.isWritable) writableNonSigners.push(pubkey);
    else readonlyNonSigners.push(pubkey);
  }

  const orderedKeys = [
    ...writableSigners,
    ...readonlySigners,
    ...writableNonSigners,
    ...readonlyNonSigners,
  ];
  const keyIndex = new Map<string, number>(orderedKeys.map((k, i) => [k, i]));

  const header = Uint8Array.from([
    writableSigners.length + readonlySigners.length,
    readonlySigners.length,
    readonlyNonSigners.length,
  ]);

  const keyBytes = orderedKeys.map((k) => {
    const decoded = decodeBase58(k);
    if (decoded.length !== 32) {
      throw new Error(`Invalid pubkey length for ${k}`);
    }
    return decoded;
  });

  const blockhashBytes = decodeBase58(tx.recentBlockhash);
  if (blockhashBytes.length !== 32) {
    throw new Error('Invalid recentBlockhash');
  }

  const compiledIxs: Uint8Array[] = [];
  for (const ix of tx.instructions) {
    const progIdx = keyIndex.get(ix.programId);
    if (progIdx === undefined) throw new Error('Missing programId index');
    const accIndices = Uint8Array.from(
      ix.keys.map((k) => {
        const idx = keyIndex.get(k.pubkey);
        if (idx === undefined) throw new Error(`Missing key index for ${k.pubkey}`);
        return idx;
      })
    );
    compiledIxs.push(
      Buffer.concat([
        Uint8Array.from([progIdx]),
        encodeCompactU16(accIndices.length),
        accIndices,
        encodeCompactU16(ix.data.length),
        ix.data,
      ])
    );
  }

  const messageBytes = Buffer.concat([
    header,
    encodeCompactU16(orderedKeys.length),
    ...keyBytes,
    blockhashBytes,
    encodeCompactU16(compiledIxs.length),
    ...compiledIxs,
  ]);

  const seed = secretKey.subarray(0, 32);
  const pkcs8Key = crypto.createPrivateKey({
    key: Buffer.concat([ED25519_PKCS8_PREFIX, seed]),
    format: 'der',
    type: 'pkcs8',
  });
  const signature = crypto.sign(null, messageBytes, pkcs8Key);

  return Buffer.concat([encodeCompactU16(1), signature, messageBytes]);
}

// --- Native Instruction Builders ---
function ixSetComputeUnitLimit(units: number): SolanaInstruction {
  return {
    programId: COMPUTE_BUDGET_PROGRAM_ID,
    keys: [],
    data: Buffer.concat([Uint8Array.from([2]), uint32LE(units)]),
  };
}

function ixSetComputeUnitPrice(microLamports: bigint): SolanaInstruction {
  return {
    programId: COMPUTE_BUDGET_PROGRAM_ID,
    keys: [],
    data: Buffer.concat([Uint8Array.from([3]), uint64LE(microLamports)]),
  };
}

function ixMemo(text: string): SolanaInstruction {
  return {
    programId: MEMO_PROGRAM_ID,
    keys: [],
    data: Buffer.from(text, 'utf8'),
  };
}

function ixSystemTransfer(fromPubkey: string, toPubkey: string, lamports: bigint): SolanaInstruction {
  return {
    programId: SYSTEM_PROGRAM_ID,
    keys: [
      { pubkey: fromPubkey, isSigner: true, isWritable: true },
      { pubkey: toPubkey, isSigner: false, isWritable: true },
    ],
    data: Buffer.concat([Uint8Array.from([2, 0, 0, 0]), uint64LE(lamports)]),
  };
}

function ixCreateAtaIdempotent(
  payerPubkey: string,
  ataPubkey: string,
  ownerPubkey: string,
  mintPubkey: string
): SolanaInstruction {
  return {
    programId: ASSOCIATED_TOKEN_PROGRAM_ID,
    keys: [
      { pubkey: payerPubkey, isSigner: true, isWritable: true },
      { pubkey: ataPubkey, isSigner: false, isWritable: true },
      { pubkey: ownerPubkey, isSigner: false, isWritable: false },
      { pubkey: mintPubkey, isSigner: false, isWritable: false },
      { pubkey: SYSTEM_PROGRAM_ID, isSigner: false, isWritable: false },
      { pubkey: TOKEN_PROGRAM_ID, isSigner: false, isWritable: false },
    ],
    data: Uint8Array.from([1]),
  };
}

function ixSplTransfer(
  sourceAta: string,
  destAta: string,
  ownerPubkey: string,
  amount: bigint
): SolanaInstruction {
  return {
    programId: TOKEN_PROGRAM_ID,
    keys: [
      { pubkey: sourceAta, isSigner: false, isWritable: true },
      { pubkey: destAta, isSigner: false, isWritable: true },
      { pubkey: ownerPubkey, isSigner: true, isWritable: false },
    ],
    data: Buffer.concat([Uint8Array.from([3]), uint64LE(amount)]),
  };
}

// --- Keypair & Native Fetch JSON-RPC Client ---
function defaultGetEscrowKeypair(): EscrowKeypairLike | null {
  const raw = process.env.ESCROW_PRIVATE_KEY?.trim();
  if (!raw) return null;
  try {
    let secretKey: Uint8Array;
    if (raw.startsWith('[')) {
      const arr = JSON.parse(raw) as number[];
      secretKey = Uint8Array.from(arr);
    } else {
      secretKey = decodeBase58(raw);
    }
    if (secretKey.length !== 64) return null;
    const pubBytes = secretKey.slice(32, 64);
    const pubBase58 = encodeBase58(pubBytes);
    return {
      publicKey: {
        toBase58: () => pubBase58,
        toBytes: () => pubBytes,
      },
      secretKey,
    };
  } catch {
    return null;
  }
}

async function rpcCall(rpcUrl: string, method: string, params: unknown[]): Promise<any> {
  const response = await fetch(rpcUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      jsonrpc: '2.0',
      id: 1,
      method,
      params,
    }),
  });
  if (!response.ok) {
    throw new Error(`RPC HTTP ${response.status}`);
  }
  const json = (await response.json()) as { result?: any; error?: { message?: string } };
  if (json.error) {
    throw new Error(json.error.message || 'Solana RPC error');
  }
  return json.result;
}

function createFetchRpcClient(rpcUrl: string): RpcClient {
  const toAddr = (p: EscrowPubkeyLike | string) =>
    typeof p === 'string' ? p : p.toBase58();

  return {
    async getParsedTransaction(signature, opts) {
      return rpcCall(rpcUrl, 'getTransaction', [
        signature,
        {
          encoding: 'jsonParsed',
          commitment: opts?.commitment ?? 'confirmed',
          maxSupportedTransactionVersion: opts?.maxSupportedTransactionVersion ?? 0,
        },
      ]);
    },
    async getSignaturesForAddress(pubkey, opts) {
      return (
        (await rpcCall(rpcUrl, 'getSignaturesForAddress', [
          toAddr(pubkey),
          { limit: opts?.limit ?? 50 },
        ])) ?? []
      );
    },
    async getLatestBlockhash(commitment = 'confirmed') {
      const res = await rpcCall(rpcUrl, 'getLatestBlockhash', [{ commitment }]);
      return { blockhash: res?.value?.blockhash };
    },
    async getMinimumBalanceForRentExemption(size) {
      return Number(await rpcCall(rpcUrl, 'getMinimumBalanceForRentExemption', [size]));
    },
    async getBalance(pubkey) {
      const res = await rpcCall(rpcUrl, 'getBalance', [
        toAddr(pubkey),
        { commitment: 'confirmed' },
      ]);
      return Number(res?.value ?? 0);
    },
    async getParsedAccountInfo(pubkey) {
      return rpcCall(rpcUrl, 'getAccountInfo', [
        toAddr(pubkey),
        { encoding: 'jsonParsed', commitment: 'confirmed' },
      ]);
    },
    async sendRawTransaction(rawTx, opts) {
      const b64 = Buffer.from(rawTx).toString('base64');
      return rpcCall(rpcUrl, 'sendTransaction', [
        b64,
        {
          encoding: 'base64',
          skipPreflight: opts?.skipPreflight ?? false,
          maxRetries: opts?.maxRetries ?? 3,
        },
      ]);
    },
    async getSignatureStatuses(signatures, opts) {
      return rpcCall(rpcUrl, 'getSignatureStatuses', [
        signatures,
        { searchTransactionHistory: opts?.searchTransactionHistory ?? true },
      ]);
    },
  };
}

async function defaultGetWorkingConnection(network?: string): Promise<RpcClient> {
  if (network === 'devnet') {
    return createFetchRpcClient(DEVNET_RPC);
  }
  for (const url of MAINNET_RPCS) {
    try {
      const client = createFetchRpcClient(url);
      const bh = await client.getLatestBlockhash('confirmed');
      if (bh?.blockhash) return client;
    } catch {
      // try next
    }
  }
  return createFetchRpcClient(MAINNET_RPCS[0] || 'https://solana-rpc.publicnode.com');
}

function isSolToken(tokenMint?: string): boolean {
  return !tokenMint || tokenMint === 'SOL' || tokenMint === NATIVE_SOL_MINT;
}

function extractTxSigner(tx: any): string {
  const keys = tx?.transaction?.message?.accountKeys ?? [];
  for (const k of keys) {
    if (typeof k === 'object' && k?.signer) {
      return k.pubkey?.toBase58?.() ?? String(k.pubkey);
    }
  }
  const first = keys[0];
  if (!first) return '';
  return typeof first === 'string'
    ? first
    : first.pubkey?.toBase58?.() ?? String(first.pubkey ?? '');
}

async function verifyDepositOnChain(
  connection: RpcClient,
  signature: string,
  escrowPubkeyStr: string,
  expectedAmountUi: number,
  tokenMint?: string
): Promise<{ signer: string; receivedAmount: number }> {
  let tx: any = null;
  for (let attempt = 0; attempt < 3; attempt++) {
    tx = await connection.getParsedTransaction(signature, {
      commitment: 'confirmed',
      maxSupportedTransactionVersion: 0,
    });
    if (tx) break;
    await new Promise((r) => setTimeout(r, 900));
  }

  if (!tx) {
    throw new HttpError(
      400,
      `Depósito ${signature.slice(0, 10)}... no encontrado o no confirmado en blockchain.`
    );
  }
  if (tx.meta?.err !== null && tx.meta?.err !== undefined) {
    throw new HttpError(
      400,
      `El depósito ${signature.slice(0, 10)}... falló en Solana (meta.err !== null).`
    );
  }

  const nowSec = Math.floor(Date.now() / 1000);
  if (typeof tx.blockTime !== 'number' || nowSec - tx.blockTime > MAX_DEPOSIT_AGE_SECONDS) {
    throw new HttpError(
      400,
      `El depósito ${signature.slice(0, 10)}... expiró (antigüedad > 15 minutos).`
    );
  }

  const signer = extractTxSigner(tx);
  if (!signer) {
    throw new HttpError(400, `No se pudo verificar el firmante de ${signature.slice(0, 10)}...`);
  }

  if (isSolToken(tokenMint)) {
    const keys = (tx.transaction?.message?.accountKeys ?? []).map((k: any) =>
      typeof k === 'string' ? k : k.pubkey?.toBase58?.() ?? String(k.pubkey)
    );
    const idx = keys.indexOf(escrowPubkeyStr);
    if (idx === -1) {
      throw new HttpError(
        400,
        `El depósito ${signature.slice(0, 10)}... no tiene como destino el Escrow.`
      );
    }
    const pre = tx.meta?.preBalances?.[idx] ?? 0;
    const post = tx.meta?.postBalances?.[idx] ?? 0;
    const receivedLamports = post - pre;
    const expectedLamports = Math.floor(expectedAmountUi * LAMPORTS_PER_SOL);
    if (receivedLamports < expectedLamports * 0.99) {
      throw new HttpError(
        400,
        `Monto insuficiente en depósito ${signature.slice(0, 10)}... (${receivedLamports} < ${expectedLamports} lamports).`
      );
    }
    return { signer, receivedAmount: receivedLamports / LAMPORTS_PER_SOL };
  }

  // SPL token verification (exact mint & destination)
  const preTokens = tx.meta?.preTokenBalances ?? [];
  const postTokens = tx.meta?.postTokenBalances ?? [];
  let preAmt = 0;
  let postAmt = 0;

  for (const b of preTokens) {
    if (b.owner === escrowPubkeyStr && b.mint === tokenMint) {
      preAmt += Number(b.uiTokenAmount?.uiAmount ?? 0);
    }
  }
  for (const b of postTokens) {
    if (b.owner === escrowPubkeyStr && b.mint === tokenMint) {
      postAmt += Number(b.uiTokenAmount?.uiAmount ?? 0);
    }
  }

  const receivedSpl = postAmt - preAmt;
  if (receivedSpl < expectedAmountUi * 0.99) {
    throw new HttpError(
      400,
      `Depósito SPL ${signature.slice(0, 10)}... no acreditó ${expectedAmountUi} tokens del mint exacto al Escrow.`
    );
  }

  return { signer, receivedAmount: receivedSpl };
}

async function checkEscrowReplayOnChain(
  connection: RpcClient,
  escrowPubkey: EscrowPubkeyLike,
  roomId: string,
  depositSigs: string[]
): Promise<void> {
  try {
    const recent = await connection.getSignaturesForAddress(escrowPubkey, { limit: 50 });
    const sigPrefixes = depositSigs.map((s) => s.slice(0, 16));
    for (const info of recent) {
      const memo = typeof info.memo === 'string' ? info.memo : '';
      if (!memo) continue;
      if (memo.includes(`gecko-escrow:${roomId}:`) || memo.includes(`gecko-refund:${roomId}:`)) {
        throw new HttpError(409, `La sala ${roomId} ya fue liquidada on-chain (anti-replay).`);
      }
      for (const pref of sigPrefixes) {
        if (pref && memo.includes(pref)) {
          throw new HttpError(
            409,
            `Depósito ${pref}... ya fue utilizado en una liquidación previa (anti-replay).`
          );
        }
      }
    }
  } catch (err) {
    if (err instanceof HttpError) throw err;
    // Ignore transient RPC errors on history scan; in-memory & sig locks still protect
  }
}

async function resolveSplDecimals(
  connection: RpcClient,
  mintAddress: string
): Promise<number> {
  try {
    if (!connection.getParsedAccountInfo) return 6;
    const info = await connection.getParsedAccountInfo(mintAddress);
    const dec = info?.value?.data?.parsed?.info?.decimals;
    return typeof dec === 'number' ? dec : 6;
  } catch {
    return 6;
  }
}

async function defaultSendAndConfirmEscrowTx(
  connection: RpcClient,
  tx: SolanaLegacyTx,
  signer: EscrowKeypairLike
): Promise<string> {
  if (!connection.sendRawTransaction || !connection.getSignatureStatuses) {
    throw new HttpError(500, 'RPC client missing transaction broadcast support.');
  }
  const rawTx = serializeAndSignLegacyTx(tx, signer.secretKey);
  const signature = await connection.sendRawTransaction(rawTx, {
    skipPreflight: false,
    maxRetries: 3,
  });

  const startedAt = Date.now();
  while (Date.now() - startedAt < 40_000) {
    const res = await connection.getSignatureStatuses([signature], {
      searchTransactionHistory: true,
    });
    const st = res?.value?.[0];
    if (st?.err) {
      throw new HttpError(500, `Transacción Escrow fallida: ${JSON.stringify(st.err)}`);
    }
    if (
      st?.confirmationStatus === 'confirmed' ||
      st?.confirmationStatus === 'finalized'
    ) {
      return signature;
    }
    await new Promise((r) => setTimeout(r, 1400));
  }

  return signature;
}

const BASE58_PUBKEY_RE = /^[1-9A-HJ-NP-Za-km-z]{32,44}$/;
const BASE58_SIG_RE = /^[1-9A-HJ-NP-Za-km-z]{64,88}$/;

function isValidBase58Pubkey(val: unknown): val is string {
  if (typeof val !== 'string' || !BASE58_PUBKEY_RE.test(val)) return false;
  try {
    return decodeBase58(val).length === 32;
  } catch {
    return false;
  }
}

function isValidBase58Sig(val: unknown): val is string {
  return typeof val === 'string' && BASE58_SIG_RE.test(val);
}

export function createEscrowHandler(deps: EscrowDeps = {}) {
  const getKeypair = deps.getKeypair ?? defaultGetEscrowKeypair;
  const getConn = deps.getConnection ?? defaultGetWorkingConnection;
  const sendAndConfirm = deps.sendAndConfirm ?? defaultSendAndConfirmEscrowTx;

  const settledRooms = new Map<
    string,
    { signature: string; winnerAmount: number; feeAmount: number; at: number }
  >();
  const usedDepositSigs = new Set<string>();
  const inFlightRooms = new Set<string>();
  const inFlightSigs = new Set<string>();

  return async function handler(req: any, res: any) {
    res.setHeader('Cache-Control', 'no-store');

    if (req.method === 'GET') {
      const kp = getKeypair();
      return res.status(200).json({
        enabled: Boolean(kp),
        escrowPubkey: kp ? kp.publicKey.toBase58() : null,
      });
    }

    if (req.method !== 'POST') {
      return res.status(405).json({ error: 'Method not allowed' });
    }

    let body: any = {};
    try {
      body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : req.body || {};
    } catch {
      return res.status(400).json({ error: 'Invalid JSON body.' });
    }
    if (!body || typeof body !== 'object') {
      return res.status(400).json({ error: 'Invalid request body.' });
    }

    const action = body.action;
    if (action !== 'payout' && action !== 'refund') {
      return res.status(400).json({ error: 'Acción inválida. Usa "payout" o "refund".' });
    }

    const treasuryAddress = process.env.VITE_TREASURY_WALLET?.trim() || DEFAULT_TREASURY;

    if (action === 'payout') {
      const {
        roomId,
        network,
        tokenMint,
        amount,
        winnerWallet,
        hostDepositSig,
        guestDepositSig,
      } = body;

      if (!roomId || !winnerWallet || !amount || !hostDepositSig || !guestDepositSig) {
        return res.status(400).json({ error: 'Faltan parámetros requeridos para payout.' });
      }
      if (!isValidBase58Pubkey(winnerWallet)) {
        return res.status(400).json({ error: 'winnerWallet inválida (Base58 requerido).' });
      }
      if (!isValidBase58Sig(hostDepositSig) || !isValidBase58Sig(guestDepositSig)) {
        return res.status(400).json({ error: 'Formato de firma de depósito inválido (Base58 requerido).' });
      }
      if (tokenMint && tokenMint !== 'SOL' && !isValidBase58Pubkey(tokenMint)) {
        return res.status(400).json({ error: 'tokenMint inválido (Base58 requerido).' });
      }
      if (hostDepositSig === guestDepositSig) {
        return res.status(400).json({ error: 'hostDepositSig y guestDepositSig deben ser distintos.' });
      }

      const kp = getKeypair();
      if (!kp) {
        return res.status(503).json({
          error: 'Escrow service not configured',
        });
      }
      const escrowPubkeyStr = kp.publicKey.toBase58();

      const roomKey = String(roomId);
      if (settledRooms.has(roomKey) || usedDepositSigs.has(hostDepositSig) || usedDepositSigs.has(guestDepositSig)) {
        return res.status(409).json({
          error: 'Esta sala o firma de depósito ya fue liquidada (anti-replay).',
        });
      }

      // Synchronous in-flight lock BEFORE any await to prevent race conditions
      if (inFlightRooms.has(roomKey) || inFlightSigs.has(hostDepositSig) || inFlightSigs.has(guestDepositSig)) {
        return res.status(409).json({
          error: 'Liquidación ya en progreso para esta sala o depósito (race-condition guard).',
        });
      }
      inFlightRooms.add(roomKey);
      inFlightSigs.add(hostDepositSig);
      inFlightSigs.add(guestDepositSig);

      try {
        const connection = await getConn(network);
        const depositAmount = Number(amount);
        if (!Number.isFinite(depositAmount) || depositAmount <= 0) {
          throw new HttpError(400, 'Monto de apuesta inválido.');
        }

        // Cold-start on-chain replay check + deposit verifications in parallel
        const [, hostDep, guestDep] = await Promise.all([
          checkEscrowReplayOnChain(connection, kp.publicKey, roomKey, [
            hostDepositSig,
            guestDepositSig,
          ]),
          verifyDepositOnChain(
            connection,
            hostDepositSig,
            escrowPubkeyStr,
            depositAmount,
            tokenMint
          ),
          verifyDepositOnChain(
            connection,
            guestDepositSig,
            escrowPubkeyStr,
            depositAmount,
            tokenMint
          ),
        ]);

        // Strict third-party prohibition: winnerWallet MUST be host or guest deposit signer
        if (winnerWallet !== hostDep.signer && winnerWallet !== guestDep.signer) {
          throw new HttpError(
            403,
            'Prohibido: winnerWallet no coincide con ninguno de los firmantes reales de los depósitos.'
          );
        }

        const totalPot = depositAmount * 2;
        const isSol = isSolToken(tokenMint);
        const { blockhash } = await connection.getLatestBlockhash('confirmed');

        const instructions: SolanaInstruction[] = [
          ixSetComputeUnitLimit(120_000),
          ixSetComputeUnitPrice(150_000n),
          ixMemo(
            `gecko-escrow:${roomKey}:${hostDepositSig.slice(0, 16)}:${guestDepositSig.slice(0, 16)}`
          ),
        ];

        let winnerAmount = Number(
          ((totalPot * (10_000 - PLATFORM_FEE_BPS)) / 10_000).toFixed(6)
        );
        let feeAmount = Number((totalPot - winnerAmount).toFixed(6));

        if (isSol) {
          const totalLamports = Math.max(2, Math.floor(totalPot * LAMPORTS_PER_SOL));
          let feeLamports = Math.max(1, Math.floor((totalLamports * PLATFORM_FEE_BPS) / 10_000));
          let winnerLamports = Math.max(1, totalLamports - feeLamports);

          const [rentExemptMin, winnerBal, treasuryBal] = await Promise.all([
            connection.getMinimumBalanceForRentExemption(0),
            connection.getBalance(winnerWallet),
            connection.getBalance(treasuryAddress),
          ]);

          if (winnerBal + winnerLamports < rentExemptMin) {
            throw new HttpError(
              400,
              'La wallet ganadora está vacía (0 SOL) y necesita recibir al menos 0.001 SOL para cumplir rent-exempt.'
            );
          }

          if (treasuryBal + feeLamports < rentExemptMin) {
            winnerLamports = totalLamports;
            feeLamports = 0;
            winnerAmount = totalPot;
            feeAmount = 0;
          }

          instructions.push(
            ixSystemTransfer(escrowPubkeyStr, winnerWallet, BigInt(winnerLamports))
          );
          if (feeLamports > 0) {
            instructions.push(
              ixSystemTransfer(escrowPubkeyStr, treasuryAddress, BigInt(feeLamports))
            );
          }
        } else {
          const decimals = await resolveSplDecimals(connection, tokenMint);
          const scale = Math.pow(10, decimals);
          const totalBase = BigInt(Math.max(2, Math.floor(totalPot * scale)));
          const feeBase = (totalBase * BigInt(PLATFORM_FEE_BPS)) / BigInt(10_000);
          const winnerBase = totalBase - feeBase;

          const escrowAta = deriveAssociatedTokenAddress(escrowPubkeyStr, tokenMint);
          const winnerAta = deriveAssociatedTokenAddress(winnerWallet, tokenMint);
          const treasuryAta = deriveAssociatedTokenAddress(treasuryAddress, tokenMint);

          instructions.push(
            ixCreateAtaIdempotent(escrowPubkeyStr, winnerAta, winnerWallet, tokenMint),
            ixCreateAtaIdempotent(escrowPubkeyStr, treasuryAta, treasuryAddress, tokenMint),
            ixSplTransfer(escrowAta, winnerAta, escrowPubkeyStr, winnerBase),
            ixSplTransfer(escrowAta, treasuryAta, escrowPubkeyStr, feeBase)
          );
        }

        const tx: SolanaLegacyTx = {
          feePayer: escrowPubkeyStr,
          recentBlockhash: blockhash,
          instructions,
        };

        const signature = await sendAndConfirm(connection, tx, kp);
        usedDepositSigs.add(hostDepositSig);
        usedDepositSigs.add(guestDepositSig);
        settledRooms.set(roomKey, {
          signature,
          winnerAmount,
          feeAmount,
          at: Date.now(),
        });

        return res.status(200).json({ signature, winnerAmount, feeAmount });
      } catch (err) {
        if (err instanceof HttpError) {
          return res.status(err.status).json({ error: err.message });
        }
        return res.status(500).json({
          error: err instanceof Error ? err.message : 'Error ejecutando payout Escrow.',
        });
      } finally {
        inFlightRooms.delete(roomKey);
        inFlightSigs.delete(hostDepositSig);
        inFlightSigs.delete(guestDepositSig);
      }
    }

    if (action === 'refund') {
      const { roomId, network, tokenMint, amount, hostWallet, hostDepositSig } = body;
      if (!roomId || !hostWallet || !amount || !hostDepositSig) {
        return res.status(400).json({ error: 'Faltan parámetros requeridos para refund.' });
      }
      if (!isValidBase58Pubkey(hostWallet)) {
        return res.status(400).json({ error: 'hostWallet inválida (Base58 requerido).' });
      }
      if (!isValidBase58Sig(hostDepositSig)) {
        return res.status(400).json({ error: 'hostDepositSig inválida (Base58 requerido).' });
      }
      if (tokenMint && tokenMint !== 'SOL' && !isValidBase58Pubkey(tokenMint)) {
        return res.status(400).json({ error: 'tokenMint inválido (Base58 requerido).' });
      }

      const kp = getKeypair();
      if (!kp) {
        return res.status(503).json({
          error: 'Escrow service not configured',
        });
      }
      const escrowPubkeyStr = kp.publicKey.toBase58();

      if (usedDepositSigs.has(hostDepositSig)) {
        return res.status(409).json({
          error: 'Esta firma de depósito ya fue liquidada o reembolsada.',
        });
      }

      const roomKey = String(roomId);
      if (inFlightRooms.has(roomKey) || inFlightSigs.has(hostDepositSig)) {
        return res.status(409).json({
          error: 'Operación ya en progreso para esta sala o depósito.',
        });
      }
      inFlightRooms.add(roomKey);
      inFlightSigs.add(hostDepositSig);

      try {
        const connection = await getConn(network);
        const depositAmount = Number(amount);
        if (!Number.isFinite(depositAmount) || depositAmount <= 0) {
          throw new HttpError(400, 'Monto de depósito inválido.');
        }

        const [, hostDep] = await Promise.all([
          checkEscrowReplayOnChain(connection, kp.publicKey, roomKey, [hostDepositSig]),
          verifyDepositOnChain(
            connection,
            hostDepositSig,
            escrowPubkeyStr,
            depositAmount,
            tokenMint
          ),
        ]);

        // Strict third-party prohibition: refund ONLY to the original hostDeposit signer
        if (hostWallet !== hostDep.signer) {
          throw new HttpError(
            403,
            'Prohibido: hostWallet no coincide con el firmante real del depósito.'
          );
        }

        const { blockhash } = await connection.getLatestBlockhash('confirmed');
        const instructions: SolanaInstruction[] = [
          ixSetComputeUnitLimit(100_000),
          ixSetComputeUnitPrice(150_000n),
          ixMemo(`gecko-refund:${roomKey}:${hostDepositSig.slice(0, 16)}`),
        ];

        if (isSolToken(tokenMint)) {
          const lamports = Math.max(1, Math.floor(depositAmount * LAMPORTS_PER_SOL));
          instructions.push(
            ixSystemTransfer(escrowPubkeyStr, hostDep.signer, BigInt(lamports))
          );
        } else {
          const decimals = await resolveSplDecimals(connection, tokenMint);
          const baseAmount = BigInt(
            Math.max(1, Math.floor(depositAmount * Math.pow(10, decimals)))
          );
          const escrowAta = deriveAssociatedTokenAddress(escrowPubkeyStr, tokenMint);
          const hostAta = deriveAssociatedTokenAddress(hostDep.signer, tokenMint);
          instructions.push(
            ixCreateAtaIdempotent(escrowPubkeyStr, hostAta, hostDep.signer, tokenMint),
            ixSplTransfer(escrowAta, hostAta, escrowPubkeyStr, baseAmount)
          );
        }

        const tx: SolanaLegacyTx = {
          feePayer: escrowPubkeyStr,
          recentBlockhash: blockhash,
          instructions,
        };

        const signature = await sendAndConfirm(connection, tx, kp);
        usedDepositSigs.add(hostDepositSig);
        return res.status(200).json({ signature });
      } catch (err) {
        if (err instanceof HttpError) {
          return res.status(err.status).json({ error: err.message });
        }
        return res.status(500).json({
          error: err instanceof Error ? err.message : 'Error reembolsando Escrow.',
        });
      } finally {
        inFlightRooms.delete(roomKey);
        inFlightSigs.delete(hostDepositSig);
      }
    }

    return res.status(400).json({ error: 'Acción inválida. Usa "payout" o "refund".' });
  };
}

const defaultHandler = createEscrowHandler();

export default async function handler(req: any, res: any) {
  return defaultHandler(req, res);
}
