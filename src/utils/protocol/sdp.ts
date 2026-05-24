import type { DecodedLayer } from './types';
import { bytesToHex, hex16, hex8, u16be, u16le, printableText } from './bytes';

const SDP_PDU: Record<number, string> = {
  0x01: 'Error Response',
  0x02: 'Service Search Request',
  0x03: 'Service Search Response',
  0x04: 'Service Attribute Request',
  0x05: 'Service Attribute Response',
  0x06: 'Service Search Attribute Request',
  0x07: 'Service Search Attribute Response',
};

/** ComProbe 表格中的简短名称 */
const SDP_SHORT: Record<number, string> = {
  0x01: 'Error Response',
  0x02: 'Search Request',
  0x03: 'Search Response',
  0x04: 'Attribute Request',
  0x05: 'Attribute Response',
  0x06: 'Search Attribute Request',
  0x07: 'Search Attribute Response',
};

export function isSdpPduId(pduId: number): boolean {
  return pduId >= 0x01 && pduId <= 0x07;
}

/** 避免 RFCOMM 等把 SDP 首字节误判为 RFCOMM 地址 */
export function looksLikeSdpPdu(payload: Uint8Array): boolean {
  if (payload.length < 5) return false;
  const pduId = payload[0];
  if (!isSdpPduId(pduId)) return false;
  const paramLen = (payload[3] << 8) | payload[4];
  if (paramLen > 4096) return false;
  return payload.length >= 5 + paramLen;
}

export function tryDecodeSdp(payload: Uint8Array): DecodedLayer | null {
  if (!looksLikeSdpPdu(payload)) return null;

  const pduId = payload[0];
  const tid = u16be(payload, 1);
  const paramLen = u16be(payload, 3);
  const pduName = SDP_PDU[pduId]!;
  const shortName = SDP_SHORT[pduId] || pduName;

  const fields = [
    { name: 'PDU', value: pduName, byteStart: 0, byteLength: 1 },
    { name: 'Transaction ID', value: hex16(tid), byteStart: 1, byteLength: 2 },
    { name: 'Parameter Length', value: String(paramLen), byteStart: 3, byteLength: 2 },
  ];

  if (pduId === 0x02 && payload.length >= 10) {
    const svcLen = u16be(payload, 5);
    fields.push({ name: 'Service Search Pattern Length', value: String(svcLen), byteStart: 4, byteLength: 2 });
  } else if ((pduId === 0x03 || pduId === 0x05 || pduId === 0x07) && payload.length >= 7) {
    const count = u16be(payload, 5);
    fields.push({ name: 'Response Byte Count', value: String(count), byteStart: 5, byteLength: 2 });
  } else if (pduId === 0x04 && payload.length >= 11) {
    fields.push({ name: 'Service Record Handle', value: hex16(u16be(payload, 5)), byteStart: 5, byteLength: 4 });
    fields.push({ name: 'Maximum Attribute Byte Count', value: String(u16be(payload, 9)), byteStart: 9, byteLength: 2 });
  } else if (pduId === 0x06 && payload.length >= 9) {
    fields.push({ name: 'Maximum Attribute Byte Count', value: String(u16be(payload, 5)), byteStart: 5, byteLength: 2 });
  }

  if (payload.length > 5) {
    const body = payload.slice(5);
    const text = printableText(body);
    if (text.length > 0) {
      fields.push({ name: 'Printable Body', value: text.slice(0, 64), byteStart: 5, byteLength: body.length });
    } else {
      fields.push({ name: 'Payload', value: bytesToHex(body, 32), byteStart: 5, byteLength: body.length });
    }
  }

  return {
    name: 'SDP',
    tab: 'SDP',
    color: 'proto-sdp',
    summary: shortName,
    fields,
  };
}
