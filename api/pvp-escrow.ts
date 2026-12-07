import {
  ComputeBudgetProgram,
  Connection,
  Keypair,
  LAMPORTS_PER_SOL,
  PublicKey,
  SystemProgram,
  Transaction,
} from '@solana/web3.js';
import {
  TOKEN_PROGRAM_ID,
  createAssociatedTokenAccountIdempotentInstruction,
  createTransferCheckedInstruction,
  getAssociatedTokenAddressSync,
} from '@solana/spl-token';
import bs58 from 'bs58';

const DEFAULT_TREASURY = 'BS51qs912q5bBP22QGbCVRzJkYhc5brkQ2WhnAsx97kn';
const NATIVE_SOL_MINT = 'So11111111111111111111111111111111111111112';
const PLATFORM_FEE_BPS = 500; // 5%

const MAINNET_RPCS = [
  process.env.SOLANA_MAINNET_RPC_URL?.trim(),
  'https://solana-rpc.publicnode.com',
  'https://rpc.ankr.com/solana',
  'https://api.mainnet-beta.solana.com',
].filter((u): u is string => Boolean(u));

const DEVNET_RPC = 'https://api.devnet.solana.com';

// In-memory replay protection (warm serverless instance)
const settledRooms = new Map<string, { signature: string; winnerAmount: number; feeAmount: number; at: number }>();
const usedDepositSigs = new Set<string>();

function getEscrowKeypair(): Keypair | null {
  const raw = process.env.ESCROW_PRIVATE_KEY?.trim();
  if (!raw) return null;
  try {
    if (raw.startsWith('[')) {
      const arr = JSON.parse(raw) as number[];
      return Keypair.fromSecretKey(Uint8Array.from(arr));
    }
    return Keypair.fromSecretKey(bs58.decode(raw));
  } catch {
    return null;
  }
}

async function getWorkingConnection(network?: string): Promise<Connection> {
  if (network === 'devnet') {
    return new Connection(DEVNET_RPC, 'confirmed');
  }
  for (const url of MAINNET_RPCS) {
    try {
      const conn = new Connection(url, 'confirmed');
      await conn.getLatestBlockhash('confirmed');
      return conn;
    } catch {
      // try next
    }
  }
  return new Connection(MAINNET_RPCS[0] || 'https://solana-rpc.publicnode.com', 'confirmed');
}

function isSolToken(tokenMint?: string): boolean {
  return !tokenMint || tokenMint === 'SOL' || tokenMint === NATIVE_SOL_MINT;
}

async function verifyDepositOnChain(
  connection: Connection,
  signature: string,
  escrowPubkeyStr: string,
  expectedAmountUi: number,
  tokenMint?: string
): Promise<void> {
  let tx = null;
  for (let attempt = 0; attempt < 4; attempt++) {
    tx = await connection.getParsedTransaction(signature, {
      commitment: 'confirmed',
      maxSupportedTransactionVersion: 0,
    });
    if (tx) break;
    await new Promise((r) => setTimeout(r, 1200));
  }

  if (!tx) {
    throw new Error(`Depósito ${signature.slice(0, 10)}... aún no encontrado en blockchain.`);
  }
  if (tx.meta?.err) {
    throw new Error(`El depósito ${signature.slice(0, 10)}... falló en Solana.`);
  }

  if (isSolToken(tokenMint)) {
    const keys = tx.transaction.message.accountKeys.map((k: any) =>
      typeof k === 'string' ? k : k.pubkey?.toBase58?.() ?? String(k.pubkey)
    );
    const idx = keys.indexOf(escrowPubkeyStr);
    if (idx === -1) {
      throw new Error(`El depósito ${signature.slice(0, 10)}... no tiene como destino el Escrow.`);
    }
    const pre = tx.meta?.preBalances?.[idx] ?? 0;
    const post = tx.meta?.postBalances?.[idx] ?? 0;
    const receivedLamports = post - pre;
    const expectedLamports = Math.floor(expectedAmountUi * LAMPORTS_PER_SOL);
    if (receivedLamports < expectedLamports * 0.99) {
      throw new Error(
        `Monto insuficiente en depósito ${signature.slice(0, 10)}... (${receivedLamports} < ${expectedLamports} lamports).`
      );
    }
    return;
  }

  // SPL token verification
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

  if (postAmt - preAmt < expectedAmountUi * 0.99) {
    throw new Error(
      `Depósito SPL ${signature.slice(0, 10)}... no acreditó ${expectedAmountUi} tokens al Escrow.`
    );
  }
}

async function resolveSplDecimals(
  connection: Connection,
  mintAddress: string
): Promise<number> {
  try {
    const info = await connection.getParsedAccountInfo(new PublicKey(mintAddress));
    const data = info.value?.data as { parsed?: { info?: { decimals?: number } } } | undefined;
    const dec = data?.parsed?.info?.decimals;
    return typeof dec === 'number' ? dec : 6;
  } catch {
    return 6;
  }
}

async function sendAndConfirmEscrowTx(
  connection: Connection,
  tx: Transaction,
  signer: Keypair
): Promise<string> {
  tx.sign(signer);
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
      throw new Error(`Transacción Escrow fallida: ${JSON.stringify(st.err)}`);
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

export default async function handler(req: any, res: any) {
  res.setHeader('Cache-Control', 'no-store');

  if (req.method === 'GET') {
    const kp = getEscrowKeypair();
    return res.status(200).json({
      enabled: Boolean(kp),
      escrowPubkey: kp ? kp.publicKey.toBase58() : null,
    });
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const kp = getEscrowKeypair();
  if (!kp) {
    return res.status(503).json({
      error: 'Escrow server no configurado (falta ESCROW_PRIVATE_KEY).',
    });
  }

  const body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : req.body || {};
  const action = body.action;
  const escrowPubkeyStr = kp.publicKey.toBase58();
  const treasuryAddress = process.env.VITE_TREASURY_WALLET?.trim() || DEFAULT_TREASURY;

  try {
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

      const existing = settledRooms.get(String(roomId));
      if (existing) {
        return res.status(200).json({
          signature: existing.signature,
          winnerAmount: existing.winnerAmount,
          feeAmount: existing.feeAmount,
          alreadySettled: true,
        });
      }

      if (usedDepositSigs.has(hostDepositSig) || usedDepositSigs.has(guestDepositSig)) {
        return res.status(409).json({
          error: 'Una de las firmas de depósito ya fue utilizada previamente.',
        });
      }

      const connection = await getWorkingConnection(network);
      const depositAmount = Number(amount);

      // Verify both deposits on-chain in parallel
      await Promise.all([
        verifyDepositOnChain(connection, hostDepositSig, escrowPubkeyStr, depositAmount, tokenMint),
        verifyDepositOnChain(connection, guestDepositSig, escrowPubkeyStr, depositAmount, tokenMint),
      ]);

      const winnerPubkey = new PublicKey(winnerWallet);
      const treasuryPubkey = new PublicKey(treasuryAddress);
      const totalPot = depositAmount * 2;
      const isSol = isSolToken(tokenMint);

      const { blockhash } = await connection.getLatestBlockhash('confirmed');
      const tx = new Transaction({
        feePayer: kp.publicKey,
        recentBlockhash: blockhash,
      });
      tx.add(
        ComputeBudgetProgram.setComputeUnitLimit({ units: 120_000 }),
        ComputeBudgetProgram.setComputeUnitPrice({ microLamports: 150_000 })
      );

      let winnerAmount = Number(((totalPot * (10_000 - PLATFORM_FEE_BPS)) / 10_000).toFixed(6));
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
          return res.status(400).json({
            error:
              'La wallet ganadora está vacía (0 SOL) y necesita recibir al menos 0.001 SOL para cumplir rent-exempt.',
          });
        }

        if (treasuryBal + feeLamports < rentExemptMin) {
          winnerLamports = totalLamports;
          feeLamports = 0;
          winnerAmount = totalPot;
          feeAmount = 0;
        }

        tx.add(
          SystemProgram.transfer({
            fromPubkey: kp.publicKey,
            toPubkey: winnerPubkey,
            lamports: winnerLamports,
          })
        );
        if (feeLamports > 0) {
          tx.add(
            SystemProgram.transfer({
              fromPubkey: kp.publicKey,
              toPubkey: treasuryPubkey,
              lamports: feeLamports,
            })
          );
        }
      } else {
        const mintPubkey = new PublicKey(tokenMint);
        const decimals = await resolveSplDecimals(connection, tokenMint);
        const scale = Math.pow(10, decimals);
        const totalBase = BigInt(Math.max(2, Math.floor(totalPot * scale)));
        const feeBase = (totalBase * BigInt(PLATFORM_FEE_BPS)) / BigInt(10_000);
        const winnerBase = totalBase - feeBase;

        const escrowAta = getAssociatedTokenAddressSync(mintPubkey, kp.publicKey);
        const winnerAta = getAssociatedTokenAddressSync(mintPubkey, winnerPubkey);
        const treasuryAta = getAssociatedTokenAddressSync(mintPubkey, treasuryPubkey);

        tx.add(
          createAssociatedTokenAccountIdempotentInstruction(
            kp.publicKey,
            winnerAta,
            winnerPubkey,
            mintPubkey
          ),
          createAssociatedTokenAccountIdempotentInstruction(
            kp.publicKey,
            treasuryAta,
            treasuryPubkey,
            mintPubkey
          ),
          createTransferCheckedInstruction(
            escrowAta,
            mintPubkey,
            winnerAta,
            kp.publicKey,
            winnerBase,
            decimals,
            [],
            TOKEN_PROGRAM_ID
          ),
          createTransferCheckedInstruction(
            escrowAta,
            mintPubkey,
            treasuryAta,
            kp.publicKey,
            feeBase,
            decimals,
            [],
            TOKEN_PROGRAM_ID
          )
        );
      }

      const signature = await sendAndConfirmEscrowTx(connection, tx, kp);
      usedDepositSigs.add(hostDepositSig);
      usedDepositSigs.add(guestDepositSig);
      settledRooms.set(String(roomId), {
        signature,
        winnerAmount,
        feeAmount,
        at: Date.now(),
      });

      return res.status(200).json({ signature, winnerAmount, feeAmount });
    }

    if (action === 'refund') {
      const { roomId, network, tokenMint, amount, hostWallet, hostDepositSig } = body;
      if (!roomId || !hostWallet || !amount || !hostDepositSig) {
        return res.status(400).json({ error: 'Faltan parámetros requeridos para refund.' });
      }
      if (usedDepositSigs.has(hostDepositSig)) {
        return res.status(409).json({
          error: 'Esta firma de depósito ya fue liquidada o reembolsada.',
        });
      }

      const connection = await getWorkingConnection(network);
      const depositAmount = Number(amount);
      await verifyDepositOnChain(
        connection,
        hostDepositSig,
        escrowPubkeyStr,
        depositAmount,
        tokenMint
      );

      const hostPubkey = new PublicKey(hostWallet);
      const { blockhash } = await connection.getLatestBlockhash('confirmed');
      const tx = new Transaction({
        feePayer: kp.publicKey,
        recentBlockhash: blockhash,
      });
      tx.add(
        ComputeBudgetProgram.setComputeUnitLimit({ units: 100_000 }),
        ComputeBudgetProgram.setComputeUnitPrice({ microLamports: 150_000 })
      );

      if (isSolToken(tokenMint)) {
        const lamports = Math.max(1, Math.floor(depositAmount * LAMPORTS_PER_SOL));
        tx.add(
          SystemProgram.transfer({
            fromPubkey: kp.publicKey,
            toPubkey: hostPubkey,
            lamports,
          })
        );
      } else {
        const mintPubkey = new PublicKey(tokenMint);
        const decimals = await resolveSplDecimals(connection, tokenMint);
        const baseAmount = BigInt(Math.max(1, Math.floor(depositAmount * Math.pow(10, decimals))));
        const escrowAta = getAssociatedTokenAddressSync(mintPubkey, kp.publicKey);
        const hostAta = getAssociatedTokenAddressSync(mintPubkey, hostPubkey);
        tx.add(
          createAssociatedTokenAccountIdempotentInstruction(
            kp.publicKey,
            hostAta,
            hostPubkey,
            mintPubkey
          ),
          createTransferCheckedInstruction(
            escrowAta,
            mintPubkey,
            hostAta,
            kp.publicKey,
            baseAmount,
            decimals,
            [],
            TOKEN_PROGRAM_ID
          )
        );
      }

      const signature = await sendAndConfirmEscrowTx(connection, tx, kp);
      usedDepositSigs.add(hostDepositSig);
      return res.status(200).json({ signature });
    }

    return res.status(400).json({ error: 'Acción inválida. Usa "payout" o "refund".' });
  } catch (err) {
    return res.status(500).json({
      error: err instanceof Error ? err.message : 'Error ejecutando operación Escrow.',
    });
  }
}
