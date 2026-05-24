import type { DecodedLayer } from './types';
import { bytesToHex, hex16, hex8, u16le } from './bytes';

const ATT_OPCODES: Record<number, string> = {
  0x01: 'Error Response',
  0x02: 'Exchange MTU Request',
  0x03: 'Exchange MTU Response',
  0x04: 'Find Information Request',
  0x05: 'Find Information Response',
  0x06: 'Find By Type Value Request',
  0x07: 'Find By Type Value Response',
  0x08: 'Read By Type Request',
  0x09: 'Read By Type Response',
  0x0a: 'Read Request',
  0x0b: 'Read Response',
  0x0c: 'Read Blob Request',
  0x0d: 'Read Blob Response',
  0x0e: 'Read Multiple Request',
  0x0f: 'Read Multiple Response',
  0x10: 'Read By Group Type Request',
  0x11: 'Read By Group Type Response',
  0x12: 'Write Request',
  0x13: 'Write Response',
  0x16: 'Prepare Write Request',
  0x17: 'Prepare Write Response',
  0x18: 'Execute Write Request',
  0x19: 'Execute Write Response',
  0x1b: 'Handle Value Notification',
  0x1d: 'Handle Value Indication',
  0x1e: 'Handle Value Confirmation',
  0x52: 'Write Command',
  0xd0: 'Signed Write Command',
  0xd2: 'Read Multiple Variable Length Request',
  0xd3: 'Read Multiple Variable Length Response',
};

const ATT_ERROR_NAMES: Record<number, string> = {
  0x01: 'Invalid Handle',
  0x02: 'Read Not Permitted',
  0x03: 'Write Not Permitted',
  0x04: 'Invalid PDU',
  0x05: 'Insufficient Authentication',
  0x06: 'Request Not Supported',
  0x07: 'Invalid Offset',
  0x08: 'Insufficient Authorization',
  0x09: 'Prepare Queue Full',
  0x0a: 'Attribute Not Found',
  0x0b: 'Attribute Not Long',
  0x0c: 'Insufficient Encryption Key Size',
  0x0d: 'Invalid Attribute Value Length',
  0x0e: 'Unlikely Error',
  0x0f: 'Insufficient Encryption',
  0x10: 'Unsupported Group Type',
  0x11: 'Insufficient Resources',
  0x80: 'Application Error',
  0x81: 'Common Profile and Service Error',
};

export function tryDecodeAtt(payload: Uint8Array, cid: number): DecodedLayer | null {
  if (cid !== 0x0004 && cid < 0x0040) return null;
  if (payload.length < 1) return null;

  const opcode = payload[0];
  const opName = ATT_OPCODES[opcode];
  if (!opName && cid !== 0x0004) return null;

  const fields: { name: string; value: string; byteStart?: number; byteLength?: number }[] = [
    {
      name: 'Opcode',
      value: `0x${opcode.toString(16).padStart(2, '0')} (${opName || 'Unknown'})`,
      byteStart: 0,
      byteLength: 1,
    },
  ];

  if (payload.length >= 3 && opcode !== 0x01) {
    const handle = u16le(payload, 1);
    fields.push({
      name: 'Attribute Handle',
      value: hex16(handle),
      byteStart: 1,
      byteLength: 2,
    });
  }

  if (opcode === 0x01 && payload.length >= 5) {
    const err = payload[1];
    const h = u16le(payload, 3);
    fields.push(
      { name: 'Error Code', value: `${hex8(err)} (${ATT_ERROR_NAMES[err] || 'Unknown'})`, byteStart: 1, byteLength: 1 },
      { name: 'Handle', value: hex16(h), byteStart: 3, byteLength: 2 },
    );
  } else if (opcode === 0x02 && payload.length >= 3) {
    fields.push({ name: 'Client RX MTU', value: String(u16le(payload, 1)), byteStart: 1, byteLength: 2 });
  } else if (opcode === 0x03 && payload.length >= 3) {
    fields.push({ name: 'Server RX MTU', value: String(u16le(payload, 1)), byteStart: 1, byteLength: 2 });
  } else if ((opcode === 0x04 || opcode === 0x05) && payload.length >= 5) {
    fields.push({
      name: 'Format',
      value: `${hex8(payload[3])} ${hex8(payload[4])}`,
      byteStart: 3,
      byteLength: 2,
    });
  } else if (opcode === 0x06 && payload.length >= 7) {
    fields.push(
      { name: 'Attribute', value: bytesToHex(payload.slice(3), 32), byteStart: 3, byteLength: payload.length - 3 },
    );
  } else if (opcode === 0x08 || opcode === 0x10) {
    if (payload.length >= 5) {
      fields.push({
        name: 'Attribute Group Type',
        value: hex16(u16le(payload, 1)),
        byteStart: 1,
        byteLength: 2,
      });
    }
  } else if (opcode === 0x12 || opcode === 0x52 || opcode === 0xd0) {
    if (payload.length >= 4) {
      fields.push({
        name: 'Value',
        value: bytesToHex(payload.slice(3), 32),
        byteStart: 3,
        byteLength: payload.length - 3,
      });
    }
  } else if (opcode === 0x18 && payload.length >= 3) {
    fields.push({ name: 'Execute Flags', value: hex8(payload[1]), byteStart: 1, byteLength: 1 });
  }

  return {
    name: 'ATT',
    tab: 'ATT',
    color: 'proto-att',
    summary: opName || `Opcode 0x${opcode.toString(16)}`,
    fields,
  };
}
