import type { HCIFrame } from '@/types';
import { bytesToAscii, bytesToHex, hex8, hex16, printableText, u16le } from './protocol/bytes';
import { AVDTP_SIGNAL, parseAvdtpSignalingHeader, avdtpAcpSeid } from './protocol/avdtp';

export type ProfileTableMode = 'default' | 'avrcp' | 'handsfree' | 'avdtpSignaling' | 'att';

export type ProfileTableFields = Record<string, string | number>;

const AVRCP_CTYPE: Record<number, string> = {
  0x00: 'Control',
  0x01: 'Status',
  0x03: 'Notify',
  0x04: 'General Inquiry',
  0x08: 'Not Implemented',
  0x09: 'Accepted',
  0x0a: 'Rejected',
  0x0b: 'In Transition',
  0x0c: 'Stable',
  0x0d: 'Changed',
  0x0f: 'Interim',
};

const AVRCP_OPCODE: Record<number, string> = {
  0x00: 'Vendor Dependent',
  0x30: 'Unit Info',
  0x31: 'Subunit Info',
  0x7c: 'Pass Through',
};

const AVRCP_PDU: Record<number, string> = {
  0x10: 'Get Capabilities',
  0x20: 'Get Element Attributes',
  0x30: 'Get Play Status',
  0x31: 'Register Notification',
  0x50: 'Set Absolute Volume',
  0x60: 'Set Addressed Player',
  0x70: 'Set Browsed Player',
  0x71: 'Get Folder Items',
  0x72: 'Change Path',
  0x73: 'Get Item Attributes',
  0x74: 'Play Item',
  0x75: 'Search',
  0x76: 'Add To Now Playing',
};

const AVRCP_PASS_THROUGH: Record<number, string> = {
  0x44: 'Play',
  0x45: 'Stop',
  0x46: 'Pause',
  0x47: 'Volume Up',
  0x48: 'Volume Down',
  0x4b: 'Forward',
  0x4c: 'Backward',
};

const ATT_OPCODE: Record<number, string> = {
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
};

function aclInner(frame: HCIFrame): Uint8Array | null {
  if (!frame.data || frame.data.length < 9 || frame.typeCode !== 2) return null;
  return frame.data.slice(9);
}

function directionRole(frame: HCIFrame): string {
  return frame.direction === 'Host -> Controller' ? 'Master' : frame.direction === 'Controller -> Host' ? 'Slave' : '';
}

function cleanText(text: string): string {
  return text.replace(/\r/g, '\\r').replace(/\n/g, '\\n');
}

function rfcommInner(frame: HCIFrame): Uint8Array | null {
  const payload = aclInner(frame);
  if (!payload || payload.length < 3) return null;
  if ((payload[0] & 0x01) !== 0x01) return null;
  const frameType = payload[1] & 0xef;
  if (frameType !== 0x2f && frameType !== 0xef) return null;
  let len = payload[2];
  let hdrLen = 3;
  if ((len & 0x01) === 0 && payload.length >= 4) {
    len = ((len >> 1) & 0x7f) | ((payload[3] & 0x7f) << 7);
    hdrLen = 4;
  } else {
    len = (len >> 1) & 0x7f;
  }
  return payload.slice(hdrLen, hdrLen + len);
}

function parseAtLine(text: string): { atCmd: string; indication: string; response: string } {
  const compact = text.replace(/\r/g, '\n');
  const lines = compact
    .split(/\n+/)
    .map((line) => line.trim())
    .filter(Boolean);

  const responseLine = lines.find((line) => /^(OK|ERROR|RING|NO CARRIER|BUSY|NO ANSWER)\b/i.test(line)) || '';
  const indicationLine =
    lines.find((line) => /^\+[A-Z0-9]+(?:[:=].*)?$/i.test(line)) ||
    lines.find((line) => /^\+[A-Z0-9]+(?:[:=].*)?/i.test(line)) ||
    '';
  const atLine = lines.find((line) => /^AT[+A-Z0-9*#-]+/i.test(line)) || '';

  return {
    atCmd: atLine.match(/^AT[+A-Z0-9*#-]+/i)?.[0] || '',
    indication: indicationLine.replace(/\s+/g, ' ').replace(/\\n/g, '\n'),
    response: responseLine.toUpperCase(),
  };
}

function uuidFromAtt(payload: Uint8Array, opcode: number): string {
  if ((opcode === 0x06 || opcode === 0x08 || opcode === 0x10) && payload.length >= 7) {
    return payload.length >= 21 ? bytesToHex(payload.slice(5, 21)) : hex16(u16le(payload, 5));
  }
  if (opcode === 0x05 && payload.length >= 6) {
    const format = payload[1];
    return format === 0x01 ? '16-bit UUID list' : format === 0x02 ? '128-bit UUID list' : hex8(format);
  }
  return '';
}

export function profileTableMode(protocolTab: string): ProfileTableMode {
  if (protocolTab === 'AVRCP' || protocolTab === 'AVRCP Browsing') return 'avrcp';
  if (protocolTab === 'Hands-Free') return 'handsfree';
  if (protocolTab === 'AVDTP Signaling') return 'avdtpSignaling';
  if (protocolTab === 'ATT' || protocolTab === 'GATT') return 'att';
  return 'default';
}

export function extractProfileTableFields(frame: HCIFrame, mode: ProfileTableMode): ProfileTableFields {
  const payload = aclInner(frame);
  if (!payload) return {};

  if (mode === 'avrcp') {
    if (payload.length < 6) return { role: '', ctype: '', response: '', volume: '', opcode: '', pduId: '' };
    const avctpCr = (payload[0] >> 1) & 0x01;
    const avrcp = payload.slice(3);
    const ctypeValue = avrcp[0] & 0x0f;
    const opcode = avrcp[2];
    const pduId = opcode === 0x00 && avrcp.length >= 10 ? avrcp[6] : undefined;
    const operation = opcode === 0x7c && avrcp.length >= 4 ? avrcp[3] & 0x7f : undefined;
    let volume = '';
    if (pduId === 0x50 && avrcp.length >= 11) {
      volume = `${Math.round(((avrcp[10] & 0x7f) * 100) / 127)}%`;
    } else if (pduId === 0x31 && avrcp.length >= 12 && avrcp[10] === 0x0d) {
      volume = `${Math.round(((avrcp[11] & 0x7f) * 100) / 127)}%`;
    } else if (operation !== undefined && (operation === 0x47 || operation === 0x48)) {
      volume = AVRCP_PASS_THROUGH[operation];
    }

    return {
      role: avctpCr ? 'TG' : 'CT',
      ctype: ctypeValue < 0x08 ? AVRCP_CTYPE[ctypeValue] || hex8(ctypeValue) : '',
      response: ctypeValue >= 0x08 ? AVRCP_CTYPE[ctypeValue] || hex8(ctypeValue) : '',
      volume,
      opcode: AVRCP_OPCODE[opcode] || hex8(opcode),
      pduId: pduId !== undefined ? `${hex8(pduId)} ${AVRCP_PDU[pduId] || ''}`.trim() : '',
    };
  }

  if (mode === 'handsfree') {
    const inner = rfcommInner(frame);
    if (!inner) return {};
    const text = printableText(inner);
    const parsed = parseAtLine(text);
    return {
      role: directionRole(frame),
      handsFreeData: text ? cleanText(text) : bytesToAscii(inner),
      atCmd: parsed.atCmd,
      indication: parsed.indication,
      response: parsed.response,
    };
  }

  if (mode === 'avdtpSignaling') {
    const header = parseAvdtpSignalingHeader(payload);
    const signalId = header?.signalId;
    const acpSeid = header ? avdtpAcpSeid(payload, header) : '';
    return {
      role: directionRole(frame),
      acpSeid,
      signalId: signalId !== undefined ? `${hex8(signalId)} ${AVDTP_SIGNAL[signalId] || ''}`.trim() : '',
    };
  }

  if (mode === 'att') {
    const opcode = payload[0];
    const handle = opcode === 0x01 && payload.length >= 5 ? u16le(payload, 3) : payload.length >= 3 ? u16le(payload, 1) : undefined;
    return {
      attOpcode: `${hex8(opcode)} ${ATT_OPCODE[opcode] || ''}`.trim(),
      attHandle: handle !== undefined ? hex16(handle) : '',
      uuid: uuidFromAtt(payload, opcode),
      frameSize: frame.data?.length ?? frame.length,
    };
  }

  return {};
}
