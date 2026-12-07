import Peer, { type DataConnection } from 'peerjs';
import {
  ComputeBudgetProgram,
  Connection,
  LAMPORTS_PER_SOL,
  PublicKey,
  SystemProgram,
  Transaction,
} from '@solana/web3.js';
import {
  createAssociatedTokenAccountIdempotentInstruction,
  createTransferCheckedInstruction,
  getAssociatedTokenAddressSync,
} from '@solana/spl-token';
import type { GeckoId, PvpPacket, PvpRoomParticipant, PvpRules } from '../types/game';
import { WssRoomChannel } from '../utils/wssPubSub';

const NATIVE_SOL_MINT = 'So11111111111111111111111111111111111111112';
export const MAX_PVP_RACERS = 5;
export const PLATFORM_FEE_BPS = 500; // 5% platform fee
export const TREASURY_WALLET =
  import.meta.env.VITE_TREASURY_WALLET || '9WzDXwBbmkg8ZTbNMqUxvQRAyrZzDsGYdLVL9zYtAWWM';

export function generateRoomCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let out = '';
  for (let i = 0; i < 6; i++) {
    out += chars[Math.floor(Math.random() * chars.length)];
  }
  return out;
}

export function getPvpPeerId(roomCode: string): string {
  return `gecko-dash-pvp-${roomCode.trim().toUpperCase()}`;
}

export function extractRoomCode(input: string): string {
  const trimmed = input.trim();
  if (!trimmed) return '';
  try {
    if (trimmed.includes('pvp=')) {
      const url = new URL(trimmed.startsWith('http') ? trimmed : `https://x.local/${trimmed}`);
      const code = url.searchParams.get('pvp');
      if (code) return code.trim().toUpperCase().slice(0, 6);
    }
  } catch {
    // Fall back to direct code parsing
  }
  return trimmed.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6);
}

export interface DevnetAirdropResult {
  ok: boolean;
  signature?: string;
  copiedWallet?: boolean;
  fallbackUrl?: string;
}

export async function requestDevnetAirdrop(
  connection: Connection,
  publicKey: PublicKey
): Promise<DevnetAirdropResult> {
  const lamports = Math.round(0.5 * LAMPORTS_PER_SOL);
  try {
    const sig = await connection.requestAirdrop(publicKey, lamports);
    return { ok: true, signature: sig };
  } catch {
    // Fallback to Ankr Devnet RPC
    try {
      const ankrConn = new Connection('https://rpc.ankr.com/solana_devnet', 'confirmed');
      const sig = await ankrConn.requestAirdrop(publicKey, lamports);
      return { ok: true, signature: sig };
    } catch {
      let copiedWallet = false;
      try {
        await navigator.clipboard.writeText(publicKey.toBase58());
        copiedWallet = true;
      } catch {
        // ignore clipboard error
      }
      return {
        ok: false,
        copiedWallet,
        fallbackUrl: 'https://faucet.solana.com',
      };
    }
  }
}

export async function fetchSplTokenDecimals(
  connection: Connection,
  mintAddress: string
): Promise<number> {
  if (!mintAddress || mintAddress === 'SOL' || mintAddress === NATIVE_SOL_MINT) {
    return 9;
  }
  try {
    const info = await connection.getParsedAccountInfo(new PublicKey(mintAddress));
    const parsed = info.value?.data as
      | { parsed?: { info?: { decimals?: number } } }
      | undefined;
    const dec = parsed?.parsed?.info?.decimals;
    if (typeof dec === 'number') return dec;
  } catch {
    // Fallback to 6 decimals
  }
  return 6;
}

async function queryBalanceOnConnection(
  conn: Connection,
  publicKey: PublicKey,
  mintAddress?: string
): Promise<number> {
  if (!mintAddress || mintAddress === 'SOL' || mintAddress === NATIVE_SOL_MINT) {
    const lamports = await conn.getBalance(publicKey);
    return lamports / LAMPORTS_PER_SOL;
  }

  const mintPubkey = new PublicKey(mintAddress);
  const accounts = await conn.getParsedTokenAccountsByOwner(publicKey, {
    mint: mintPubkey,
  });

  let total = 0;
  for (const acc of accounts.value) {
    const uiAmount =
      acc.account.data.parsed?.info?.tokenAmount?.uiAmount ?? 0;
    if (typeof uiAmount === 'number') {
      total += uiAmount;
    }
  }
  return total;
}

export async function checkSolanaTokenBalance(
  connection: Connection,
  publicKey: PublicKey,
  mintAddress?: string
): Promise<number> {
  try {
    return await queryBalanceOnConnection(connection, publicKey, mintAddress);
  } catch (primaryErr) {
    try {
      const fallbackConn = new Connection('https://solana-rpc.publicnode.com', 'confirmed');
      return await queryBalanceOnConnection(fallbackConn, publicKey, mintAddress);
    } catch (fallbackErr) {
      const msg =
        fallbackErr instanceof Error
          ? fallbackErr.message
          : primaryErr instanceof Error
          ? primaryErr.message
          : String(primaryErr);
      throw new Error(msg);
    }
  }
}

export function buildPvpAgreementMessage(
  rules: PvpRules,
  role: 'HOST' | 'GUEST'
): string {
  const wagerText =
    rules.wagerMode === 'wager' && rules.wagerToken
      ? `${rules.wagerAmount} ${rules.wagerTokenSymbol || rules.wagerToken.symbol} (${rules.wagerTokenMint || rules.wagerToken.mintAddress || 'SOL'}) [Fee ${((rules.platformFeeBps ?? PLATFORM_FEE_BPS) / 100).toFixed(0)}%]`
      : 'FRIENDLY (0)';
  return [
    `Gecko Dash PvP Agreement`,
    `Role: ${role}`,
    `Room: ${rules.roomCode}`,
    `Land: ${rules.landId}`,
    `Duration: ${rules.durationSeconds}s`,
    `Nitro: ${rules.allowNitro ? 'ALLOWED' : 'BLOCKED'}`,
    `NFT Traits: ${rules.allowNftTraits ? 'ACTIVE' : 'EQUALIZED'}`,
    `Wager: ${wagerText}`,
  ].join(' | ');
}

export async function signPvpAgreement(
  signMessage: (message: Uint8Array) => Promise<Uint8Array>,
  rules: PvpRules,
  role: 'HOST' | 'GUEST'
): Promise<string> {
  const msg = buildPvpAgreementMessage(rules, role);
  const encoded = new TextEncoder().encode(msg);
  const sigBytes = await signMessage(encoded);
  return btoa(String.fromCharCode(...sigBytes));
}

export interface PvpPeerSession {
  peer: Peer | null;
  guestId?: string;
  transport: 'webrtc' | 'wss' | 'http-relay';
  send: (packet: PvpPacket) => void;
  subscribe: (listener: (packet: PvpPacket) => void) => () => void;
  markMatchStarted?: () => void;
  close: () => void;
}

const PEER_CONFIG = {
  debug: 1,
  config: {
    iceServers: [
      { urls: 'stun:stun.l.google.com:19302' },
      { urls: 'stun:stun1.l.google.com:19302' },
      { urls: 'stun:stun.cloudflare.com:3478' },
      {
        urls: 'turn:openrelay.metered.ca:80',
        username: 'openrelayproject',
        credential: 'openrelayproject',
      },
      {
        urls: 'turn:openrelay.metered.ca:443',
        username: 'openrelayproject',
        credential: 'openrelayproject',
      },
    ],
  },
};

async function postRelayPacket(roomCode: string, senderId: string, packet: PvpPacket) {
  try {
    await fetch('/api/pvp', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ roomCode, senderId, packet }),
    });
  } catch {
    // Best-effort relay mirror
  }
}

export function createHostPeer(params: {
  roomCode: string;
  hostWallet: string;
  hostGeckoId: GeckoId;
  getRules: () => PvpRules;
  onPacket: (packet: PvpPacket) => void;
  onRosterChange: (racers: PvpRoomParticipant[], spectatorCount: number) => void;
  onError: (err: string) => void;
}): PvpPeerSession {
  const roomCode = params.roomCode.trim().toUpperCase();
  const peerId = getPvpPeerId(roomCode);
  const peer = new Peer(peerId, PEER_CONFIG);
  const connections = new Map<string, DataConnection>();
  const listeners = new Set<(packet: PvpPacket) => void>();

  let matchStarted = false;
  let closed = false;
  let relaySeq = 0;
  let racers: PvpRoomParticipant[] = [
    {
      peerId: 'host',
      wallet: params.hostWallet,
      geckoId: params.hostGeckoId,
      role: 'HOST',
      signed: true,
    },
  ];
  const spectators = new Set<string>();

  const emitLocal = (packet: PvpPacket) => {
    params.onPacket(packet);
    listeners.forEach((cb) => cb(packet));
  };

  let wssChannel: WssRoomChannel | null = null;

  const broadcastAll = (packet: PvpPacket, excludePeerId?: string) => {
    connections.forEach((conn, id) => {
      if (id !== excludePeerId && conn.open) {
        conn.send(packet);
      }
    });
    wssChannel?.publish(packet);
    void postRelayPacket(roomCode, 'host', packet);
  };

  const broadcastRoster = () => {
    const currentRules = params.getRules();
    params.onRosterChange([...racers], spectators.size);
    broadcastAll({
      type: 'ROOM_ROSTER',
      racers: [...racers],
      spectatorCount: spectators.size,
      matchStarted,
      rules: { ...currentRules, participants: [...racers] },
    });
  };

  const handleGuestJoin = (
    joinId: string,
    packet: Extract<PvpPacket, { type: 'GUEST_JOIN' }>,
    directConn?: DataConnection
  ) => {
    if (packet.wallet === 'SyncPing') {
      const currentRules = params.getRules();
      directConn?.send({ type: 'RULES_SYNC', rules: currentRules });
      wssChannel?.publish({ type: 'RULES_SYNC', rules: currentRules });
      broadcastRoster();
      return;
    }

    const existingIdx = racers.findIndex(
      (r) => r.peerId === joinId || (packet.wallet !== 'DemoPlayer.sol' && r.wallet === packet.wallet)
    );

    if ((!matchStarted && racers.length < MAX_PVP_RACERS) || existingIdx >= 0) {
      const participant: PvpRoomParticipant = {
        peerId: joinId,
        wallet: packet.wallet,
        geckoId: packet.geckoId,
        role: 'RACER',
        signed: Boolean(packet.guestSignature),
      };
      if (existingIdx >= 0) {
        racers[existingIdx] = participant;
      } else {
        racers = [...racers, participant];
      }
      const currentRules = params.getRules();
      directConn?.send({ type: 'RULES_SYNC', rules: currentRules });
      wssChannel?.publish({ type: 'RULES_SYNC', rules: currentRules });
      broadcastRoster();
      emitLocal({ ...packet, peerId: joinId });
    } else {
      spectators.add(joinId);
      const currentRules = params.getRules();
      const specRoster: PvpPacket = {
        type: 'ROOM_ROSTER',
        racers: [...racers],
        spectatorCount: spectators.size,
        assignedRole: 'spectator',
        matchStarted,
        rules: { ...currentRules, participants: [...racers] },
      };
      directConn?.send(specRoster);
      broadcastRoster();
    }
  };

  // Start WebSocket multi-broker channel immediately in parallel with PeerJS
  wssChannel = new WssRoomChannel({
    roomCode,
    senderId: 'host',
    onConnected: () => {
      if (closed) return;
      const currentRules = params.getRules();
      wssChannel?.publish({ type: 'RULES_SYNC', rules: currentRules });
      wssChannel?.publish({
        type: 'ROOM_ROSTER',
        racers: [...racers],
        spectatorCount: spectators.size,
        matchStarted,
        rules: { ...currentRules, participants: [...racers] },
      });
    },
    onPacket: (packet, senderId) => {
      if (closed) return;
      if (packet.type === 'GUEST_JOIN') {
        const joinId = packet.guestId || packet.peerId || senderId;
        handleGuestJoin(joinId, packet);
      } else if (
        packet.type === 'STATE' ||
        packet.type === 'ATTACK' ||
        packet.type === 'FINISH' ||
        packet.type === 'CHAT_MSG'
      ) {
        connections.forEach((c) => {
          if (c.open) c.send(packet);
        });
        emitLocal(packet);
      } else {
        emitLocal(packet);
      }
    },
  });

  // Publish initial rules to HTTP relay as secondary fallback
  void postRelayPacket(roomCode, 'host', {
    type: 'RULES_SYNC',
    rules: params.getRules(),
  });

  const relayPollId = window.setInterval(async () => {
    if (closed) return;
    try {
      const res = await fetch(
        `/api/pvp?room=${encodeURIComponent(roomCode)}&since=${relaySeq}&clientId=host`
      );
      if (!res.ok) return;
      const data = await res.json();
      if (typeof data?.seq === 'number') {
        relaySeq = Math.max(relaySeq, data.seq);
      }
      if (Array.isArray(data?.events)) {
        for (const ev of data.events) {
          const pkt = ev.packet as PvpPacket;
          if (!pkt) continue;
          if (pkt.type === 'GUEST_JOIN') {
            const pId = pkt.guestId || pkt.peerId || ev.senderId || pkt.wallet;
            handleGuestJoin(pId, pkt);
          } else if (
            pkt.type === 'STATE' ||
            pkt.type === 'ATTACK' ||
            pkt.type === 'FINISH' ||
            pkt.type === 'CHAT_MSG'
          ) {
            emitLocal(pkt);
          }
        }
      }
    } catch {
      // Ignore transient relay poll errors
    }
  }, 1000);

  peer.on('connection', (conn) => {
    connections.set(conn.peer, conn);

    conn.on('open', () => {
      const currentRules = params.getRules();
      const canJoinAsRacer = !matchStarted && racers.length < MAX_PVP_RACERS;

      if (canJoinAsRacer) {
        conn.send({ type: 'RULES_SYNC', rules: currentRules });
        conn.send({
          type: 'ROOM_ROSTER',
          racers: [...racers],
          spectatorCount: spectators.size,
          assignedRole: 'racer',
          matchStarted,
          rules: currentRules,
        });
      } else {
        spectators.add(conn.peer);
        conn.send({
          type: 'ROOM_ROSTER',
          racers: [...racers],
          spectatorCount: spectators.size,
          assignedRole: 'spectator',
          matchStarted,
          rules: { ...currentRules, participants: [...racers] },
        });
        broadcastRoster();
      }
    });

    conn.on('data', (raw) => {
      if (!raw || typeof raw !== 'object') return;
      const packet = raw as PvpPacket;

      if (packet.type === 'GUEST_JOIN') {
        const joinId = packet.guestId || packet.peerId || conn.peer;
        handleGuestJoin(joinId, packet, conn);
        return;
      }

      if (
        packet.type === 'STATE' ||
        packet.type === 'ATTACK' ||
        packet.type === 'FINISH' ||
        packet.type === 'CHAT_MSG'
      ) {
        broadcastAll(packet, conn.peer);
        emitLocal(packet);
      } else {
        emitLocal(packet);
      }
    });

    conn.on('close', () => {
      connections.delete(conn.peer);
      racers = racers.filter((r) => r.peerId !== conn.peer);
      spectators.delete(conn.peer);
      broadcastRoster();
    });

    conn.on('error', (err) => {
      params.onError(err?.message ?? 'Error de conexión P2P');
    });
  });

  peer.on('error', () => {
    // WSS channel keeps room alive even if PeerJS signaling has an issue
  });

  return {
    peer,
    transport: 'wss',
    send: (packet: PvpPacket) => {
      if (packet.type === 'COUNTDOWN_START') {
        matchStarted = true;
      }
      broadcastAll(packet);
    },
    subscribe: (listener) => {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    markMatchStarted: () => {
      matchStarted = true;
    },
    close: () => {
      closed = true;
      window.clearInterval(relayPollId);
      wssChannel?.close();
      try {
        connections.forEach((c) => c.close());
        connections.clear();
        peer.destroy();
      } catch {
        // Ignore cleanup errors
      }
    },
  };
}

export function connectGuestPeer(params: {
  roomCode: string;
  onPacket: (packet: PvpPacket) => void;
  onConnected: () => void;
  onProgress?: (step: 1 | 2 | 3, message: string) => void;
  onError: (err: string) => void;
}): PvpPeerSession {
  const roomCode = params.roomCode.trim().toUpperCase();
  const guestId = `g_${Math.random().toString(36).slice(2, 10)}`;
  const peer = new Peer(PEER_CONFIG);
  let activeConn: DataConnection | null = null;
  const listeners = new Set<(packet: PvpPacket) => void>();

  let closed = false;
  let isOpen = false;
  let gotRules = false;
  let wssReady = false;
  let usingRelay = false;
  let relaySeq = 0;
  let relayPollId: number | null = null;
  let rulesRetryTimer: number | null = null;

  const emitPacket = (packet: PvpPacket) => {
    if (packet.type === 'RULES_SYNC' || (packet.type === 'ROOM_ROSTER' && packet.rules)) {
      if (!gotRules) {
        gotRules = true;
        isOpen = true;
        window.clearTimeout(connectTimeoutId);
        if (rulesRetryTimer) {
          window.clearTimeout(rulesRetryTimer);
          rulesRetryTimer = null;
        }
        params.onProgress?.(3, '3/3 Sincronizando sala...');
        params.onConnected();
      }
    }
    params.onPacket(packet);
    listeners.forEach((cb) => cb(packet));
  };

  const wssChannel = new WssRoomChannel({
    roomCode,
    senderId: guestId,
    onConnected: () => {
      if (closed) return;
      wssReady = true;
      session.transport = 'wss';
      params.onProgress?.(2, '2/3 Canal WebSocket listo — pidiendo reglas al Host...');
      // Ask Host for RULES_SYNC / ROOM_ROSTER immediately
      wssChannel.publish({
        type: 'GUEST_JOIN',
        guestId,
        wallet: 'SyncPing',
        geckoId: 'rookie_house',
      });
    },
    onPacket: (packet) => {
      if (closed) return;
      emitPacket(packet);
    },
  });

  const session: PvpPeerSession = {
    peer,
    guestId,
    transport: 'wss',
    send: (packet: PvpPacket) => {
      const enriched =
        packet.type === 'GUEST_JOIN'
          ? { ...packet, guestId, peerId: guestId }
          : packet;
      wssChannel.publish(enriched);
      if (activeConn && activeConn.open) {
        activeConn.send(enriched);
      }
      if (usingRelay) {
        void postRelayPacket(roomCode, guestId, enriched);
      }
    },
    subscribe: (listener) => {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    close: () => {
      closed = true;
      window.clearTimeout(connectTimeoutId);
      if (rulesRetryTimer) window.clearTimeout(rulesRetryTimer);
      if (relayPollId) window.clearInterval(relayPollId);
      wssChannel.close();
      try {
        activeConn?.close();
        peer.destroy();
      } catch {
        // Ignore cleanup errors
      }
    },
  };

  const tryHttpRelayFallback = async (reason: string) => {
    if (closed || isOpen || gotRules || usingRelay) return;
    try {
      const res = await fetch(
        `/api/pvp?room=${encodeURIComponent(roomCode)}&since=0&clientId=${guestId}`
      );
      if (!res.ok) {
        if (!wssReady) params.onError(reason);
        return;
      }
      const data = await res.json();
      if (!data?.ok || !data?.rules) {
        if (!wssReady) params.onError(reason);
        return;
      }

      usingRelay = true;
      session.transport = 'http-relay';
      params.onProgress?.(3, '3/3 Canal Relay HTTP activo...');
      params.onConnected();
      emitPacket({ type: 'RULES_SYNC', rules: data.rules });

      const racers = Array.isArray(data.racers) ? data.racers : [];
      const assignedRole =
        !data.matchStarted && racers.length < MAX_PVP_RACERS ? 'racer' : 'spectator';
      emitPacket({
        type: 'ROOM_ROSTER',
        racers,
        spectatorCount: Number(data.spectatorCount) || 0,
        assignedRole,
        matchStarted: Boolean(data.matchStarted),
        rules: data.rules,
      });

      relaySeq = Number(data.seq) || 0;
      relayPollId = window.setInterval(async () => {
        if (closed) return;
        try {
          const pollRes = await fetch(
            `/api/pvp?room=${encodeURIComponent(roomCode)}&since=${relaySeq}&clientId=${guestId}`
          );
          if (!pollRes.ok) return;
          const pollData = await pollRes.json();
          if (typeof pollData?.seq === 'number') {
            relaySeq = Math.max(relaySeq, pollData.seq);
          }
          if (Array.isArray(pollData?.events)) {
            for (const ev of pollData.events) {
              if (ev?.packet) emitPacket(ev.packet as PvpPacket);
            }
          }
        } catch {
          // ignore transient poll failure
        }
      }, 500);
    } catch {
      if (!wssReady) params.onError(reason);
    }
  };

  params.onProgress?.(1, '1/3 Conectando...');

  const connectTimeoutId = window.setTimeout(() => {
    if (!gotRules && !closed && !usingRelay) {
      void tryHttpRelayFallback(
        'No se pudo conectar con el Host. Verifica que la sala siga abierta o usa Reintentar'
      );
    }
  }, 8_000);

  peer.on('open', () => {
    if (closed || usingRelay) return;
    if (!wssReady) {
      params.onProgress?.(2, '2/3 Negociando canal...');
    }
    const hostId = getPvpPeerId(roomCode);
    const conn = peer.connect(hostId, { reliable: true });
    activeConn = conn;

    conn.on('open', () => {
      if (closed || usingRelay) return;
      isOpen = true;
      window.clearTimeout(connectTimeoutId);
      params.onProgress?.(3, '3/3 Sincronizando sala...');
      params.onConnected();

      rulesRetryTimer = window.setTimeout(() => {
        if (!gotRules && !closed && conn.open) {
          conn.send({
            type: 'GUEST_JOIN',
            guestId,
            wallet: 'SyncPing',
            geckoId: 'rookie_house',
          });
        }
      }, 1500);
    });

    conn.on('data', (raw) => {
      if (raw && typeof raw === 'object') {
        emitPacket(raw as PvpPacket);
      }
    });

    conn.on('error', () => {
      // WSS channel continues handling communication
    });
  });

  peer.on('error', () => {
    // WSS channel continues handling communication
  });

  return session;
}

export function isValidSolanaPublicKey(addr?: string): boolean {
  if (!addr || addr.startsWith('SimRival') || addr === 'DemoPlayer.sol') {
    return false;
  }
  try {
    new PublicKey(addr);
    return true;
  } catch {
    return false;
  }
}

function formatSolanaTxError(errVal: unknown): string {
  const raw = JSON.stringify(errVal);
  if (raw.includes('InsufficientFundsForRent')) {
    return 'Error de renta en Solana (InsufficientFundsForRent): una de las cuentas receptoras tiene 0 SOL y el monto enviado no alcanza el mínimo rent-exempt (~0.00089 SOL).';
  }
  return `Transacción fallida en Solana: ${raw}`;
}

async function waitForSignatureConfirmation(
  connection: Connection,
  signature: string,
  rawTx?: Uint8Array
): Promise<void> {
  const TIMEOUT_MS = 45_000;
  const POLL_MS = 1_500;
  const REBROADCAST_MS = 2_000;
  const startedAt = Date.now();
  let lastRebroadcastAt = Date.now();

  while (Date.now() - startedAt < TIMEOUT_MS) {
    if (rawTx && Date.now() - lastRebroadcastAt >= REBROADCAST_MS) {
      lastRebroadcastAt = Date.now();
      void connection
        .sendRawTransaction(rawTx, { skipPreflight: true, maxRetries: 0 })
        .catch(() => {});
    }

    try {
      const res = await connection.getSignatureStatuses([signature], {
        searchTransactionHistory: true,
      });
      const st = res?.value?.[0];
      if (st?.err) {
        throw new Error(formatSolanaTxError(st.err));
      }
      if (
        st?.confirmationStatus === 'confirmed' ||
        st?.confirmationStatus === 'finalized'
      ) {
        return;
      }
    } catch (err) {
      if (
        err instanceof Error &&
        (err.message.startsWith('Transacción fallida') ||
          err.message.startsWith('Error de renta'))
      ) {
        throw err;
      }
    }

    await new Promise((resolve) => setTimeout(resolve, POLL_MS));
  }

  // Final check at timeout in case it landed in the last block
  const finalRes = await connection.getSignatureStatuses([signature], {
    searchTransactionHistory: true,
  });
  const finalSt = finalRes?.value?.[0];
  if (finalSt?.err) {
    throw new Error(formatSolanaTxError(finalSt.err));
  }
  if (
    finalSt?.confirmationStatus === 'confirmed' ||
    finalSt?.confirmationStatus === 'finalized'
  ) {
    return;
  }

  throw new Error(
    `Tiempo agotado (45s) confirmando TX ${signature.slice(0, 10)}... Revisa Solscan o reintenta.`
  );
}

export async function settlePvpWager(params: {
  connection: Connection;
  fromPubkey: PublicKey;
  winnerAddress: string;
  amount: number;
  wagerTokenMint?: string;
  decimals?: number;
  platformFeeBps?: number;
  onStatus?: (status: string) => void;
  signTransaction?: (tx: Transaction) => Promise<Transaction>;
  sendTransaction: (
    tx: Transaction,
    connection: Connection,
    options?: { skipPreflight?: boolean }
  ) => Promise<string>;
}): Promise<{ signature: string; winnerAmount: number; feeAmount: number }> {
  if (!isValidSolanaPublicKey(params.winnerAddress)) {
    throw new Error('La dirección del ganador no es una PublicKey válida de Solana.');
  }

  const feeBps = params.platformFeeBps ?? PLATFORM_FEE_BPS;
  const isSol =
    !params.wagerTokenMint ||
    params.wagerTokenMint === 'SOL' ||
    params.wagerTokenMint === NATIVE_SOL_MINT;

  const winnerPubkey = new PublicKey(params.winnerAddress);
  const treasuryPubkey = new PublicKey(TREASURY_WALLET);

  let totalLamports = 0;
  let feeLamports = 0;
  let winnerLamports = 0;
  let skipTreasuryFeeForRent = false;

  if (isSol) {
    totalLamports = Math.max(1, Math.floor(params.amount * LAMPORTS_PER_SOL));
    feeLamports = Math.max(1, Math.floor((totalLamports * feeBps) / 10_000));
    winnerLamports = Math.max(1, totalLamports - feeLamports);

    const [rentExemptMin, winnerBalance, treasuryBalance] = await Promise.all([
      params.connection.getMinimumBalanceForRentExemption(0),
      params.connection.getBalance(winnerPubkey),
      params.connection.getBalance(treasuryPubkey),
    ]);

    if (winnerBalance + winnerLamports < rentExemptMin) {
      throw new Error(
        'La wallet ganadora está vacía (0 SOL) y necesita recibir al menos 0.001 SOL para cumplir el mínimo rent-exempt de Solana.'
      );
    }

    if (treasuryBalance + feeLamports < rentExemptMin) {
      // Micro-wager on an unfunded Treasury: send 100% to winner to avoid InsufficientFundsForRent
      skipTreasuryFeeForRent = true;
      winnerLamports = totalLamports;
      feeLamports = 0;
    }
  }

  // Resolve decimals before fetching blockhash so blockhash is as fresh as possible
  const decimals = isSol
    ? 9
    : params.decimals ??
      (await fetchSplTokenDecimals(params.connection, params.wagerTokenMint!));

  const { blockhash } = await params.connection.getLatestBlockhash('confirmed');

  const tx = new Transaction({
    feePayer: params.fromPubkey,
    recentBlockhash: blockhash,
  });

  // Priority fee instructions for fast Mainnet block inclusion
  tx.add(
    ComputeBudgetProgram.setComputeUnitLimit({ units: 120_000 }),
    ComputeBudgetProgram.setComputeUnitPrice({ microLamports: 50_000 })
  );

  let winnerAmount = 0;
  let feeAmount = 0;

  if (isSol) {
    tx.add(
      SystemProgram.transfer({
        fromPubkey: params.fromPubkey,
        toPubkey: winnerPubkey,
        lamports: winnerLamports,
      })
    );

    if (!skipTreasuryFeeForRent && feeLamports > 0) {
      tx.add(
        SystemProgram.transfer({
          fromPubkey: params.fromPubkey,
          toPubkey: treasuryPubkey,
          lamports: feeLamports,
        })
      );
    }

    winnerAmount = winnerLamports / LAMPORTS_PER_SOL;
    feeAmount = feeLamports / LAMPORTS_PER_SOL;
  } else {
    const mintAddress = params.wagerTokenMint!;
    const mintPubkey = new PublicKey(mintAddress);

    const scale = 10 ** decimals;
    const totalBaseUnits = BigInt(Math.max(1, Math.floor(params.amount * scale)));
    const feeUnits = (totalBaseUnits * BigInt(feeBps)) / 10_000n;
    const winnerUnits = totalBaseUnits - feeUnits;

    const senderAta = getAssociatedTokenAddressSync(mintPubkey, params.fromPubkey, true);
    const winnerAta = getAssociatedTokenAddressSync(mintPubkey, winnerPubkey, true);
    const treasuryAta = getAssociatedTokenAddressSync(mintPubkey, treasuryPubkey, true);

    tx.add(
      createAssociatedTokenAccountIdempotentInstruction(
        params.fromPubkey,
        winnerAta,
        winnerPubkey,
        mintPubkey
      ),
      createAssociatedTokenAccountIdempotentInstruction(
        params.fromPubkey,
        treasuryAta,
        treasuryPubkey,
        mintPubkey
      ),
      createTransferCheckedInstruction(
        senderAta,
        mintPubkey,
        winnerAta,
        params.fromPubkey,
        winnerUnits,
        decimals
      )
    );

    if (feeUnits > 0n) {
      tx.add(
        createTransferCheckedInstruction(
          senderAta,
          mintPubkey,
          treasuryAta,
          params.fromPubkey,
          feeUnits,
          decimals
        )
      );
    }

    winnerAmount = Number(winnerUnits) / scale;
    feeAmount = Number(feeUnits) / scale;
  }

  params.onStatus?.('Esperando firma en tu wallet...');

  if (params.signTransaction) {
    const signed = await params.signTransaction(tx);
    const rawTx = signed.serialize();
    const signature = await params.connection.sendRawTransaction(rawTx, {
      skipPreflight: true,
      maxRetries: 0,
    });
    params.onStatus?.('Confirmando en Solana (rebroadcast activo)...');
    await waitForSignatureConfirmation(params.connection, signature, rawTx);
    return { signature, winnerAmount, feeAmount };
  }

  const signature = await params.sendTransaction(tx, params.connection, {
    skipPreflight: true,
  });
  params.onStatus?.('Confirmando en Solana...');
  await waitForSignatureConfirmation(params.connection, signature);
  return { signature, winnerAmount, feeAmount };
}

export interface EscrowConfig {
  enabled: boolean;
  escrowPubkey: string | null;
}

export async function fetchEscrowConfig(): Promise<EscrowConfig> {
  try {
    const res = await fetch('/api/pvp-escrow', { cache: 'no-store' });
    if (!res.ok) return { enabled: false, escrowPubkey: null };
    const json = (await res.json()) as Partial<EscrowConfig>;
    return {
      enabled: Boolean(json.enabled && json.escrowPubkey),
      escrowPubkey: json.escrowPubkey ?? null,
    };
  } catch {
    return { enabled: false, escrowPubkey: null };
  }
}

export async function depositToPvpEscrow(params: {
  connection: Connection;
  fromPubkey: PublicKey;
  escrowPubkey: string;
  amount: number;
  wagerTokenMint?: string;
  decimals?: number;
  onStatus?: (status: string) => void;
  signTransaction?: (tx: Transaction) => Promise<Transaction>;
  sendTransaction: (
    tx: Transaction,
    connection: Connection,
    options?: { skipPreflight?: boolean }
  ) => Promise<string>;
}): Promise<string> {
  if (!isValidSolanaPublicKey(params.escrowPubkey)) {
    throw new Error('Dirección de Escrow inválida.');
  }

  const isSol =
    !params.wagerTokenMint ||
    params.wagerTokenMint === 'SOL' ||
    params.wagerTokenMint === NATIVE_SOL_MINT;

  const escrowPk = new PublicKey(params.escrowPubkey);
  const decimals = isSol
    ? 9
    : params.decimals ??
      (await fetchSplTokenDecimals(params.connection, params.wagerTokenMint!));

  if (isSol) {
    const lamports = Math.max(1, Math.floor(params.amount * LAMPORTS_PER_SOL));
    const [rentExemptMin, escrowBalance] = await Promise.all([
      params.connection.getMinimumBalanceForRentExemption(0),
      params.connection.getBalance(escrowPk),
    ]);
    if (escrowBalance + lamports < rentExemptMin) {
      throw new Error(
        'La cuenta Escrow necesita al menos 0.001 SOL de depósito inicial para cumplir rent-exempt.'
      );
    }
  }

  const { blockhash } = await params.connection.getLatestBlockhash('confirmed');
  const tx = new Transaction({
    feePayer: params.fromPubkey,
    recentBlockhash: blockhash,
  });

  tx.add(
    ComputeBudgetProgram.setComputeUnitLimit({ units: 120_000 }),
    ComputeBudgetProgram.setComputeUnitPrice({ microLamports: 150_000 })
  );

  if (isSol) {
    const lamports = Math.max(1, Math.floor(params.amount * LAMPORTS_PER_SOL));
    tx.add(
      SystemProgram.transfer({
        fromPubkey: params.fromPubkey,
        toPubkey: escrowPk,
        lamports,
      })
    );
  } else {
    const mintPubkey = new PublicKey(params.wagerTokenMint!);
    const scale = Math.pow(10, decimals);
    const units = BigInt(Math.max(1, Math.floor(params.amount * scale)));
    const senderAta = getAssociatedTokenAddressSync(mintPubkey, params.fromPubkey);
    const escrowAta = getAssociatedTokenAddressSync(mintPubkey, escrowPk);

    tx.add(
      createAssociatedTokenAccountIdempotentInstruction(
        params.fromPubkey,
        escrowAta,
        escrowPk,
        mintPubkey
      ),
      createTransferCheckedInstruction(
        senderAta,
        mintPubkey,
        escrowAta,
        params.fromPubkey,
        units,
        decimals
      )
    );
  }

  params.onStatus?.('Esperando firma de depósito Escrow en tu wallet...');

  if (params.signTransaction) {
    const signed = await params.signTransaction(tx);
    const rawTx = signed.serialize();
    const signature = await params.connection.sendRawTransaction(rawTx, {
      skipPreflight: true,
      maxRetries: 0,
    });
    params.onStatus?.('Confirmando depósito Escrow en Solana...');
    await waitForSignatureConfirmation(params.connection, signature, rawTx);
    return signature;
  }

  const signature = await params.sendTransaction(tx, params.connection, {
    skipPreflight: true,
  });
  params.onStatus?.('Confirmando depósito Escrow en Solana...');
  await waitForSignatureConfirmation(params.connection, signature);
  return signature;
}

export async function requestEscrowPayout(params: {
  roomId: string;
  network: 'devnet' | 'mainnet-beta';
  tokenMint?: string;
  amount: number;
  winnerWallet: string;
  hostDepositSig: string;
  guestDepositSig: string;
}): Promise<{ signature: string; winnerAmount: number; feeAmount: number }> {
  const res = await fetch('/api/pvp-escrow', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      action: 'payout',
      ...params,
    }),
  });
  const json = await res.json();
  if (!res.ok) {
    throw new Error(json?.error || `Error ${res.status} liquidando premio Escrow.`);
  }
  return {
    signature: json.signature,
    winnerAmount: Number(json.winnerAmount ?? 0),
    feeAmount: Number(json.feeAmount ?? 0),
  };
}

export async function requestEscrowRefund(params: {
  roomId: string;
  network: 'devnet' | 'mainnet-beta';
  tokenMint?: string;
  amount: number;
  hostWallet: string;
  hostDepositSig: string;
}): Promise<{ signature: string }> {
  const res = await fetch('/api/pvp-escrow', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      action: 'refund',
      ...params,
    }),
  });
  const json = await res.json();
  if (!res.ok) {
    throw new Error(json?.error || `Error ${res.status} reembolsando Escrow.`);
  }
  return { signature: json.signature };
}

