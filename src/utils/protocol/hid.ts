import type { DecodedField, DecodedLayer } from './types';
import { bytesToHex, hex8 } from './bytes';

const HID_HANDSHAKE: Record<number, string> = {
  0x00: 'Successful',
  0x01: 'Not Ready',
  0x02: 'Err Invalid Report ID',
  0x03: 'Err Unsupported Request',
  0x04: 'Err Invalid Parameter',
  0x0e: 'Err Unknown',
  0x0f: 'Err Fatal',
};

const HID_MESSAGE_TYPES: Record<number, string> = {
  0x00: 'Handshake',
  0x01: 'HID Control',
  0x04: 'Get Report',
  0x05: 'Set Report',
  0x06: 'Get Protocol',
  0x07: 'Set Protocol',
  0x08: 'Get Idle',
  0x09: 'Set Idle',
  0x0a: 'Data',
  0x0b: 'Datc',
};

const HID_DATA_TYPES: Record<number, string> = {
  0x00: 'Other',
  0x01: 'Input',
  0x02: 'Output',
  0x03: 'Feature',
};

export function tryDecodeHid(payload: Uint8Array): DecodedLayer | null {
  if (payload.length < 1) return null;

  const header = payload[0];
  const msgType = (header >> 4) & 0x0f;
  const param = header & 0x0f;
  const msgName = HID_MESSAGE_TYPES[msgType];
  if (!msgName) return null;

  const fields: DecodedField[] = [
    { name: 'Header', value: hex8(header), byteStart: 0, byteLength: 1 },
    { name: 'Message Type', value: `${hex8(msgType)} (${msgName})`, byteStart: 0, byteLength: 1 },
  ];

  let summary = msgName;
  if (msgType === 0x00) {
    summary = `Handshake ${HID_HANDSHAKE[param] || hex8(param)}`;
    fields.push({ name: 'Handshake Result', value: HID_HANDSHAKE[param] || hex8(param), byteStart: 0, byteLength: 1 });
  } else if (msgType === 0x0a || msgType === 0x0b) {
    summary = `${msgName} ${HID_DATA_TYPES[param] || hex8(param)}`;
    fields.push({ name: 'Report Type', value: HID_DATA_TYPES[param] || hex8(param), byteStart: 0, byteLength: 1 });
  } else {
    fields.push({ name: 'Parameter', value: hex8(param), byteStart: 0, byteLength: 1 });
  }

  if (payload.length > 1) {
    fields.push({
      name: 'Payload',
      value: bytesToHex(payload.slice(1), 32),
      byteStart: 1,
      byteLength: payload.length - 1,
    });
  }

  return {
    name: 'HID',
    tab: 'HID',
    color: 'proto-hid',
    summary,
    fields,
  };
}
