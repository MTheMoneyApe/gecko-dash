import type { PvpPacket } from '../types/game';

const MQTT_BROKERS = [
  'wss://broker.emqx.io:8084/mqtt',
  'wss://broker.hivemq.com:8884/mqtt',
];

const encoder = new TextEncoder();
const decoder = new TextDecoder();

function encodeRemainingLength(len: number): number[] {
  const bytes: number[] = [];
  let x = len;
  do {
    let digit = x % 128;
    x = Math.floor(x / 128);
    if (x > 0) digit |= 0x80;
    bytes.push(digit);
  } while (x > 0);
  return bytes;
}

function encodeUtf8String(str: string): Uint8Array {
  const strBytes = encoder.encode(str);
  const out = new Uint8Array(2 + strBytes.length);
  out[0] = (strBytes.length >> 8) & 0xff;
  out[1] = strBytes.length & 0xff;
  out.set(strBytes, 2);
  return out;
}

function buildMqttPacket(firstByte: number, chunks: Uint8Array[]): Uint8Array<ArrayBuffer> {
  let payloadLen = 0;
  for (const c of chunks) payloadLen += c.length;
  const remLen = encodeRemainingLength(payloadLen);
  const out = new Uint8Array(new ArrayBuffer(1 + remLen.length + payloadLen));
  out[0] = firstByte;
  out.set(remLen, 1);
  let offset = 1 + remLen.length;
  for (const c of chunks) {
    out.set(c, offset);
    offset += c.length;
  }
  return out;
}

function buildConnectPacket(clientId: string): Uint8Array<ArrayBuffer> {
  const protoName = encodeUtf8String('MQTT');
  const flagsAndKeepAlive = new Uint8Array([
    0x04, // Protocol Level 4 (MQTT 3.1.1)
    0x02, // Clean Session
    0x00,
    0x3c, // Keep Alive = 60s
  ]);
  const clientIdBytes = encodeUtf8String(clientId);
  return buildMqttPacket(0x10, [protoName, flagsAndKeepAlive, clientIdBytes]);
}

function buildSubscribePacket(topic: string, packetId = 1): Uint8Array<ArrayBuffer> {
  const varHeader = new Uint8Array([(packetId >> 8) & 0xff, packetId & 0xff]);
  const topicBytes = encodeUtf8String(topic);
  const qos = new Uint8Array([0x00]);
  return buildMqttPacket(0x82, [varHeader, topicBytes, qos]);
}

function buildPublishPacket(topic: string, payloadText: string): Uint8Array<ArrayBuffer> {
  const topicBytes = encodeUtf8String(topic);
  const payloadBytes = encoder.encode(payloadText);
  return buildMqttPacket(0x30, [topicBytes, payloadBytes]);
}

function buildPingReqPacket(): Uint8Array<ArrayBuffer> {
  return new Uint8Array(new ArrayBuffer(2)).map((_, i) => (i === 0 ? 0xc0 : 0x00));
}

export interface WssEnvelope {
  msgId: string;
  senderId: string;
  packet: PvpPacket;
}

export class WssRoomChannel {
  private readonly topic: string;
  private readonly senderId: string;
  private readonly onPacket: (packet: PvpPacket, senderId: string) => void;
  private readonly onConnected?: () => void;

  private sockets: WebSocket[] = [];
  private pingTimer: number | null = null;
  private seenMsgIds = new Set<string>();
  private closed = false;
  private connectedOnce = false;
  private pendingPayloads: string[] = [];

  constructor(params: {
    roomCode: string;
    senderId: string;
    onPacket: (packet: PvpPacket, senderId: string) => void;
    onConnected?: () => void;
  }) {
    this.topic = `geckodash/pvp/v1/${params.roomCode.trim().toUpperCase()}`;
    this.senderId = params.senderId;
    this.onPacket = params.onPacket;
    this.onConnected = params.onConnected;

    this.connectAllBrokers();
    this.pingTimer = window.setInterval(() => {
      if (this.closed) return;
      const ping = buildPingReqPacket();
      for (const ws of this.sockets) {
        if (ws.readyState === WebSocket.OPEN) {
          try {
            ws.send(ping);
          } catch {
            // ignore
          }
        }
      }
    }, 20_000);
  }

  public markSeen(msgId: string) {
    this.seenMsgIds.add(msgId);
    if (this.seenMsgIds.size > 500) {
      const first = this.seenMsgIds.values().next().value;
      if (first) this.seenMsgIds.delete(first);
    }
  }

  public publish(packet: PvpPacket): string {
    const msgId = `${this.senderId}-${Date.now()}-${Math.random()
      .toString(36)
      .slice(2, 7)}`;
    this.markSeen(msgId);

    const envelope: WssEnvelope = {
      msgId,
      senderId: this.senderId,
      packet,
    };
    const json = JSON.stringify(envelope);

    let sentToAny = false;
    const frame = buildPublishPacket(this.topic, json);
    for (const ws of this.sockets) {
      if (ws.readyState === WebSocket.OPEN) {
        try {
          ws.send(frame);
          sentToAny = true;
        } catch {
          // ignore
        }
      }
    }

    if (!sentToAny && !this.closed) {
      this.pendingPayloads.push(json);
      if (this.pendingPayloads.length > 20) {
        this.pendingPayloads.shift();
      }
    }

    return msgId;
  }

  public close() {
    this.closed = true;
    if (this.pingTimer) {
      window.clearInterval(this.pingTimer);
      this.pingTimer = null;
    }
    for (const ws of this.sockets) {
      try {
        ws.close();
      } catch {
        // ignore
      }
    }
    this.sockets = [];
    this.pendingPayloads = [];
  }

  private connectAllBrokers() {
    MQTT_BROKERS.forEach((url, idx) => {
      if (this.closed) return;
      try {
        const ws = new WebSocket(url, 'mqtt');
        ws.binaryType = 'arraybuffer';
        this.sockets.push(ws);

        const clientId = `gd_${this.senderId.slice(0, 8)}_${idx}_${Math.random()
          .toString(36)
          .slice(2, 6)}`;

        ws.onopen = () => {
          if (this.closed) {
            ws.close();
            return;
          }
          try {
            ws.send(buildConnectPacket(clientId));
          } catch {
            // ignore
          }
        };

        ws.onmessage = (ev) => {
          if (this.closed || !(ev.data instanceof ArrayBuffer)) return;
          this.handleBinaryFrame(ws, new Uint8Array(ev.data));
        };

        ws.onerror = () => {
          // Other broker remains active
        };
      } catch {
        // Ignore broker init failure
      }
    });
  }

  private handleBinaryFrame(ws: WebSocket, buf: Uint8Array) {
    let offset = 0;
    while (offset < buf.length) {
      const byte0 = buf[offset];
      let multiplier = 1;
      let remLen = 0;
      let pos = offset + 1;

      while (pos < buf.length) {
        const encodedByte = buf[pos++];
        remLen += (encodedByte & 0x7f) * multiplier;
        multiplier *= 128;
        if ((encodedByte & 0x80) === 0) break;
      }

      const packetEnd = Math.min(buf.length, pos + remLen);
      const packetType = byte0 & 0xf0;

      if (packetType === 0x20) {
        // CONNACK -> subscribe to room topic
        try {
          ws.send(buildSubscribePacket(this.topic, 1));
          if (!this.connectedOnce) {
            this.connectedOnce = true;
            this.onConnected?.();
          }
          // Flush any queued messages
          if (this.pendingPayloads.length > 0) {
            const queue = [...this.pendingPayloads];
            this.pendingPayloads = [];
            for (const json of queue) {
              ws.send(buildPublishPacket(this.topic, json));
            }
          }
        } catch {
          // ignore
        }
      } else if (packetType === 0x30) {
        // PUBLISH
        if (pos + 2 <= packetEnd) {
          const topicLen = (buf[pos] << 8) | buf[pos + 1];
          let payloadStart = pos + 2 + topicLen;
          const qos = (byte0 >> 1) & 0x03;
          if (qos > 0) payloadStart += 2;

          if (payloadStart <= packetEnd) {
            const text = decoder.decode(buf.subarray(payloadStart, packetEnd));
            this.handleIncomingJson(text);
          }
        }
      }

      offset = packetEnd;
    }
  }

  private handleIncomingJson(text: string) {
    try {
      const env = JSON.parse(text) as WssEnvelope;
      if (!env || !env.msgId || !env.packet) return;
      if (env.senderId === this.senderId) return;
      if (this.seenMsgIds.has(env.msgId)) return;
      this.markSeen(env.msgId);
      this.onPacket(env.packet, env.senderId);
    } catch {
      // Ignore malformed JSON
    }
  }
}
