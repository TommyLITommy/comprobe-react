// ==================== HCI 帧解码与字段填充 ====================

import type { HCIFrame } from '@/types';
import { HCI_TYPES } from './constants';
import {
  getCommandName,
  getEventName,
  getLeMetaSubeventName,
  getOgfName,
  getStatusName,
} from './hciCommands';
import { collectProtocolTags, decodeAclPayload } from './protocol/decodeStack';

export const BTSNOOP_DATALINK_H1 = 1001;
export const BTSNOOP_DATALINK_H4 = 1002;

export function readUInt32BE(data: Uint8Array, offset: number): number {
  return (
    (data[offset] << 24) |
    (data[offset + 1] << 16) |
    (data[offset + 2] << 8) |
    data[offset + 3]
  ) >>> 0;
}

export function readUInt64BE(data: Uint8Array, offset: number): number {
  const high = readUInt32BE(data, offset);
  const low = readUInt32BE(data, offset + 4);
  return low + high * 0x100000000;
}

/** Wireshark btsnoop: Symbian 纪元微秒 → Unix 纪元微秒的固定偏移 */
export const BTSNOOP_UNIX_OFFSET_US = 0x00dcddb30f2f8000n;

function readInt64BEAsBigInt(data: Uint8Array, offset: number): bigint {
  let v = 0n;
  for (let i = 0; i < 8; i++) {
    v = (v << 8n) | BigInt(data[offset + i]);
  }
  if (v & 0x8000000000000000n) {
    v -= 1n << 64n;
  }
  return v;
}

/**
 * 读取 BTSnoop 记录头中的 ts_usec（offset 16，8 字节 BE）。
 * 与 Wireshark 一致：先读 Symbian 微秒，再减去 KUnixTimeBase 得到 Unix 墙钟微秒。
 */
export function readBtsnoopTimestampUs(data: Uint8Array, offset: number): number {
  const raw = readInt64BEAsBigInt(data, offset);
  let unixUs = raw - BTSNOOP_UNIX_OFFSET_US;
  if (unixUs < 0n) return 0;
  const sec = unixUs / 1_000_000n;
  const usec = unixUs % 1_000_000n;
  return Number(sec) * 1_000_000 + Number(usec);
}

export function isValidHciPacketType(type: number): boolean {
  return type >= 1 && type <= 5;
}

/** 从 btsnoop flags 推断 H4 包类型（Android / 标准 flags） */
export function hciTypeFromBtsnoopFlags(flags: number): number | null {
  const cmdEvent = (flags >> 1) & 0x01;
  const direction = flags & 0x01;

  if (cmdEvent) {
    return direction ? 4 : 1; // received=event, sent=command
  }
  // ACL / SCO data — 默认 ACL；SCO 需结合长度，此处以 ACL 为主
  return 2;
}

/** 将裸 HCI 载荷规范为带 H4 类型前缀的完整包 */
export function normalizeHciPacket(
  payload: Uint8Array,
  datalink: number,
  flags: number,
  explicitType?: number,
): Uint8Array {
  if (payload.length === 0) return payload;

  if (isValidHciPacketType(payload[0])) {
    return payload;
  }

  let hciType = explicitType;
  if (hciType === undefined || !isValidHciPacketType(hciType)) {
    if (datalink === BTSNOOP_DATALINK_H1) {
      hciType = hciTypeFromBtsnoopFlags(flags) ?? 2;
    } else {
      hciType = hciTypeFromBtsnoopFlags(flags) ?? undefined;
    }
  }

  if (hciType !== undefined && isValidHciPacketType(hciType)) {
    const out = new Uint8Array(payload.length + 1);
    out[0] = hciType;
    out.set(payload, 1);
    return out;
  }

  return payload;
}

export interface EnrichOptions {
  flags?: number;
  directionLabel?: string;
}

export function getDirectionFromFlags(flags: number, typeCode: number): string {
  if (typeCode === 1) return 'Host -> Controller';
  if (typeCode === 4) return 'Controller -> Host';
  if (typeCode === 2 || typeCode === 3) {
    return (flags & 0x01) === 0 ? 'Host -> Controller' : 'Controller -> Host';
  }
  return HCI_TYPES[typeCode]?.direction ?? 'Unknown';
}

function parseCommandFields(data: Uint8Array): Partial<HCIFrame> {
  if (data.length < 4) return {};
  const opcode = data[1] | (data[2] << 8);
  const ogf = (opcode >> 10) & 0x3f;
  const ocf = opcode & 0x3ff;
  return {
    opcode: '0x' + opcode.toString(16).padStart(4, '0'),
    opcodeGroup: getOgfName(ogf),
    opcodeCommand: getCommandName(opcode),
    handle: '',
    event: '',
    status: `OCF: 0x${ocf.toString(16).padStart(3, '0')}`,
  };
}

function parseEventFields(data: Uint8Array): Partial<HCIFrame> {
  if (data.length < 3) return {};
  const eventCode = data[1];
  const paramLen = data[2];
  const eventName = getEventName(eventCode);
  let status = '';
  let opcode = '0x' + eventCode.toString(16).padStart(2, '0');
  let opcodeCommand = eventName;
  let handle = '';

  if (eventCode === 0x0e && data.length >= 7) {
    // Command Complete: status, num_pkts, opcode
    const st = data[3];
    const embeddedOpcode = data[5] | (data[6] << 8);
    status = getStatusName(st);
    opcode = '0x' + embeddedOpcode.toString(16).padStart(4, '0');
    const ogf = (embeddedOpcode >> 10) & 0x3f;
    opcodeCommand = getCommandName(embeddedOpcode);
    return {
      opcode,
      opcodeGroup: getOgfName(ogf),
      opcodeCommand,
      event: eventName,
      status,
      handle: '',
    };
  }

  if (eventCode === 0x0f && data.length >= 5) {
    // Command Status
    const st = data[3];
    const embeddedOpcode = data[4] | (data[5] << 8);
    status = getStatusName(st);
    opcode = '0x' + embeddedOpcode.toString(16).padStart(4, '0');
    const ogf = (embeddedOpcode >> 10) & 0x3f;
    opcodeCommand = getCommandName(embeddedOpcode);
    return {
      opcode,
      opcodeGroup: getOgfName(ogf),
      opcodeCommand,
      event: eventName,
      status,
      handle: '',
    };
  }

  if (eventCode === 0x03 && data.length >= 11) {
    // Connection Complete
    status = getStatusName(data[3]);
    handle = '0x' + ((data[5] | (data[6] << 8)) & 0x0fff).toString(16).padStart(4, '0');
  } else if (eventCode === 0x05 && data.length >= 6) {
    status = getStatusName(data[3]);
    handle = '0x' + ((data[4] | (data[5] << 8)) & 0x0fff).toString(16).padStart(4, '0');
  } else if (eventCode === 0x3e && data.length >= 4) {
    const sub = data[3];
    opcodeCommand = getLeMetaSubeventName(sub);
    status = `Subevent 0x${sub.toString(16).padStart(2, '0')}`;
    if (sub === 0x01 && data.length >= 13) {
      status = getStatusName(data[4]);
      handle = '0x' + ((data[5] | (data[6] << 8)) & 0x0fff).toString(16).padStart(4, '0');
    }
  } else if (data.length >= 4) {
    status = getStatusName(data[3]);
  }

  return {
    opcode,
    opcodeGroup: 'Event',
    opcodeCommand,
    event: eventName,
    status: status || `Params: ${paramLen} bytes`,
    handle,
  };
}

function parseAclFields(data: Uint8Array): Partial<HCIFrame> {
  if (data.length < 5) return {};
  const handleRaw = data[1] | (data[2] << 8);
  const connHandle = handleRaw & 0x0fff;
  const pbFlag = (handleRaw >> 12) & 0x03;
  const pbf =
    pbFlag === 0
      ? 'First'
      : pbFlag === 1
        ? 'Continuing'
        : pbFlag === 2
          ? 'First+Auto'
          : 'Complete';

  const decoded = decodeAclPayload(data);

  return {
    opcode: decoded.l2cap ? `0x${decoded.l2cap.cid.toString(16).padStart(4, '0')}` : '',
    opcodeGroup: decoded.topProtocol || 'ACL Data',
    opcodeCommand: decoded.summary || decoded.l2cap?.cidName || '',
    event: decoded.profile || '',
    status: decoded.l2cap ? `PDU ${decoded.l2cap.pduLen} B` : '',
    handle: '0x' + connHandle.toString(16).padStart(4, '0'),
    pbf,
    protocol: decoded.topProtocol,
    profile: decoded.profile,
    l2capChannel: decoded.l2cap?.cidName,
    protocolTags: collectProtocolTags(2, decoded),
  };
}

function parseScoFields(data: Uint8Array): Partial<HCIFrame> {
  if (data.length < 4) return {};
  const handleRaw = data[1] | (data[2] << 8);
  const connHandle = handleRaw & 0x0fff;
  return {
    opcodeGroup: 'SCO Data',
    handle: '0x' + connHandle.toString(16).padStart(4, '0'),
    pbf: '',
  };
}

/** 根据 HCI 包内容填充帧列表列字段 */
export function enrichHCIFrame(
  base: Omit<HCIFrame, 'opcode' | 'opcodeGroup' | 'opcodeCommand' | 'event' | 'status' | 'handle' | 'pbf'> &
    Partial<Pick<HCIFrame, 'opcode' | 'opcodeGroup' | 'opcodeCommand' | 'event' | 'status' | 'handle' | 'pbf'>>,
  options: EnrichOptions = {},
): HCIFrame {
  const { data, typeCode } = base;
  const hciInfo = HCI_TYPES[typeCode] || { name: 'Unknown', color: '#666', direction: 'Unknown' };

  let fields: Partial<HCIFrame> = {
    opcode: base.opcode ?? '',
    opcodeGroup: base.opcodeGroup ?? '',
    opcodeCommand: base.opcodeCommand ?? '',
    event: base.event ?? '',
    status: base.status ?? '',
    handle: base.handle ?? '',
    pbf: base.pbf ?? '',
  };

  let protocolTags = base.protocolTags;

  if (data && data.length > 0) {
    switch (typeCode) {
      case 1:
        fields = { ...fields, ...parseCommandFields(data) };
        protocolTags = collectProtocolTags(1);
        break;
      case 4:
        fields = { ...fields, ...parseEventFields(data) };
        protocolTags = collectProtocolTags(4);
        break;
      case 2:
        fields = { ...fields, ...parseAclFields(data) };
        protocolTags = fields.protocolTags ?? protocolTags;
        break;
      case 3:
        fields = { ...fields, ...parseScoFields(data) };
        protocolTags = collectProtocolTags(3);
        break;
    }
  } else if (protocolTags === undefined) {
    protocolTags = collectProtocolTags(typeCode);
  }

  if (options.flags !== undefined && !base.opcodeGroup) {
    fields.opcodeGroup = fields.opcodeGroup || hciInfo.direction;
  }

  const direction =
    options.directionLabel ??
    (options.flags !== undefined ? getDirectionFromFlags(options.flags, typeCode) : hciInfo.direction);

  const opcodeGroup =
    fields.opcodeGroup ||
    (typeCode === 2 || typeCode === 3 ? 'Data' : typeCode === 4 ? 'Event' : '');

  return {
    ...base,
    type: hciInfo.name,
    direction,
    opcode: fields.opcode ?? '',
    opcodeGroup,
    opcodeCommand: fields.opcodeCommand ?? '',
    event: fields.event ?? '',
    status: fields.status ?? '',
    handle: fields.handle ?? '',
    pbf: fields.pbf ?? '',
    selected: base.selected ?? false,
    btsnoopFlags: options.flags,
    protocol: base.protocol ?? fields.protocol,
    profile: base.profile ?? fields.profile,
    l2capChannel: base.l2capChannel ?? fields.l2capChannel,
    protocolTags,
  };
}

export function buildHCIFrame(params: {
  id: number;
  data: Uint8Array;
  timestamp?: number;
  flags?: number;
  selected?: boolean;
}): HCIFrame {
  const { data, flags = 0 } = params;
  const hciType = data[0] ?? 0;
  const hciInfo = HCI_TYPES[hciType] || { name: 'Unknown', color: '#666', direction: 'Unknown' };
  const payloadLen = Math.max(0, data.length - 1);

  return enrichHCIFrame(
    {
      id: params.id,
      type: hciInfo.name,
      typeCode: hciType,
      direction: '',
      credits: '',
      length: payloadLen,
      timestamp: params.timestamp ?? 0,
      data,
      selected: params.selected ?? false,
    },
    { flags, directionLabel: flags !== undefined ? getDirectionFromFlags(flags, hciType) : undefined },
  );
}
