import type { DecodedLayer } from './types';
import { looksLikeSdpPdu } from './sdp';
import { bytesToHex, printableText } from './bytes';

const RFCOMM_FRAMES: Record<number, string> = {
  0x2f: 'UIH (UIH Frame)',
  0xef: 'UIH (UIH Frame)',
  0x03: 'DISC',
  0x43: 'DM',
  0x0f: 'UA',
  0x01: 'SABM',
};

const RFCOMM_MCC: Record<number, string> = {
  0x08: 'PN (DLC Parameter Negotiation)',
  0x20: 'RPN (Remote Port Negotiation)',
  0x28: 'RLS (Remote Line Status)',
  0x38: 'MSC (Modem Status Command)',
  0x04: 'TEST',
  0x0c: 'FCON',
  0x14: 'FCOFF',
  0x24: 'NSC',
};

function serviceFromChannel(serverChannel: number): string {
  if (serverChannel === 1) return 'SDP';
  if (serverChannel >= 1 && serverChannel <= 30) return 'RFCOMM DLC';
  return '';
}

function inferHandsFreeProfile(inner: Uint8Array, serverChannel: number): string {
  const text = printableText(inner).toUpperCase();
  if (
    text.includes('AT+BRSF') ||
    text.includes('AT+CIND') ||
    text.includes('AT+CMER') ||
    text.includes('AT+CHLD') ||
    text.includes('AT+BAC') ||
    text.includes('AT+VGS') ||
    text.includes('AT+VGM') ||
    text.includes('AT+CLCC') ||
    text.includes('AT+XAPL') ||
    text.includes('+BRSF') ||
    text.includes('+CIND') ||
    text.includes('+CIEV') ||
    text.includes('+CLCC')
  ) {
    return 'Hands-Free (HFP)';
  }
  if (text.includes('AT+CKPD')) return 'Headset (HSP)';
  if (serverChannel >= 7 && serverChannel <= 30 && text.startsWith('AT')) return 'Serial Port Profile';
  return '';
}

export function tryDecodeRfcomm(payload: Uint8Array): DecodedLayer | null {
  if (payload.length < 3) return null;
  if (looksLikeSdpPdu(payload)) return null;
  const address = payload[0];
  if ((address & 0x01) !== 0x01) return null;

  const control = payload[1];
  const dlci = (address >> 2) & 0x3f;
  const cr = (address >> 1) & 0x01;
  const frameType = control & 0xef;
  const frameName = RFCOMM_FRAMES[frameType] || `0x${frameType.toString(16)}`;

  let len = payload[2];
  let hdrLen = 3;
  if ((len & 0x01) === 0 && payload.length >= 4) {
    len = ((len >> 1) & 0x7f) | ((payload[3] & 0x7f) << 7);
    hdrLen = 4;
  } else {
    len = (len >> 1) & 0x7f;
  }

  const serverChannel = dlci >> 1;
  const service = serviceFromChannel(serverChannel);

  const fields = [
    { name: 'DLCI', value: `0x${dlci.toString(16).padStart(2, '0')}` },
    { name: 'Server Channel', value: String(serverChannel) },
    { name: 'C/R', value: cr ? 'Command' : 'Response' },
    { name: 'Frame Type', value: frameName },
    { name: 'Information Length', value: String(len) },
  ];

  const innerStart = hdrLen;
  const inner = payload.slice(innerStart, innerStart + len);
  const children: DecodedLayer[] = [];
  const inferredProfile = inferHandsFreeProfile(inner, serverChannel);

  if ((frameType === 0x2f || frameType === 0xef) && inner.length >= 1) {
    const payloadFields = [];
    let payloadSummary = `${inner.length} bytes`;

    if (dlci === 0 && inner.length >= 2) {
      const mccType = inner[0] & 0xfc;
      const mccLen = (inner[1] >> 1) & 0x7f;
      payloadSummary = RFCOMM_MCC[mccType] || 'Multiplexer Control';
      payloadFields.push(
        {
          name: 'Multiplexer Command',
          value: RFCOMM_MCC[mccType] || `0x${mccType.toString(16)}`,
          byteStart: 0,
          byteLength: 1,
        },
        { name: 'MCC Length', value: String(mccLen), byteStart: 1, byteLength: 1 },
      );
      if (inner.length > 2) {
        payloadFields.push({
          name: 'MCC Payload',
          value: bytesToHex(inner.slice(2), 32),
          byteStart: 2,
          byteLength: inner.length - 2,
        });
      }
    } else {
      const text = printableText(inner);
      if (text.startsWith('AT')) {
        payloadSummary = 'AT Command';
        payloadFields.push({ name: 'AT Command', value: text, byteStart: 0, byteLength: inner.length });
      } else if (/^\+|^OK|^ERROR|^RING/.test(text)) {
        payloadSummary = 'AT Response';
        payloadFields.push({ name: 'AT Response', value: text, byteStart: 0, byteLength: inner.length });
      } else {
        payloadFields.push({
          name: 'Data',
          value: inner.length <= 24 ? bytesToHex(inner) : `${inner.length} bytes`,
          byteStart: 0,
          byteLength: inner.length,
        });
      }
    }

    children.push({
      name: 'RFCOMM Payload',
      tab: 'RFCOMM',
      color: 'proto-rfcomm',
      summary: payloadSummary,
      fields: payloadFields,
    });
  }

  return {
    name: 'RFCOMM',
    tab: 'RFCOMM',
    color: 'proto-rfcomm',
    summary: inferredProfile
      ? `CH ${serverChannel} - ${inferredProfile} - ${frameName}`
      : service
        ? `CH ${serverChannel} - ${service} - ${frameName}`
        : `CH ${serverChannel} ${frameName}`,
    fields,
    children: children.length ? children : undefined,
  };
}
