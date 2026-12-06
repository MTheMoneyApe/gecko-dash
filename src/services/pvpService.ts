import Peer, { type DataConnection } from 'peerjs';
import {
  Connection,
  LAMPORTS_PER_SOL,
  PublicKey,
  SystemProgram,
  Transaction,
} from '@solana/web3.js';
import type { PvpPacket, PvpRules } from '../types/game';

const NATIVE_SOL_MINT = 'So11111111111111111111111111111111111111112';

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
    `Gecko Dash PvP 1v1 Agreement`,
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
  close: () => void;
}

export function createHostPeer(params: {
  roomCode: string;
  onPacket: (packet: PvpPacket) => void;
  onGuestConnected: () => void;
  onError: (err: string) => void;
}): PvpPeerSession {
  const peerId = getPvpPeerId(params.roomCode);
  const peer = new Peer(peerId);
  let activeConn: DataConnection | null = null;

  peer.on('connection', (conn) => {
    activeConn = conn;
    conn.on('open', () => {
      params.onGuestConnected();
    });
    conn.on('data', (raw) => {
      if (raw && typeof raw === 'object') {
        params.onPacket(raw as PvpPacket);
      }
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
    send: (packet: PvpPacket) => {
      if (activeConn && activeConn.open) {
        activeConn.send(packet);
      }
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

export function connectGuestPeer(params: {
  roomCode: string;
  onPacket: (packet: PvpPacket) => void;
  onConnected: () => void;
  onError: (err: string) => void;
}): PvpPeerSession {
  const peer = new Peer();
  let activeConn: DataConnection | null = null;

  peer.on('open', () => {
    const hostId = getPvpPeerId(params.roomCode);
    const conn = peer.connect(hostId, { reliable: true });
    activeConn = conn;

    conn.on('open', () => {
      params.onConnected();
    });
    conn.on('data', (raw) => {
      if (raw && typeof raw === 'object') {
        params.onPacket(raw as PvpPacket);
      }
    });
    conn.on('error', (err) => {
      params.onError(err?.message ?? 'No se pudo conectar a la sala');
    });
  });

  peer.on('error', (err) => {
    params.onError(err?.message ?? 'Error de conexión PeerJS');
  });

  return {
    peer,
    send: (packet: PvpPacket) => {
      if (activeConn && activeConn.open) {
        activeConn.send(packet);
      }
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
