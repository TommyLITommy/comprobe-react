import type { HCIFrame } from '@/types';

export interface FrameStats {
  total: number;
  commands: number;
  events: number;
  acl: number;
  sco: number;
}

export function computeFrameStats(frames: HCIFrame[]): FrameStats {
  const stats: FrameStats = { total: frames.length, commands: 0, events: 0, acl: 0, sco: 0 };
  for (const f of frames) {
    if (f.typeCode === 1) stats.commands++;
    else if (f.typeCode === 4) stats.events++;
    else if (f.typeCode === 2) stats.acl++;
    else if (f.typeCode === 3) stats.sco++;
  }
  return stats;
}

function textHas(haystack: string, needle: string): boolean {
  return haystack.toLowerCase().includes(needle.toLowerCase());
}

/** 单帧是否属于当前协议/Profile 标签页 */
export function frameMatchesProtocolTab(frame: HCIFrame, protocolTab: string): boolean {
  if (protocolTab === 'HCI UART') return true;

  if (protocolTab === 'HCI') {
    return frame.typeCode === 1 || frame.typeCode === 4;
  }

  const tags = frame.protocolTags ?? [];

  if (protocolTab === 'HCI SCO/eSCO') {
    return frame.typeCode === 3 || tags.includes('HCI SCO/eSCO');
  }

  if (tags.includes(protocolTab)) return true;

  const profile = frame.profile ?? '';
  const protocol = frame.protocol ?? '';
  const opcodeGroup = frame.opcodeGroup ?? '';
  const opcodeCommand = frame.opcodeCommand ?? '';

  switch (protocolTab) {
    case 'Hands-Free':
      return (
        tags.includes('Hands-Free') ||
        textHas(profile, 'hfp') ||
        textHas(profile, 'hands-free') ||
        textHas(opcodeCommand, 'hfp') ||
        (textHas(opcodeGroup, 'rfcomm') && textHas(opcodeCommand, 'ch 3'))
      );
    case 'AVRCP':
      return tags.includes('AVRCP') || textHas(profile, 'avrcp');
    case 'AVRCP Browsing':
      return tags.includes('AVRCP Browsing') || textHas(profile, 'browsing');
    case 'AVCTP':
      return (
        tags.includes('AVCTP') ||
        protocol === 'AVCTP' ||
        opcodeGroup === 'AVCTP'
      );
    case 'AVDTP':
      return (
        tags.includes('AVDTP') ||
        tags.includes('AVDTP Signaling') ||
        tags.includes('AVDTP Media') ||
        protocol === 'AVDTP' ||
        opcodeGroup === 'AVDTP'
      );
    case 'AVDTP Signaling':
      return tags.includes('AVDTP Signaling');
    case 'AVDTP Media':
      return tags.includes('AVDTP Media');
    case 'A2DP':
      return (
        tags.includes('A2DP') ||
        textHas(profile, 'a2dp') ||
        (tags.includes('AVDTP') && textHas(profile, 'a2dp'))
      );
    case 'iAP':
      return tags.includes('iAP') || textHas(profile, 'iap') || textHas(opcodeCommand, 'iap');
    case 'iAP2':
      return tags.includes('iAP2') || textHas(profile, 'iap2') || textHas(opcodeCommand, 'iap2');
    case 'iAP1 General':
      return tags.includes('iAP1 General') || textHas(profile, 'iap1') || textHas(opcodeCommand, 'iap1');
    case 'Data':
      return tags.includes('Data') || protocol === 'L2CAP Payload';
    case 'GATT':
      return tags.includes('GATT') || textHas(profile, 'gatt') || protocol === 'ATT';
    case 'SMP':
      return tags.includes('SMP') || protocol === 'SMP' || textHas(profile, 'security');
    case 'HID':
      return tags.includes('HID') || protocol === 'HID' || textHas(profile, 'hid');
    case 'HSP':
      return tags.includes('HSP') || textHas(profile, 'hsp') || textHas(opcodeCommand, 'hsp');
    case 'SPP':
      return tags.includes('SPP') || textHas(profile, 'serial port') || textHas(opcodeCommand, 'serial');
    case 'L2CAP':
      return frame.typeCode === 2 && (tags.includes('L2CAP') || protocol === 'L2CAP' || !protocol);
    case 'SDP':
      return tags.includes('SDP') || protocol === 'SDP' || opcodeGroup === 'SDP';
    case 'ATT':
      return tags.includes('ATT') || protocol === 'ATT' || opcodeGroup === 'ATT';
    case 'RFCOMM':
      return tags.includes('RFCOMM') || protocol === 'RFCOMM' || opcodeGroup === 'RFCOMM';
    default:
      return (
        protocol === protocolTab ||
        opcodeGroup === protocolTab ||
        textHas(profile, protocolTab)
      );
  }
}

/** 按协议/Profile 标签页过滤帧（ComProbe 风格） */
export function filterFramesByProtocolTab(frames: HCIFrame[], protocolTab: string): HCIFrame[] {
  if (protocolTab === 'HCI UART') return frames;
  return frames.filter((f) => frameMatchesProtocolTab(f, protocolTab));
}

/** 按顶部 Filter 标签过滤帧 */
export function filterFrames(frames: HCIFrame[], filterTab: string): HCIFrame[] {
  switch (filterTab) {
    case 'HCI Commands':
      return frames.filter((f) => f.typeCode === 1);
    case 'HCI Events':
      return frames.filter((f) => f.typeCode === 4);
    case 'HCI Command/Event':
      return frames.filter((f) => f.typeCode === 1 || f.typeCode === 4);
    case 'ACL Data':
      return frames.filter((f) => f.typeCode === 2);
    case 'L2CAP / Profiles':
      return frames.filter(
        (f) =>
          f.typeCode === 2 &&
          Boolean(f.protocol && f.protocol !== 'L2CAP Payload'),
      );
    case 'Errors':
      return frames.filter(
        (f) =>
          f.status &&
          f.status.length > 0 &&
          !f.status.startsWith('Success') &&
          !f.status.startsWith('OCF:'),
      );
  }
  return frames;
}

export function findFirstInterestingFrameIndex(frames: HCIFrame[]): number {
  const cmd = frames.findIndex((f) => f.typeCode === 1);
  if (cmd >= 0) return cmd;
  const evt = frames.findIndex((f) => f.typeCode === 4);
  if (evt >= 0) return evt;
  return 0;
}
