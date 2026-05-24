import type { DecodedField, DecodedLayer } from './types';
import { bytesToHex, hex8, hex16 } from './bytes';

const AVC_OPCODE: Record<number, string> = {
  0x00: 'Vendor Dependent',
  0x30: 'Unit Info',
  0x31: 'Subunit Info',
  0x7c: 'Pass Through',
};

const AVRCP_METADATA_PDU: Record<number, string> = {
  0x10: 'Get Capabilities',
  0x11: 'List Player Application Setting Attributes',
  0x12: 'List Player Application Setting Values',
  0x13: 'Get Current Player Application Setting Value',
  0x14: 'Set Player Application Setting Value',
  0x15: 'Get Player Application Setting Attribute Text',
  0x16: 'Get Player Application Setting Value Text',
  0x17: 'Inform Displayable Character Set',
  0x18: 'Inform Battery Status Of CT',
  0x20: 'Get Element Attributes',
  0x30: 'Get Play Status',
  0x31: 'Register Notification',
  0x40: 'Request Continuing Response',
  0x41: 'Abort Continuing Response',
  0x50: 'Set Absolute Volume',
  0x60: 'Set Addressed Player',
  0x70: 'Set Browsed Player',
  0x71: 'Get Folder Items',
  0x72: 'Change Path',
  0x73: 'Get Item Attributes',
  0x74: 'Play Item',
  0x75: 'Search',
  0x76: 'Add To Now Playing',
  0x77: 'General Reject',
};

const PASS_THROUGH_OPS: Record<number, string> = {
  0x40: 'Select',
  0x41: 'Up',
  0x42: 'Down',
  0x43: 'Left',
  0x44: 'Play',
  0x45: 'Stop',
  0x46: 'Pause',
  0x47: 'Volume Up',
  0x48: 'Volume Down',
  0x4b: 'Forward',
  0x4c: 'Backward',
  0x4d: 'Fast Forward',
  0x4e: 'Rewind',
  0x4f: 'Root Menu',
};

const CTYPE: Record<number, string> = {
  0x00: 'Control',
  0x01: 'Status',
  0x02: 'Specific Inquiry',
  0x03: 'Notify',
  0x04: 'General Inquiry',
  0x08: 'Not Implemented',
  0x09: 'Accepted',
  0x0a: 'Rejected',
  0x0b: 'In Transition',
  0x0c: 'Implemented/Stable',
  0x0d: 'Changed',
  0x0f: 'Interim',
};

const PACKET_TYPE: Record<number, string> = {
  0x00: 'Single',
  0x01: 'Start',
  0x02: 'Continue',
  0x03: 'End',
};

function companyIdText(payload: Uint8Array, offset: number): string {
  const id = (payload[offset] << 16) | (payload[offset + 1] << 8) | payload[offset + 2];
  return `0x${id.toString(16).padStart(6, '0')}`;
}

export function tryDecodeAvrcp(payload: Uint8Array): DecodedLayer | null {
  if (payload.length < 3) return null;

  const ctype = payload[0] & 0x0f;
  const subunitType = (payload[1] >> 3) & 0x1f;
  const subunitId = payload[1] & 0x07;
  const opcode = payload[2];
  const opcodeName = AVC_OPCODE[opcode];
  if (!opcodeName) return null;

  const fields: DecodedField[] = [
    { name: 'CType / Response', value: `${hex8(ctype)} (${CTYPE[ctype] || 'Unknown'})`, byteStart: 0, byteLength: 1 },
    { name: 'Subunit Type', value: hex8(subunitType), byteStart: 1, byteLength: 1 },
    { name: 'Subunit ID', value: String(subunitId), byteStart: 1, byteLength: 1 },
    { name: 'AV/C Opcode', value: `${hex8(opcode)} (${opcodeName})`, byteStart: 2, byteLength: 1 },
  ];

  let summary = opcodeName;

  if (opcode === 0x7c && payload.length >= 5) {
    const operation = payload[3] & 0x7f;
    const state = (payload[3] & 0x80) !== 0 ? 'Released' : 'Pressed';
    summary = `Pass Through ${PASS_THROUGH_OPS[operation] || hex8(operation)} ${state}`;
    fields.push(
      {
        name: 'Operation ID',
        value: `${hex8(operation)} (${PASS_THROUGH_OPS[operation] || 'Unknown'})`,
        byteStart: 3,
        byteLength: 1,
      },
      { name: 'Button State', value: state, byteStart: 3, byteLength: 1 },
      { name: 'Operation Data Length', value: String(payload[4]), byteStart: 4, byteLength: 1 },
    );
  } else if (opcode === 0x00 && payload.length >= 10) {
    const pduId = payload[6];
    const metaName = AVRCP_METADATA_PDU[pduId] || 'Unknown Metadata PDU';
    const paramLen = (payload[8] << 8) | payload[9];
    summary = metaName;
    fields.push(
      { name: 'Company ID', value: companyIdText(payload, 3), byteStart: 3, byteLength: 3 },
      { name: 'PDU ID', value: `${hex8(pduId)} (${metaName})`, byteStart: 6, byteLength: 1 },
      {
        name: 'Packet Type',
        value: `${hex8(payload[7])} (${PACKET_TYPE[payload[7]] || 'Unknown'})`,
        byteStart: 7,
        byteLength: 1,
      },
    );
    if (payload.length >= 10) {
      fields.push({ name: 'Parameter Length', value: String(paramLen), byteStart: 8, byteLength: 2 });
    }
    if (payload.length > 10) {
      fields.push({
        name: 'Parameters',
        value: bytesToHex(payload.slice(10), 32),
        byteStart: 10,
        byteLength: payload.length - 10,
      });
    }
  } else if (payload.length > 3) {
    fields.push({
      name: 'Operands',
      value: bytesToHex(payload.slice(3), 32),
      byteStart: 3,
      byteLength: payload.length - 3,
    });
  }

  return {
    name: 'AVRCP',
    tab: 'AVRCP',
    color: 'proto-avrcp',
    summary,
    fields,
  };
}
