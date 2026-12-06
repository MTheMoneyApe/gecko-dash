import type { PvpPacket, PvpRoomParticipant, PvpRules } from '../src/types/game';

interface RelayEvent {
  seq: number;
  senderId: string;
  packet: PvpPacket;
  ts: number;
}

interface RoomRelayState {
  roomCode: string;
  updatedAt: number;
  rules: PvpRules | null;
  racers: PvpRoomParticipant[];
  spectators: string[];
  matchStarted: boolean;
  seq: number;
  events: RelayEvent[];
}

const ROOM_TTL_MS = 15 * 60 * 1000;
const MAX_EVENTS = 150;
const MAX_RACERS = 5;

const rooms = new Map<string, RoomRelayState>();

function cleanupExpiredRooms() {
  const now = Date.now();
  for (const [code, room] of rooms.entries()) {
    if (now - room.updatedAt > ROOM_TTL_MS) {
      rooms.delete(code);
    }
  }
}

function appendEvent(room: RoomRelayState, senderId: string, packet: PvpPacket) {
  room.seq += 1;
  room.events.push({
    seq: room.seq,
    senderId,
    packet,
    ts: Date.now(),
  });
  if (room.events.length > MAX_EVENTS) {
    room.events = room.events.slice(-MAX_EVENTS);
  }
}

export default async function handler(req: any, res: any) {
  cleanupExpiredRooms();
  res.setHeader('Cache-Control', 'no-store');

  if (req.method === 'GET') {
    const rawRoom = Array.isArray(req?.query?.room) ? req.query.room[0] : req?.query?.room;
    const rawSince = Array.isArray(req?.query?.since) ? req.query.since[0] : req?.query?.since;
    const rawClient = Array.isArray(req?.query?.clientId)
      ? req.query.clientId[0]
      : req?.query?.clientId;

    const roomCode = typeof rawRoom === 'string' ? rawRoom.trim().toUpperCase() : '';
    const since = Number(rawSince) || 0;
    const clientId = typeof rawClient === 'string' ? rawClient : '';

    if (!roomCode) {
      res.status(400).json({ ok: false, error: 'Missing room code' });
      return;
    }

    const room = rooms.get(roomCode);
    if (!room) {
      res.status(404).json({ ok: false, error: 'Sala no encontrada o expirada' });
      return;
    }

    const newEvents = room.events.filter(
      (ev) => ev.seq > since && ev.senderId !== clientId
    );

    res.status(200).json({
      ok: true,
      roomCode: room.roomCode,
      seq: room.seq,
      rules: room.rules,
      racers: room.racers,
      spectatorCount: room.spectators.length,
      matchStarted: room.matchStarted,
      events: newEvents,
    });
    return;
  }

  if (req.method === 'POST') {
    let body = req.body;
    if (typeof body === 'string') {
      try {
        body = JSON.parse(body);
      } catch {
        res.status(400).json({ ok: false, error: 'Invalid JSON body' });
        return;
      }
    }

    const roomCode =
      typeof body?.roomCode === 'string' ? body.roomCode.trim().toUpperCase() : '';
    const senderId = typeof body?.senderId === 'string' ? body.senderId : 'anon';
    const packet = body?.packet as PvpPacket | undefined;

    if (!roomCode || !packet) {
      res.status(400).json({ ok: false, error: 'Missing roomCode or packet' });
      return;
    }

    let room = rooms.get(roomCode);
    if (!room) {
      room = {
        roomCode,
        updatedAt: Date.now(),
        rules: null,
        racers: [],
        spectators: [],
        matchStarted: false,
        seq: 0,
        events: [],
      };
      rooms.set(roomCode, room);
    }

    room.updatedAt = Date.now();
    let assignedRole: 'racer' | 'spectator' | undefined;

    if (packet.type === 'RULES_SYNC') {
      room.rules = packet.rules;
      if (packet.rules.participants && packet.rules.participants.length > 0) {
        room.racers = packet.rules.participants;
      } else if (room.racers.length === 0) {
        room.racers = [
          {
            peerId: 'host',
            wallet: packet.rules.hostWallet,
            geckoId: 'flow_caribeno',
            role: 'HOST',
            signed: Boolean(packet.rules.hostSignature),
          },
        ];
      }
      appendEvent(room, senderId, packet);
    } else if (packet.type === 'ROOM_ROSTER') {
      room.racers = packet.racers;
      room.matchStarted = Boolean(packet.matchStarted);
      if (packet.rules) room.rules = packet.rules;
      appendEvent(room, senderId, packet);
    } else if (packet.type === 'GUEST_JOIN') {
      if (!room.matchStarted && room.racers.length < MAX_RACERS) {
        assignedRole = 'racer';
        const existingIdx = room.racers.findIndex(
          (r) => r.peerId === senderId || r.wallet === packet.wallet
        );
        const participant: PvpRoomParticipant = {
          peerId: senderId,
          wallet: packet.wallet,
          geckoId: packet.geckoId,
          role: 'RACER',
          signed: Boolean(packet.guestSignature),
        };
        if (existingIdx >= 0) {
          room.racers[existingIdx] = participant;
        } else {
          room.racers.push(participant);
        }
        appendEvent(room, senderId, { ...packet, peerId: senderId });
        appendEvent(room, 'system', {
          type: 'ROOM_ROSTER',
          racers: [...room.racers],
          spectatorCount: room.spectators.length,
          matchStarted: room.matchStarted,
        });
      } else {
        assignedRole = 'spectator';
        if (!room.spectators.includes(senderId)) {
          room.spectators.push(senderId);
        }
        appendEvent(room, 'system', {
          type: 'ROOM_ROSTER',
          racers: [...room.racers],
          spectatorCount: room.spectators.length,
          matchStarted: room.matchStarted,
        });
      }
    } else if (packet.type === 'COUNTDOWN_START') {
      room.matchStarted = true;
      if (packet.participants) {
        room.racers = packet.participants;
      }
      appendEvent(room, senderId, packet);
    } else {
      appendEvent(room, senderId, packet);
    }

    res.status(200).json({
      ok: true,
      seq: room.seq,
      rules: room.rules,
      racers: room.racers,
      spectatorCount: room.spectators.length,
      assignedRole,
      matchStarted: room.matchStarted,
    });
    return;
  }

  res.status(405).json({ ok: false, error: 'Method not allowed' });
}
