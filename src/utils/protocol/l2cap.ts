import type { DecodedField, DecodedLayer } from './types';
import { hex16, u16le } from './bytes';
import { psmName } from './profiles';

export const L2CAP_CID_NAMES: Record<number, string> = {
  0x0001: 'L2CAP Signaling',
  0x0002: 'Connectionless',
  0x0003: 'AMP Manager',
  0x0004: 'ATT',
  0x0005: 'LE L2CAP Signaling',
  0x0006: 'Security Manager (SMP)',
};

export const L2CAP_PSM_NAMES: Record<number, string> = {
  0x0001: 'SDP',
  0x0003: 'RFCOMM',
  0x0005: 'TCS BIN',
  0x0007: 'TCS BIN-CORDLESS',
  0x0011: 'FTP',
  0x0013: 'BIP',
  0x0015: 'HID Control',
  0x0017: 'HID Interrupt / AVCTP',
  0x0019: 'AVDTP',
  0x001b: 'AVCTP Browsing',
  0x001d: 'UDI C-Plane',
  0x001f: 'UDI ME-Plane',
  0x0101: 'SMP BR/EDR',
};

const L2CAP_SIG: Record<number, string> = {
  0x01: 'Command Reject',
  0x02: 'Connection Request',
  0x03: 'Connection Response',
  0x04: 'Configure Request',
  0x05: 'Configure Response',
  0x06: 'Disconnection Request',
  0x07: 'Disconnection Response',
  0x08: 'Echo Request',
  0x09: 'Echo Response',
  0x0a: 'Information Request',
  0x0b: 'Information Response',
  0x0c: 'Create Channel Request',
  0x0d: 'Create Channel Response',
  0x0e: 'Move Channel Request',
  0x0f: 'Move Channel Response',
  0x10: 'Move Channel Confirmation Request',
  0x11: 'Move Channel Confirmation Response',
};

const L2CAP_LE_SIG: Record<number, string> = {
  0x01: 'Command Reject',
  0x12: 'Connection Parameter Update Request',
  0x13: 'Connection Parameter Update Response',
  0x14: 'LE Credit Based Connection Request',
  0x15: 'LE Credit Based Connection Response',
  0x16: 'Flow Control Credit',
  0x17: 'Credit Based Connection Request',
  0x18: 'Credit Based Connection Response',
  0x19: 'Credit Based Reconfigure Request',
  0x1a: 'Credit Based Reconfigure Response',
};

const L2CAP_CONN_RESULTS: Record<number, string> = {
  0x0000: 'Connection successful',
  0x0001: 'Connection pending',
  0x0002: 'PSM not supported',
  0x0003: 'Security block',
  0x0004: 'No resources available',
  0x0006: 'Invalid Source CID',
  0x0007: 'Source CID already allocated',
};

const L2CAP_CONFIG_RESULTS: Record<number, string> = {
  0x0000: 'Success',
  0x0001: 'Unacceptable parameters',
  0x0002: 'Rejected',
  0x0003: 'Unknown options',
  0x0004: 'Pending',
  0x0005: 'Flow spec rejected',
};

export function getCidName(cid: number): string {
  if (L2CAP_CID_NAMES[cid]) return L2CAP_CID_NAMES[cid];
  if (cid >= 0x0040) return `Dynamically Allocated (0x${cid.toString(16).padStart(4, '0')})`;
  return `Reserved (0x${cid.toString(16).padStart(4, '0')})`;
}

function optionName(type: number): string {
  const names: Record<number, string> = {
    0x01: 'MTU',
    0x02: 'Flush Timeout',
    0x03: 'QoS',
    0x04: 'Retransmission and Flow Control',
    0x05: 'FCS',
    0x06: 'Extended Flow Specification',
    0x07: 'Extended Window Size',
  };
  return names[type] || `Unknown (${type})`;
}

function appendOptions(fields: DecodedField[], payload: Uint8Array, offset: number, limit: number): void {
  let pos = offset;
  while (pos + 2 <= limit && pos + 2 <= payload.length) {
    const type = payload[pos] & 0x7f;
    const hint = (payload[pos] & 0x80) !== 0;
    const len = payload[pos + 1];
    const end = Math.min(pos + 2 + len, payload.length, limit);
    let value = optionName(type);
    if (type === 0x01 && end - pos >= 4) {
      value += ` ${u16le(payload, pos + 2)}`;
    }
    if (hint) value += ' (hint)';
    fields.push({ name: 'Configuration Option', value, byteStart: pos, byteLength: end - pos });
    pos += 2 + len;
  }
}

function decodeL2capSignaling(payload: Uint8Array, le = false): DecodedLayer | null {
  if (payload.length < 4) return null;
  const code = payload[0];
  const id = payload[1];
  const len = payload[2] | (payload[3] << 8);
  const name = (le ? L2CAP_LE_SIG : L2CAP_SIG)[code] || `Unknown (0x${code.toString(16).padStart(2, '0')})`;
  const paramEnd = Math.min(payload.length, 4 + len);
  const fields: DecodedField[] = [
    { name: 'Command', value: name, byteStart: 0, byteLength: 1 },
    { name: 'Identifier', value: String(id), byteStart: 1, byteLength: 1 },
    { name: 'Command Length', value: String(len), byteStart: 2, byteLength: 2 },
  ];

  if (code === 0x02 && payload.length >= 8) {
    const psm = u16le(payload, 4);
    const scid = u16le(payload, 6);
    fields.push(
      { name: 'PSM', value: `${hex16(psm)} (${psmName(psm)})`, byteStart: 4, byteLength: 2 },
      { name: 'Source CID', value: hex16(scid), byteStart: 6, byteLength: 2 },
    );
  } else if (code === 0x03 && payload.length >= 10) {
    const dcid = u16le(payload, 4);
    const scid = u16le(payload, 6);
    const result = u16le(payload, 8);
    const status = payload.length >= 12 ? u16le(payload, 10) : 0;
    fields.push(
      { name: 'Destination CID', value: hex16(dcid), byteStart: 4, byteLength: 2 },
      { name: 'Source CID', value: hex16(scid), byteStart: 6, byteLength: 2 },
      { name: 'Result', value: `${hex16(result)} (${L2CAP_CONN_RESULTS[result] || 'Unknown'})`, byteStart: 8, byteLength: 2 },
      { name: 'Status', value: hex16(status), byteStart: 10, byteLength: 2 },
    );
  } else if (code === 0x04 && payload.length >= 8) {
    const dcid = u16le(payload, 4);
    const flags = u16le(payload, 6);
    fields.push(
      { name: 'Destination CID', value: hex16(dcid), byteStart: 4, byteLength: 2 },
      { name: 'Flags', value: hex16(flags), byteStart: 6, byteLength: 2 },
    );
    appendOptions(fields, payload, 8, paramEnd);
  } else if (code === 0x05 && payload.length >= 10) {
    const scid = u16le(payload, 4);
    const flags = u16le(payload, 6);
    const result = u16le(payload, 8);
    fields.push(
      { name: 'Source CID', value: hex16(scid), byteStart: 4, byteLength: 2 },
      { name: 'Flags', value: hex16(flags), byteStart: 6, byteLength: 2 },
      { name: 'Result', value: `${hex16(result)} (${L2CAP_CONFIG_RESULTS[result] || 'Unknown'})`, byteStart: 8, byteLength: 2 },
    );
    appendOptions(fields, payload, 10, paramEnd);
  } else if ((code === 0x06 || code === 0x07) && payload.length >= 8) {
    fields.push(
      { name: 'Destination CID', value: hex16(u16le(payload, 4)), byteStart: 4, byteLength: 2 },
      { name: 'Source CID', value: hex16(u16le(payload, 6)), byteStart: 6, byteLength: 2 },
    );
  } else if (le && code === 0x12 && payload.length >= 12) {
    fields.push(
      { name: 'Interval Min', value: String(u16le(payload, 4)), byteStart: 4, byteLength: 2 },
      { name: 'Interval Max', value: String(u16le(payload, 6)), byteStart: 6, byteLength: 2 },
      { name: 'Peripheral Latency', value: String(u16le(payload, 8)), byteStart: 8, byteLength: 2 },
      { name: 'Timeout Multiplier', value: String(u16le(payload, 10)), byteStart: 10, byteLength: 2 },
    );
  } else if (le && code === 0x14 && payload.length >= 14) {
    const psm = u16le(payload, 4);
    fields.push(
      { name: 'LE PSM', value: `${hex16(psm)} (${psmName(psm)})`, byteStart: 4, byteLength: 2 },
      { name: 'Source CID', value: hex16(u16le(payload, 6)), byteStart: 6, byteLength: 2 },
      { name: 'MTU', value: String(u16le(payload, 8)), byteStart: 8, byteLength: 2 },
      { name: 'MPS', value: String(u16le(payload, 10)), byteStart: 10, byteLength: 2 },
      { name: 'Initial Credits', value: String(u16le(payload, 12)), byteStart: 12, byteLength: 2 },
    );
  }

  return {
    name: le ? 'LE L2CAP Signaling' : 'L2CAP Signaling',
    tab: 'L2CAP',
    color: 'proto-l2cap',
    summary: name,
    fields,
    byteStart: 0,
    byteEnd: payload.length,
  };
}

export function decodeL2capHeader(
  payload: Uint8Array,
): { layer: DecodedLayer; inner: Uint8Array; cid: number } | null {
  if (payload.length < 4) return null;
  const pduLen = payload[0] | (payload[1] << 8);
  const cid = payload[2] | (payload[3] << 8);
  const inner = payload.slice(4);
  const cidName = getCidName(cid);

  const fields = [
    { name: 'Length', value: String(pduLen), byteStart: 0, byteLength: 2 },
    { name: 'Channel ID', value: `0x${cid.toString(16).padStart(4, '0')}`, byteStart: 2, byteLength: 2 },
    { name: 'Channel', value: cidName },
  ];

  let signaling: DecodedLayer | null = null;
  if (cid === 0x0001 || cid === 0x0005) {
    signaling = decodeL2capSignaling(inner, cid === 0x0005);
  }

  const layer: DecodedLayer = {
    name: 'L2CAP',
    tab: 'L2CAP',
    color: 'proto-l2cap',
    summary: cidName,
    fields,
    children: signaling ? [signaling] : undefined,
  };

  return { layer, inner, cid };
}
