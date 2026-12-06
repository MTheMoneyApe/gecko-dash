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
  peer: Peer;
  send: (packet: PvpPacket) => void;
  subscribe: (listener: (packet: PvpPacket) => void) => () => void;
  markMatchStarted?: () => void;
  close: () => void;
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
  const peerId = getPvpPeerId(params.roomCode);
  const peer = new Peer(peerId);
  const connections = new Map<string, DataConnection>();
  const listeners = new Set<(packet: PvpPacket) => void>();

  let matchStarted = false;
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
      params.onError(err?.message ?? 'P2P connection error');
    });
  });

  peer.on('error', (err) => {
    params.onError(err?.message ?? 'PeerJS room error');
  });

  return {
    peer,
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
  onError: (err: string) => void;
}): PvpPeerSession {
  const peer = new Peer();
  let activeConn: DataConnection | null = null;
  const listeners = new Set<(packet: PvpPacket) => void>();

  peer.on('open', () => {
    const hostId = getPvpPeerId(params.roomCode);
    const conn = peer.connect(hostId, { reliable: true });
    activeConn = conn;

    conn.on('open', () => {
      params.onConnected();
    });
    conn.on('data', (raw) => {
      if (raw && typeof raw === 'object') {
        const packet = raw as PvpPacket;
        params.onPacket(packet);
        listeners.forEach((cb) => cb(packet));
      }
    });
    conn.on('error', (err) => {
      params.onError(err?.message ?? 'Could not connect to room');
    });
  });

  peer.on('error', (err) => {
    params.onError(err?.message ?? 'PeerJS connection error');
  });

  return {
    peer,
    send: (packet: PvpPacket) => {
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
      try {
        activeConn?.close();
        peer.destroy();
      } catch {
        // Ignore cleanup errors
      }
    },
  };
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
