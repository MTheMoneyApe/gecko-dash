import Peer, { type DataConnection } from 'peerjs';
import {
  Connection,
  LAMPORTS_PER_SOL,
  PublicKey,
  SystemProgram,
  Transaction,
} from '@solana/web3.js';
import type { GeckoId, PvpPacket, PvpRoomParticipant, PvpRules } from '../types/game';

const NATIVE_SOL_MINT = 'So11111111111111111111111111111111111111112';
export const MAX_PVP_RACERS = 5;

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

export async function requestDevnetAirdrop(
  connection: Connection,
  publicKey: PublicKey
): Promise<string> {
  const sig = await connection.requestAirdrop(publicKey, 1 * LAMPORTS_PER_SOL);
  return sig;
}

export async function checkSolanaTokenBalance(
  connection: Connection,
  publicKey: PublicKey,
  mintAddress?: string
): Promise<number> {
  if (!mintAddress || mintAddress === NATIVE_SOL_MINT) {
    const lamports = await connection.getBalance(publicKey);
    return lamports / LAMPORTS_PER_SOL;
  }

  const mintPubkey = new PublicKey(mintAddress);
  const accounts = await connection.getParsedTokenAccountsByOwner(publicKey, {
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

export function buildPvpAgreementMessage(
  rules: PvpRules,
  role: 'HOST' | 'GUEST'
): string {
  const wagerText =
    rules.wagerMode === 'wager' && rules.wagerToken
      ? `${rules.wagerAmount} ${rules.wagerToken.symbol} (${rules.wagerToken.mintAddress || 'SOL'})`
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
  transport: 'webrtc' | 'http-relay';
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

  const broadcastAll = (packet: PvpPacket, excludePeerId?: string) => {
    connections.forEach((conn, id) => {
      if (id !== excludePeerId && conn.open) {
        conn.send(packet);
      }
    });
    void postRelayPacket(roomCode, 'host', packet);
  };

  const broadcastRoster = () => {
    params.onRosterChange([...racers], spectators.size);
    broadcastAll({
      type: 'ROOM_ROSTER',
      racers: [...racers],
      spectatorCount: spectators.size,
      matchStarted,
    });
  };

  // Publish initial rules to HTTP relay so mobile/WebView fallback always finds the room
  void postRelayPacket(roomCode, 'host', {
    type: 'RULES_SYNC',
    rules: params.getRules(),
  });

  // Poll HTTP relay for mobile guests that fell back from WebRTC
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
            const pId = pkt.peerId || ev.senderId || pkt.wallet;
            if (!matchStarted && racers.length < MAX_PVP_RACERS) {
              const existingIdx = racers.findIndex((r) => r.peerId === pId);
              const participant: PvpRoomParticipant = {
                peerId: pId,
                wallet: pkt.wallet,
                geckoId: pkt.geckoId,
                role: 'RACER',
                signed: Boolean(pkt.guestSignature),
              };
              if (existingIdx >= 0) racers[existingIdx] = participant;
              else racers = [...racers, participant];
              broadcastRoster();
              emitLocal({ ...pkt, peerId: pId });
            }
          } else if (
            pkt.type === 'STATE' ||
            pkt.type === 'ATTACK' ||
            pkt.type === 'FINISH' ||
            pkt.type === 'CHAT_MSG'
          ) {
            connections.forEach((c) => {
              if (c.open) c.send(pkt);
            });
            emitLocal(pkt);
          }
        }
      }
    } catch {
      // Ignore transient relay poll errors
    }
  }, 650);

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
        if (!matchStarted && racers.length < MAX_PVP_RACERS) {
          const existingIdx = racers.findIndex((r) => r.peerId === conn.peer);
          const participant: PvpRoomParticipant = {
            peerId: conn.peer,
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
          broadcastRoster();
          emitLocal({ ...packet, peerId: conn.peer });
        } else {
          spectators.add(conn.peer);
          conn.send({
            type: 'ROOM_ROSTER',
            racers: [...racers],
            spectatorCount: spectators.size,
            assignedRole: 'spectator',
            matchStarted,
            rules: { ...params.getRules(), participants: [...racers] },
          });
          broadcastRoster();
        }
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

  peer.on('error', (err) => {
    params.onError(err?.message ?? 'Error en sala PeerJS');
  });

  return {
    peer,
    transport: 'webrtc',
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
  const clientId = `guest-${Math.random().toString(36).slice(2, 8)}`;
  const peer = new Peer(PEER_CONFIG);
  let activeConn: DataConnection | null = null;
  const listeners = new Set<(packet: PvpPacket) => void>();

  let closed = false;
  let isOpen = false;
  let gotRules = false;
  let usingRelay = false;
  let relaySeq = 0;
  let relayPollId: number | null = null;
  let rulesRetryTimer: number | null = null;

  const emitPacket = (packet: PvpPacket) => {
    if (packet.type === 'RULES_SYNC') {
      gotRules = true;
      if (rulesRetryTimer) {
        window.clearTimeout(rulesRetryTimer);
        rulesRetryTimer = null;
      }
    }
    params.onPacket(packet);
    listeners.forEach((cb) => cb(packet));
  };

  const session: PvpPeerSession = {
    peer,
    transport: 'webrtc',
    send: (packet: PvpPacket) => {
      if (usingRelay) {
        void postRelayPacket(roomCode, clientId, packet);
        return;
      }
      if (activeConn && activeConn.open) {
        activeConn.send(packet);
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
      try {
        activeConn?.close();
        peer.destroy();
      } catch {
        // Ignore cleanup errors
      }
    },
  };

  const tryHttpRelayFallback = async (reason: string) => {
    if (closed || isOpen || usingRelay) return;
    try {
      const res = await fetch(
        `/api/pvp?room=${encodeURIComponent(roomCode)}&since=0&clientId=${clientId}`
      );
      if (!res.ok) {
        params.onError(reason);
        return;
      }
      const data = await res.json();
      if (!data?.ok || !data?.rules) {
        params.onError(reason);
        return;
      }

      // Switch seamlessly to HTTP Relay
      usingRelay = true;
      session.transport = 'http-relay';
      try {
        activeConn?.close();
        peer.destroy();
      } catch {
        // ignore
      }

      params.onProgress?.(3, '3/3 Canal Relay HTTP activo (móvil/WebView)...');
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
            `/api/pvp?room=${encodeURIComponent(roomCode)}&since=${relaySeq}&clientId=${clientId}`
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
      }, 450);
    } catch {
      params.onError(reason);
    }
  };

  params.onProgress?.(1, '1/3 Conectando señal P2P...');

  const connectTimeoutId = window.setTimeout(() => {
    if (!isOpen && !closed && !usingRelay) {
      void tryHttpRelayFallback(
        'No se pudo conectar con el Host. Verifica que la sala siga abierta o usa el Modo Espectador / Reintentar'
      );
    }
  }, 10_000);

  peer.on('open', () => {
    if (closed || usingRelay) return;
    params.onProgress?.(2, '2/3 Abriendo canal con Host...');
    const hostId = getPvpPeerId(roomCode);
    const conn = peer.connect(hostId, { reliable: true });
    activeConn = conn;

    conn.on('iceStateChanged', (state: RTCIceConnectionState) => {
      if (closed || isOpen || usingRelay) return;
      if (state === 'checking') {
        params.onProgress?.(2, '2/3 Negociando ruta P2P (STUN/TURN)...');
      } else if (state === 'failed') {
        void tryHttpRelayFallback(
          'Firewall móvil bloqueó WebRTC directo. Intentando Relay HTTP...'
        );
      }
    });

    conn.on('open', () => {
      if (closed || usingRelay) return;
      isOpen = true;
      window.clearTimeout(connectTimeoutId);
      params.onProgress?.(3, '3/3 Sincronizando reglas...');
      params.onConnected();

      // Retry ping after 1.5s if RULES_SYNC has not arrived yet
      rulesRetryTimer = window.setTimeout(() => {
        if (!gotRules && !closed && conn.open) {
          conn.send({
            type: 'GUEST_JOIN',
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

    conn.on('error', (err) => {
      if (!isOpen && !usingRelay) {
        void tryHttpRelayFallback(
          err?.message ?? 'No se pudo conectar a la sala'
        );
      }
    });
  });

  peer.on('error', (err: { type?: string; message?: string }) => {
    if (closed || usingRelay) return;
    window.clearTimeout(connectTimeoutId);
    const msg =
      err?.type === 'peer-unavailable'
        ? 'Sala no encontrada (código inexistente o el Host cerró la ventana).'
        : err?.message ?? 'Error de conexión PeerJS';
    void tryHttpRelayFallback(msg);
  });

  return session;
}

export async function settleSolWager(params: {
  connection: Connection;
  fromPubkey: PublicKey;
  toAddress: string;
  amountSol: number;
  sendTransaction: (tx: Transaction, connection: Connection) => Promise<string>;
}): Promise<string> {
  const toPubkey = new PublicKey(params.toAddress);
  const lamports = Math.max(1, Math.round(params.amountSol * LAMPORTS_PER_SOL));
  const tx = new Transaction().add(
    SystemProgram.transfer({
      fromPubkey: params.fromPubkey,
      toPubkey,
      lamports,
    })
  );
  const sig = await params.sendTransaction(tx, params.connection);
  return sig;
}
