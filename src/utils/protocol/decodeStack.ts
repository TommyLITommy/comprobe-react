import type { AclDecodeResult, DecodedLayer } from './types';
import { decodeL2capHeader } from './l2cap';
import { tryDecodeAtt } from './att';
import { tryDecodeSdp } from './sdp';
import { tryDecodeRfcomm } from './rfcomm';
import { tryDecodeAvctp } from './avctp';
import { tryDecodeAvdtp } from './avdtp';
import { tryDecodeSmp } from './smp';
import { tryDecodeHid } from './hid';
import { bytesToHex } from './bytes';

export interface ChannelDecodeHint {
  cid: number;
  psm?: number;
  protocol?: string;
  profile?: string;
  service?: string;
}

function applyLayerRange(layer: DecodedLayer, absStart: number, payloadLen: number): void {
  layer.byteStart = absStart;
  layer.byteEnd = absStart + payloadLen;
  if (layer.children) {
    for (const child of layer.children) {
      const rel = child.byteStart ?? 0;
      const relEnd = child.byteEnd ?? payloadLen;
      child.byteStart = absStart + rel;
      child.byteEnd = absStart + relEnd;
    }
  }
}

function wrapLayer(layer: DecodedLayer | null, absStart: number, payloadLen: number): DecodedLayer[] {
  if (!layer) return [];
  applyLayerRange(layer, absStart, payloadLen);
  return [layer];
}

export type AclDecodeOptions = {
  /** Dynamic L2CAP CIDs identified as SDP channels. */
  sdpChannelCids?: Set<number>;
  /** CID -> protocol/profile hints gathered from L2CAP signaling or heuristics. */
  channelInfoByCid?: Map<number, ChannelDecodeHint>;
};

function decodeByHint(payload: Uint8Array, cid: number, hint?: ChannelDecodeHint): DecodedLayer | null {
  const proto = hint?.protocol || '';
  const profile = hint?.profile || '';

  if (proto === 'SDP' || profile === 'SDP') return tryDecodeSdp(payload);
  if (proto === 'RFCOMM') return tryDecodeRfcomm(payload);
  if (proto === 'AVCTP' || proto === 'AVCTP Browsing' || profile.includes('AVRCP')) {
    return tryDecodeAvctp(payload, proto === 'AVCTP Browsing' || profile.includes('Browsing'));
  }
  if (proto === 'AVDTP' || profile.includes('A2DP')) return tryDecodeAvdtp(payload);
  if (proto === 'ATT' || proto === 'EATT' || profile.includes('GATT')) return tryDecodeAtt(payload, cid);
  if (proto === 'SMP' || profile.includes('SMP') || profile.includes('Security')) return tryDecodeSmp(payload);
  if (proto === 'HID' || profile.includes('HID')) return tryDecodeHid(payload);
  return null;
}

function fallbackLayerForHint(payload: Uint8Array, hint?: ChannelDecodeHint): DecodedLayer | null {
  if (!hint?.protocol && !hint?.profile) return null;

  const protocol = hint.protocol || hint.profile || 'L2CAP Payload';
  const profile = hint.profile || '';
  let name = protocol;
  let tab = protocol;

  if (protocol === 'AVDTP' || profile.includes('A2DP')) {
    name = 'AVDTP Media';
    tab = 'AVDTP Media';
  } else if (protocol === 'AVCTP Browsing' || profile.includes('Browsing')) {
    name = 'AVCTP Browsing';
    tab = 'AVRCP Browsing';
  } else if (protocol === 'AVCTP' || profile.includes('AVRCP')) {
    name = 'AVCTP Payload';
    tab = 'AVCTP';
  } else if (protocol === 'SDP') {
    name = 'SDP Payload';
    tab = 'SDP';
  } else if (protocol === 'RFCOMM') {
    name = 'RFCOMM Payload';
    tab = 'RFCOMM';
  }

  return {
    name,
    tab,
    color: tab === 'SDP' ? 'proto-sdp' : tab.startsWith('AVDTP') ? 'proto-avdtp' : tab.startsWith('AVCTP') || tab === 'AVRCP Browsing' ? 'proto-avctp' : 'text-gray-500',
    summary: `${payload.length} bytes${payload.length ? ' (payload/fragment)' : ''}`,
    fields: [
      {
        name: 'Payload',
        value: bytesToHex(payload, 32),
        byteStart: 0,
        byteLength: payload.length,
      },
    ],
  };
}

function decodeFixedChannel(payload: Uint8Array, cid: number): DecodedLayer | null {
  if (cid === 0x0004 || cid === 0x001f || cid === 0x0027) return tryDecodeAtt(payload, cid);
  if (cid === 0x0006) return tryDecodeSmp(payload);
  if (cid === 0x0011 || cid === 0x0013 || cid === 0x0015) return tryDecodeHid(payload);
  if (cid === 0x0017) return tryDecodeAvctp(payload);
  if (cid === 0x0019) return tryDecodeAvdtp(payload);
  if (cid === 0x001b) return tryDecodeAvctp(payload, true);
  return null;
}

/** Pick one best matching upper layer, avoiding ATT/SDP/RFCOMM false positives. */
function decodeUpperLayer(
  payload: Uint8Array,
  cid: number,
  absStart: number,
  options: AclDecodeOptions = {},
): DecodedLayer[] {
  if (cid === 0x0001 || cid === 0x0005) return [];

  const hint = options.channelInfoByCid?.get(cid);
  const hinted = decodeByHint(payload, cid, hint);
  if (hinted) return wrapLayer(hinted, absStart, payload.length);
  if (hint?.protocol || hint?.profile) {
    return wrapLayer(fallbackLayerForHint(payload, hint), absStart, payload.length);
  }

  if (options.sdpChannelCids?.has(cid)) {
    const sdp = tryDecodeSdp(payload);
    if (sdp) return wrapLayer(sdp, absStart, payload.length);
  }

  const fixed = decodeFixedChannel(payload, cid);
  if (fixed) return wrapLayer(fixed, absStart, payload.length);

  const attempts: Array<() => DecodedLayer | null> = [
    () => tryDecodeSdp(payload),
    () => tryDecodeAvctp(payload),
    () => tryDecodeAvdtp(payload),
    () => tryDecodeRfcomm(payload),
    () => tryDecodeAtt(payload, cid),
    () => tryDecodeSmp(payload),
    () => tryDecodeHid(payload),
  ];

  for (const attempt of attempts) {
    const layer = attempt();
    if (layer) return wrapLayer(layer, absStart, payload.length);
  }

  if (payload.length > 0) {
    const rawLayer: DecodedLayer = {
      name: 'L2CAP Payload',
      tab: 'Data',
      color: 'text-gray-500',
      summary: `${payload.length} bytes`,
      fields: [
        {
          name: 'Hex',
          value: bytesToHex(payload, 32),
          byteStart: 0,
          byteLength: payload.length,
        },
      ],
    };
    return wrapLayer(rawLayer, absStart, payload.length);
  }

  return [];
}

function profileFromLayer(layer: DecodedLayer | undefined, hint?: ChannelDecodeHint): string {
  if (!layer) return hint?.profile || '';
  if (hint?.profile && hint.profile !== 'RFCOMM Profiles') return hint.profile;
  if (layer.name === 'ATT') return 'GATT';
  if (layer.name === 'SMP') return 'Bluetooth Security';
  if (layer.name === 'SDP') return 'SDP';
  if (layer.name === 'HID') return 'HID';
  if (layer.name === 'AVDTP' || layer.name === 'AVDTP Media') return 'A2DP';
  if (layer.name === 'AVCTP Browsing' || layer.tab === 'AVRCP Browsing') return 'AVRCP Browsing';
  if (layer.name === 'AVCTP' && (layer.summary.includes('AVRCP') || layer.children?.some((c) => c.tab === 'AVRCP' || c.tab === 'AVRCP Browsing'))) {
    return 'AVRCP';
  }
  if (layer.name === 'RFCOMM') {
    const summary = layer.summary.toLowerCase();
    const payloadText = JSON.stringify(layer.children ?? []).toLowerCase();
    if (summary.includes('hands-free') || summary.includes('hfp') || payloadText.includes('at+brsf') || payloadText.includes('at+cind')) {
      return 'Hands-Free (HFP)';
    }
    if (summary.includes('headset') || summary.includes('hsp') || payloadText.includes('at+ckpd')) return 'Headset (HSP)';
    if (summary.includes('serial')) return 'Serial Port Profile (SPP)';
    return hint?.profile || 'RFCOMM';
  }
  return hint?.profile || '';
}

/** ComProbe-style Type summary: protocol name or command name. */
function aclTypeSummary(l2cap: DecodedLayer, upper?: DecodedLayer): string {
  if (!upper) return l2cap.children?.[0]?.summary || l2cap.summary || l2cap.name;
  if (upper.name === 'RFCOMM') return upper.summary;
  if (upper.summary && upper.summary !== upper.name) return upper.summary;
  return upper.name;
}

/** Decode an HCI ACL packet including the H4 byte. */
export function decodeAclPayload(data: Uint8Array, options: AclDecodeOptions = {}): AclDecodeResult {
  const empty: AclDecodeResult = {
    hciPayloadLen: 0,
    layers: [],
    topProtocol: '',
    profile: '',
    summary: '',
  };

  if (data.length < 5) return empty;

  const hciPayloadLen = data[3] | (data[4] << 8);
  const l2capData = data.slice(5);
  if (l2capData.length < 4) {
    return { ...empty, hciPayloadLen, summary: 'ACL (no L2CAP)' };
  }

  const l2capBase = 5;
  const l2 = decodeL2capHeader(l2capData);
  if (!l2) return { ...empty, hciPayloadLen, summary: 'ACL' };

  const l2capTotal = Math.min(l2capData.length, 4 + l2.inner.length);
  applyLayerRange(l2.layer, l2capBase, l2capTotal);
  l2.layer.fields[0].byteStart = 0;
  l2.layer.fields[0].byteLength = 2;
  l2.layer.fields[1].byteStart = 2;
  l2.layer.fields[1].byteLength = 2;
  if (l2.layer.children?.[0]) {
    const sig = l2.layer.children[0];
    sig.byteStart = l2capBase + 4;
    sig.byteEnd = l2capBase + 4 + l2.inner.length;
  }

  const layers: DecodedLayer[] = [l2.layer];
  const upperBase = l2capBase + 4;
  const upper = decodeUpperLayer(l2.inner, l2.cid, upperBase, options);
  layers.push(...upper);

  const hint = options.channelInfoByCid?.get(l2.cid);
  const topLayer = upper[0] ?? l2.layer.children?.[0];
  const top = topLayer?.name || hint?.protocol || l2.layer.name;
  const profile = profileFromLayer(topLayer, hint);
  const summary = aclTypeSummary(l2.layer, topLayer);

  return {
    hciPayloadLen,
    l2cap: {
      pduLen: l2capData[0] | (l2capData[1] << 8),
      cid: l2.cid,
      cidName: hint?.service || l2.layer.summary,
    },
    layers,
    topProtocol: top,
    profile,
    summary,
  };
}

function addLayerTags(layer: DecodedLayer, tags: Set<string>): void {
  tags.add(layer.tab);
  if (layer.name === 'AVDTP' || layer.name === 'AVDTP Signaling' || layer.tab === 'AVDTP Signaling') {
    tags.add('AVDTP');
    tags.add('AVDTP Signaling');
  }
  if (layer.name === 'AVDTP Media' || layer.tab === 'AVDTP Media') {
    tags.add('AVDTP');
    tags.add('AVDTP Media');
    tags.add('A2DP');
  }
  if (layer.name === 'AVRCP' || layer.tab === 'AVRCP') tags.add('AVRCP');
  if (layer.name === 'AVRCP Browsing' || layer.tab === 'AVRCP Browsing') {
    tags.add('AVRCP');
    tags.add('AVRCP Browsing');
  }
  if (layer.name === 'ATT' || layer.tab === 'ATT') tags.add('GATT');
  if (layer.name === 'SMP' || layer.tab === 'SMP') tags.add('SMP');
  if (layer.name === 'LE L2CAP Signaling') tags.add('LE Signaling');
  if (layer.name === 'HID' || layer.tab === 'HID') tags.add('HID');
  layer.children?.forEach((c) => addLayerTags(c, tags));
}

/** Build frame tags for Protocol/Profile tabs. */
export function collectProtocolTags(typeCode: number, decoded?: AclDecodeResult | null): string[] {
  const tags = new Set<string>(['HCI UART']);

  if (typeCode === 1 || typeCode === 4) {
    tags.add('HCI');
    return [...tags];
  }

  if (typeCode === 3) {
    tags.add('HCI');
    tags.add('HCI SCO/eSCO');
    return [...tags];
  }

  if (typeCode !== 2) return [...tags];

  tags.add('HCI');
  tags.add('L2CAP');

  if (!decoded) return [...tags];

  if (decoded.layers.length === 0) {
    if (!decoded.summary.includes('no L2CAP')) tags.add('Data');
    return [...tags];
  }

  for (const layer of decoded.layers) {
    addLayerTags(layer, tags);
    if (layer.name === 'RFCOMM') {
      tags.add('RFCOMM');
      if (/\bHFP\b|Hands-Free/i.test(layer.summary)) tags.add('Hands-Free');
      if (/Serial Port/i.test(layer.summary)) tags.add('SPP');
    }
  }

  if (decoded.profile) {
    const p = decoded.profile.toLowerCase();
    if (p.includes('avrcp')) tags.add('AVRCP');
    if (p.includes('browsing')) tags.add('AVRCP Browsing');
    if (p.includes('hfp') || p.includes('hands-free')) tags.add('Hands-Free');
    if (p.includes('hsp')) tags.add('HSP');
    if (p.includes('spp') || p.includes('serial port')) tags.add('SPP');
    if (p.includes('a2dp')) {
      tags.add('A2DP');
      tags.add('AVDTP');
    }
    if (p.includes('gatt')) tags.add('GATT');
    if (p.includes('hid')) tags.add('HID');
    if (p.includes('security') || p.includes('smp')) tags.add('SMP');
    if (p.includes('iap2')) tags.add('iAP2');
    else if (p.includes('iap')) tags.add('iAP');
    if (p.includes('iap1')) tags.add('iAP1 General');
  }

  if (decoded.layers.some((l) => l.tab === 'Data' || l.name === 'L2CAP Payload')) {
    tags.add('Data');
  }

  return [...tags];
}
