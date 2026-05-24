import type { DecodedField, DecodedLayer } from './types';
import { bytesToHex, hex8 } from './bytes';

export const AVDTP_SIGNAL: Record<number, string> = {
  0x01: 'Discover',
  0x02: 'Get Capabilities',
  0x03: 'Set Configuration',
  0x04: 'Get Configuration',
  0x05: 'Reconfigure',
  0x06: 'Open',
  0x07: 'Start',
  0x08: 'Close',
  0x09: 'Suspend',
  0x0a: 'Abort',
  0x0b: 'Security Control',
  0x0c: 'Get All Capabilities',
  0x0d: 'Delay Report',
};

export const AVDTP_MSG_TYPE: Record<number, string> = {
  0: 'Command',
  1: 'General Reject',
  2: 'Response Accept',
  3: 'Response Reject',
};

export const AVDTP_PKT_TYPE: Record<number, string> = {
  0: 'Single',
  1: 'Start',
  2: 'Continue',
  3: 'End',
};

export interface AvdtpSignalingHeader {
  transLabel: number;
  pktType: number;
  msgType: number;
  signalId: number;
  sigName: string;
  signalOffset: number;
  signalPacketCount?: number;
}

export function parseAvdtpSignalingHeader(payload: Uint8Array): AvdtpSignalingHeader | null {
  if (payload.length < 2) return null;
  const b0 = payload[0];
  const transLabel = (b0 >> 4) & 0x0f;
  const pktType = (b0 >> 2) & 0x03;
  const msgType = b0 & 0x03;

  if (pktType === 2 || pktType === 3) return null;

  const signalOffset = pktType === 1 ? 2 : 1;
  if (payload.length <= signalOffset) return null;
  const signalId = payload[signalOffset] & 0x3f;
  const sigName = AVDTP_SIGNAL[signalId];
  if (!sigName || msgType > 3) return null;
  return {
    transLabel,
    pktType,
    msgType,
    signalId,
    sigName,
    signalOffset,
    signalPacketCount: pktType === 1 ? payload[1] : undefined,
  };
}

function looksLikeRtp(payload: Uint8Array): boolean {
  return payload.length >= 12 && (payload[0] >> 6) === 2;
}

export function avdtpAcpSeid(payload: Uint8Array, header: Pick<AvdtpSignalingHeader, 'signalId' | 'msgType' | 'signalOffset'>): string {
  const paramStart = header.signalOffset + 1;
  if (payload.length <= paramStart) return '';

  if (header.signalId === 0x01) {
    return header.msgType === 2 ? String(payload[paramStart] >> 2) : '';
  }

  if ([0x02, 0x03, 0x04, 0x05, 0x06, 0x07, 0x08, 0x09, 0x0a, 0x0b, 0x0c, 0x0d].includes(header.signalId)) {
    return header.msgType === 0 ? String(payload[paramStart] >> 2) : '';
  }

  return '';
}

export function tryDecodeAvdtp(payload: Uint8Array): DecodedLayer | null {
  const header = parseAvdtpSignalingHeader(payload);
  if (!header) {
    if (looksLikeRtp(payload)) {
      return {
        name: 'AVDTP Media',
        tab: 'AVDTP Media',
        color: 'proto-avdtp',
        summary: `RTP media ${payload.length} bytes`,
        fields: [
          { name: 'Media Payload', value: bytesToHex(payload, 32), byteStart: 0, byteLength: payload.length },
        ],
      };
    }
    return null;
  }

  const { transLabel, pktType, msgType, signalId, sigName, signalOffset, signalPacketCount } = header;

  const fields: DecodedField[] = [
    { name: 'Transaction Label', value: String(transLabel), byteStart: 0, byteLength: 1 },
    { name: 'Packet Type', value: AVDTP_PKT_TYPE[pktType] || String(pktType), byteStart: 0, byteLength: 1 },
    { name: 'Message Type', value: AVDTP_MSG_TYPE[msgType] || String(msgType), byteStart: 0, byteLength: 1 },
    { name: 'Signal Identifier', value: `${hex8(signalId)} ${sigName}`.trim(), byteStart: signalOffset, byteLength: 1 },
  ];

  if (signalPacketCount !== undefined) {
    fields.push({ name: 'Signal Packet Count', value: String(signalPacketCount), byteStart: 1, byteLength: 1 });
  }

  const seid = avdtpAcpSeid(payload, header);
  if (seid) {
    fields.push({ name: 'ACP SEID', value: seid, byteStart: signalOffset + 1, byteLength: 1 });
  }

  const paramStart = signalOffset + 1;
  if (signalId === 0x01 && msgType === 2 && payload.length > paramStart) {
    fields.push({ name: 'SEID In Use', value: (payload[paramStart] & 0x02) ? 'Yes' : 'No', byteStart: paramStart, byteLength: 1 });
  } else if ((signalId === 0x02 || signalId === 0x0c) && msgType === 2 && payload.length > paramStart + 1) {
    fields.push({ name: 'Service Category', value: hex8(payload[paramStart]), byteStart: paramStart, byteLength: 1 });
  } else if (signalId === 0x03 && msgType === 0 && payload.length > paramStart + 1) {
    fields.push({ name: 'INT SEID', value: String(payload[paramStart + 1] >> 2), byteStart: paramStart + 1, byteLength: 1 });
  }

  const signaling: DecodedLayer = {
    name: 'AVDTP Signaling',
    tab: 'AVDTP Signaling',
    color: 'proto-avdtp',
    summary: sigName,
    fields,
  };

  return {
    name: 'AVDTP',
    tab: 'AVDTP',
    color: 'proto-avdtp',
    summary: sigName || 'AVDTP Signaling',
    fields,
    children: [signaling],
  };
}
