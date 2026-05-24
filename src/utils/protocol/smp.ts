import type { DecodedField, DecodedLayer } from './types';
import { bytesToHex, hex8, hex16, u16le } from './bytes';

const SMP_OPCODES: Record<number, string> = {
  0x01: 'Pairing Request',
  0x02: 'Pairing Response',
  0x03: 'Pairing Confirm',
  0x04: 'Pairing Random',
  0x05: 'Pairing Failed',
  0x06: 'Encryption Information',
  0x07: 'Master Identification',
  0x08: 'Identity Information',
  0x09: 'Identity Address Information',
  0x0a: 'Signing Information',
  0x0b: 'Security Request',
  0x0c: 'Pairing Public Key',
  0x0d: 'Pairing DHKey Check',
  0x0e: 'Keypress Notification',
};

const IO_CAPABILITIES: Record<number, string> = {
  0x00: 'DisplayOnly',
  0x01: 'DisplayYesNo',
  0x02: 'KeyboardOnly',
  0x03: 'NoInputNoOutput',
  0x04: 'KeyboardDisplay',
};

const OOB_FLAGS: Record<number, string> = {
  0x00: 'OOB authentication data not present',
  0x01: 'OOB authentication data present',
};

const PAIRING_FAILED_REASONS: Record<number, string> = {
  0x01: 'Passkey Entry Failed',
  0x02: 'OOB Not Available',
  0x03: 'Authentication Requirements',
  0x04: 'Confirm Value Failed',
  0x05: 'Pairing Not Supported',
  0x06: 'Encryption Key Size',
  0x07: 'Command Not Supported',
  0x08: 'Unspecified Reason',
  0x09: 'Repeated Attempts',
  0x0a: 'Invalid Parameters',
  0x0b: 'DHKey Check Failed',
  0x0c: 'Numeric Comparison Failed',
  0x0d: 'BR/EDR Pairing In Progress',
  0x0e: 'Cross-transport Key Derivation Not Allowed',
};

function authReqText(value: number): string {
  const bits: string[] = [];
  if (value & 0x01) bits.push('Bonding');
  if (value & 0x04) bits.push('MITM');
  if (value & 0x08) bits.push('Secure Connections');
  if (value & 0x10) bits.push('Keypress');
  if (value & 0x20) bits.push('CT2');
  return bits.length ? bits.join(', ') : 'No bonding / unauthenticated';
}

function keyDistText(value: number): string {
  const bits: string[] = [];
  if (value & 0x01) bits.push('LTK');
  if (value & 0x02) bits.push('IRK');
  if (value & 0x04) bits.push('CSRK');
  if (value & 0x08) bits.push('Link Key');
  return bits.length ? bits.join(', ') : 'None';
}

function addPairingFields(fields: DecodedField[], payload: Uint8Array): void {
  if (payload.length < 7) return;
  fields.push(
    {
      name: 'IO Capability',
      value: `${hex8(payload[1])} (${IO_CAPABILITIES[payload[1]] || 'Unknown'})`,
      byteStart: 1,
      byteLength: 1,
    },
    {
      name: 'OOB Data Flag',
      value: `${hex8(payload[2])} (${OOB_FLAGS[payload[2]] || 'Unknown'})`,
      byteStart: 2,
      byteLength: 1,
    },
    {
      name: 'Authentication Requirements',
      value: `${hex8(payload[3])} (${authReqText(payload[3])})`,
      byteStart: 3,
      byteLength: 1,
    },
    { name: 'Maximum Encryption Key Size', value: String(payload[4]), byteStart: 4, byteLength: 1 },
    {
      name: 'Initiator Key Distribution',
      value: `${hex8(payload[5])} (${keyDistText(payload[5])})`,
      byteStart: 5,
      byteLength: 1,
    },
    {
      name: 'Responder Key Distribution',
      value: `${hex8(payload[6])} (${keyDistText(payload[6])})`,
      byteStart: 6,
      byteLength: 1,
    },
  );
}

export function tryDecodeSmp(payload: Uint8Array): DecodedLayer | null {
  if (payload.length < 1) return null;

  const opcode = payload[0];
  const opName = SMP_OPCODES[opcode];
  if (!opName) return null;

  const fields: DecodedField[] = [
    { name: 'Opcode', value: `${hex8(opcode)} (${opName})`, byteStart: 0, byteLength: 1 },
  ];

  if (opcode === 0x01 || opcode === 0x02) {
    addPairingFields(fields, payload);
  } else if (opcode === 0x05 && payload.length >= 2) {
    fields.push({
      name: 'Reason',
      value: `${hex8(payload[1])} (${PAIRING_FAILED_REASONS[payload[1]] || 'Unknown'})`,
      byteStart: 1,
      byteLength: 1,
    });
  } else if (opcode === 0x07 && payload.length >= 11) {
    fields.push(
      { name: 'EDIV', value: hex16(u16le(payload, 1)), byteStart: 1, byteLength: 2 },
      { name: 'Random Number', value: bytesToHex(payload.slice(3, 11)), byteStart: 3, byteLength: 8 },
    );
  } else if (opcode === 0x09 && payload.length >= 8) {
    fields.push(
      { name: 'Address Type', value: hex8(payload[1]), byteStart: 1, byteLength: 1 },
      { name: 'BD_ADDR', value: bytesToHex(payload.slice(2, 8)), byteStart: 2, byteLength: 6 },
    );
  } else if (payload.length > 1) {
    fields.push({
      name: 'Payload',
      value: bytesToHex(payload.slice(1), 32),
      byteStart: 1,
      byteLength: payload.length - 1,
    });
  }

  return {
    name: 'SMP',
    tab: 'SMP',
    color: 'proto-smp',
    summary: opName,
    fields,
  };
}
