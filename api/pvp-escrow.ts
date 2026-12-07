import type { Connection, Keypair, PublicKey, Transaction } from '@solana/web3.js';

const LAMPORTS_PER_SOL = 1_000_000_000;

async function loadSolanaLibs() {
  const [web3, splToken] = await Promise.all([
    import('@solana/web3.js'),
    import('@solana/spl-token'),
  ]);
  return { web3, splToken };
}

const BASE58_ALPHABET = '123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz';
const BASE58_MAP = new Map<string, number>(
  Array.from(BASE58_ALPHABET).map((ch, idx) => [ch, idx])
);

export function decodeBase58(input: string): Uint8Array {
  if (!input || typeof input !== 'string') {
    throw new Error('Invalid Base58 input');
  }
  const bytes: number[] = [0];
  for (let i = 0; i < input.length; i++) {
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
  for (let i = 0; i < input.length && input[i] === '1'; i++) {
    bytes.push(0);
  }
  return Uint8Array.from(bytes.reverse());
}

export function encodeBase58(bytes: Uint8Array): string {
  if (bytes.length === 0) return '';
  const digits: number[] = [0];
  for (let i = 0; i < bytes.length; i++) {
    let carry = bytes[i];
    for (let j = 0; j < digits.length; j++) {
      carry += digits[j] << 8;
      digits[j] = carry % 58;
      carry = (carry / 58) | 0;
    }
    while (carry > 0) {
      digits.push(carry % 58);
      carry = (carry / 58) | 0;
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
const MEMO_PROGRAM_ID_STR = 'MemoSq4gqABAXKb96qnH8TysNcWxMyWCqXgDLGmfcHr';
const PLATFORM_FEE_BPS = 500; // 5%
const MAX_DEPOSIT_AGE_SECONDS = 900; // 15 minutes

const MAINNET_RPCS = [
  process.env.SOLANA_MAINNET_RPC_URL?.trim(),
  'https://solana-rpc.publicnode.com',
  'https://rpc.ankr.com/solana',
  'https://api.mainnet-beta.solana.com',
].filter((u): u is string => Boolean(u));

const DEVNET_RPC = 'https://api.devnet.solana.com';

class HttpError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

export interface EscrowDeps {
  getKeypair?: () => Keypair | null;
  getConnection?: (network?: string) => Promise<Connection>;
  sendAndConfirm?: (
    connection: Connection,
    tx: Transaction,
    signer: Keypair
  ) => Promise<string>;
}

function defaultGetEscrowKeypair(): Keypair | null {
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
        toString: () => pubBase58,
        toBytes: () => pubBytes,
        toBuffer: () => Buffer.from(pubBytes),
      } as unknown as PublicKey,
      secretKey,
    } as Keypair;
  } catch {
    return null;
  }
}

async function defaultGetWorkingConnection(network?: string): Promise<Connection> {
  const { web3 } = await loadSolanaLibs();
  if (network === 'devnet') {
    return new web3.Connection(DEVNET_RPC, 'confirmed');
  }
  for (const url of MAINNET_RPCS) {
    try {
      const conn = new web3.Connection(url, 'confirmed');
      await conn.getLatestBlockhash('confirmed');
      return conn;
    } catch {
      // try next
    }
  }
  return new web3.Connection(MAINNET_RPCS[0] || 'https://solana-rpc.publicnode.com', 'confirmed');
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
  connection: Connection,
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
  connection: Connection,
  escrowPubkey: PublicKey,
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
  connection: Connection,
  mintAddress: string
): Promise<number> {
  try {
    const { web3 } = await loadSolanaLibs();
    const info = await connection.getParsedAccountInfo(new web3.PublicKey(mintAddress));
    const data = info.value?.data as { parsed?: { info?: { decimals?: number } } } | undefined;
    const dec = data?.parsed?.info?.decimals;
    return typeof dec === 'number' ? dec : 6;
  } catch {
    return 6;
  }
}

async function defaultSendAndConfirmEscrowTx(
  connection: Connection,
  tx: Transaction,
  signer: Keypair
): Promise<string> {
  const { web3 } = await loadSolanaLibs();
  const realSigner = web3.Keypair.fromSecretKey(signer.secretKey);
  tx.sign(realSigner);
  const rawTx = tx.serialize();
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

        const { web3, splToken } = await loadSolanaLibs();
        const winnerPubkey = new web3.PublicKey(winnerWallet);
        const treasuryPubkey = new web3.PublicKey(treasuryAddress);
        const totalPot = depositAmount * 2;
        const isSol = isSolToken(tokenMint);

        const { blockhash } = await connection.getLatestBlockhash('confirmed');
        const tx = new web3.Transaction({
          feePayer: kp.publicKey,
          recentBlockhash: blockhash,
        });
        tx.add(
          web3.ComputeBudgetProgram.setComputeUnitLimit({ units: 120_000 }),
          web3.ComputeBudgetProgram.setComputeUnitPrice({ microLamports: 150_000 }),
          new web3.TransactionInstruction({
            keys: [],
            programId: new web3.PublicKey(MEMO_PROGRAM_ID_STR),
            data: Buffer.from(
              `gecko-escrow:${roomKey}:${hostDepositSig.slice(0, 16)}:${guestDepositSig.slice(0, 16)}`,
              'utf8'
            ),
          })
        );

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
            connection.getBalance(winnerPubkey),
            connection.getBalance(treasuryPubkey),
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

          tx.add(
            web3.SystemProgram.transfer({
              fromPubkey: kp.publicKey,
              toPubkey: winnerPubkey,
              lamports: winnerLamports,
            })
          );
          if (feeLamports > 0) {
            tx.add(
              web3.SystemProgram.transfer({
                fromPubkey: kp.publicKey,
                toPubkey: treasuryPubkey,
                lamports: feeLamports,
              })
            );
          }
        } else {
          const mintPubkey = new web3.PublicKey(tokenMint);
          const decimals = await resolveSplDecimals(connection, tokenMint);
          const scale = Math.pow(10, decimals);
          const totalBase = BigInt(Math.max(2, Math.floor(totalPot * scale)));
          const feeBase = (totalBase * BigInt(PLATFORM_FEE_BPS)) / BigInt(10_000);
          const winnerBase = totalBase - feeBase;

          const escrowAta = splToken.getAssociatedTokenAddressSync(mintPubkey, kp.publicKey);
          const winnerAta = splToken.getAssociatedTokenAddressSync(mintPubkey, winnerPubkey);
          const treasuryAta = splToken.getAssociatedTokenAddressSync(mintPubkey, treasuryPubkey);

          tx.add(
            splToken.createAssociatedTokenAccountIdempotentInstruction(
              kp.publicKey,
              winnerAta,
              winnerPubkey,
              mintPubkey
            ),
            splToken.createAssociatedTokenAccountIdempotentInstruction(
              kp.publicKey,
              treasuryAta,
              treasuryPubkey,
              mintPubkey
            ),
            splToken.createTransferCheckedInstruction(
              escrowAta,
              mintPubkey,
              winnerAta,
              kp.publicKey,
              winnerBase,
              decimals,
              [],
              splToken.TOKEN_PROGRAM_ID
            ),
            splToken.createTransferCheckedInstruction(
              escrowAta,
              mintPubkey,
              treasuryAta,
              kp.publicKey,
              feeBase,
              decimals,
              [],
              splToken.TOKEN_PROGRAM_ID
            )
          );
        }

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

        const { web3, splToken } = await loadSolanaLibs();
        const hostPubkey = new web3.PublicKey(hostDep.signer);
        const { blockhash } = await connection.getLatestBlockhash('confirmed');
        const tx = new web3.Transaction({
          feePayer: kp.publicKey,
          recentBlockhash: blockhash,
        });
        tx.add(
          web3.ComputeBudgetProgram.setComputeUnitLimit({ units: 100_000 }),
          web3.ComputeBudgetProgram.setComputeUnitPrice({ microLamports: 150_000 }),
          new web3.TransactionInstruction({
            keys: [],
            programId: new web3.PublicKey(MEMO_PROGRAM_ID_STR),
            data: Buffer.from(`gecko-refund:${roomKey}:${hostDepositSig.slice(0, 16)}`, 'utf8'),
          })
        );

        if (isSolToken(tokenMint)) {
          const lamports = Math.max(1, Math.floor(depositAmount * LAMPORTS_PER_SOL));
          tx.add(
            web3.SystemProgram.transfer({
              fromPubkey: kp.publicKey,
              toPubkey: hostPubkey,
              lamports,
            })
          );
        } else {
          const mintPubkey = new web3.PublicKey(tokenMint);
          const decimals = await resolveSplDecimals(connection, tokenMint);
          const baseAmount = BigInt(
            Math.max(1, Math.floor(depositAmount * Math.pow(10, decimals)))
          );
          const escrowAta = splToken.getAssociatedTokenAddressSync(mintPubkey, kp.publicKey);
          const hostAta = splToken.getAssociatedTokenAddressSync(mintPubkey, hostPubkey);
          tx.add(
            splToken.createAssociatedTokenAccountIdempotentInstruction(
              kp.publicKey,
              hostAta,
              hostPubkey,
              mintPubkey
            ),
            splToken.createTransferCheckedInstruction(
              escrowAta,
              mintPubkey,
              hostAta,
              kp.publicKey,
              baseAmount,
              decimals,
              [],
              splToken.TOKEN_PROGRAM_ID
            )
          );
        }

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
