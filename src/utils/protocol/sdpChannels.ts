import type { HCIFrame } from '@/types';
import { collectProtocolTags, decodeAclPayload, type ChannelDecodeHint } from './decodeStack';
import { looksLikeSdpPdu } from './sdp';
import { psmInfo, psmName } from './profiles';
import { hex16, u16le } from './bytes';

const FIXED_CHANNELS: Record<number, Omit<ChannelDecodeHint, 'cid'>> = {
  0x0001: { protocol: 'L2CAP Signaling', service: 'L2CAP Signaling' },
  0x0004: { protocol: 'ATT', profile: 'GATT', service: 'ATT' },
  0x0005: { protocol: 'LE L2CAP Signaling', service: 'LE L2CAP Signaling' },
  0x0006: { protocol: 'SMP', profile: 'Bluetooth Security', service: 'Security Manager (SMP)' },
  0x0011: { protocol: 'HID', profile: 'HID', service: 'HID Control' },
  0x0013: { protocol: 'HID', profile: 'HID', service: 'HID Interrupt' },
  0x0017: { protocol: 'AVCTP', profile: 'AVRCP', service: 'AVCTP' },
  0x0019: { protocol: 'AVDTP', profile: 'A2DP', service: 'AVDTP' },
  0x001b: { protocol: 'AVCTP Browsing', profile: 'AVRCP Browsing', service: 'AVCTP Browsing' },
  0x0027: { protocol: 'ATT', profile: 'GATT', service: 'EATT' },
};

function createBaseContext(): Map<number, ChannelDecodeHint> {
  const context = new Map<number, ChannelDecodeHint>();
  for (const [cid, info] of Object.entries(FIXED_CHANNELS)) {
    context.set(Number(cid), { cid: Number(cid), ...info });
  }
  return context;
}

function frameConnHandle(frame: HCIFrame): number | null {
  if (frame.typeCode !== 2 || !frame.data || frame.data.length < 3) return null;
  return (frame.data[1] | (frame.data[2] << 8)) & 0x0fff;
}

type Endpoint = 'local' | 'remote';

interface PerEndpointContext {
  local: Map<number, ChannelDecodeHint>;
  remote: Map<number, ChannelDecodeHint>;
}

function createPerEndpointContext(): PerEndpointContext {
  return {
    local: createBaseContext(),
    remote: createBaseContext(),
  };
}

function recordProfileForCid(context: PerEndpointContext, cid: number, profile: string): void {
  if (!profile || profile === 'RFCOMM Profiles') return;
  for (const endpoint of [context.local, context.remote]) {
    const hint = endpoint.get(cid);
    if (hint) setHint(endpoint, { ...hint, profile });
  }
}

function destinationEndpoint(frame: HCIFrame): Endpoint {
  return frame.direction === 'Host -> Controller' ? 'remote' : 'local';
}

function sourceEndpoint(frame: HCIFrame): Endpoint {
  return destinationEndpoint(frame) === 'local' ? 'remote' : 'local';
}

function removeCidFromBoth(context: PerEndpointContext, cid: number): void {
  removeCid(context.local, cid);
  removeCid(context.remote, cid);
}

function promoteRfcommProfile(context: PerEndpointContext, profile: string): void {
  for (const endpoint of [context.local, context.remote]) {
    for (const hint of endpoint.values()) {
      if (hint.protocol === 'RFCOMM') {
        setHint(endpoint, { ...hint, profile });
      }
    }
  }
}

function hintFromPsm(cid: number, psm: number): ChannelDecodeHint {
  const info = psmInfo(psm);
  return {
    cid,
    psm,
    protocol: info?.protocol || 'Data',
    profile: info?.profile,
    service: info ? `${info.label} (${hex16(psm)})` : `PSM ${hex16(psm)} (${psmName(psm)})`,
  };
}

/** Read L2CAP Channel ID from an HCI ACL packet including H4 byte. */
export function getL2capCidFromHci(data: Uint8Array): number | undefined {
  if (!data || data.length < 9 || data[0] !== 2) return undefined;
  return data[7] | (data[8] << 8);
}

function getL2capInner(data: Uint8Array): Uint8Array | null {
  if (!data || data.length < 9 || data[0] !== 2) return null;
  return data.slice(9);
}

function setHint(context: Map<number, ChannelDecodeHint>, hint: ChannelDecodeHint): void {
  const existing = context.get(hint.cid);
  context.set(hint.cid, {
    ...existing,
    ...hint,
    protocol: hint.protocol || existing?.protocol,
    profile: hint.profile || existing?.profile,
    service: hint.service || existing?.service,
  });
}

function removeCid(context: Map<number, ChannelDecodeHint>, cid: number): void {
  if (cid >= 0x0040) context.delete(cid);
}

function updateContextFromFrame(context: Map<number, ChannelDecodeHint>, frame: HCIFrame): void {
  if (frame.typeCode !== 2 || !frame.data) return;
  const cid = getL2capCidFromHci(frame.data);
  const inner = getL2capInner(frame.data);
  if (cid === undefined || !inner) return;

  if (cid >= 0x0040 && looksLikeSdpPdu(inner) && inner[0] === 0x02) {
    setHint(context, { cid, protocol: 'SDP', profile: 'SDP', service: 'SDP' });
  }

  if (cid !== 0x0001 && cid !== 0x0005) return;
  if (inner.length < 4) return;

  const code = inner[0];
  const paramLen = u16le(inner, 2);
  const params = inner.slice(4, 4 + paramLen);

  if ((code === 0x02 || code === 0x0c) && params.length >= 4) {
    const psm = u16le(params, 0);
    const scid = u16le(params, 2);
    setHint(context, hintFromPsm(scid, psm));
  } else if ((code === 0x03 || code === 0x0d) && params.length >= 8) {
    const dcid = u16le(params, 0);
    const scid = u16le(params, 2);
    const result = u16le(params, 4);
    const dcidHint = context.get(dcid);
    if (result === 0x0000 && dcidHint?.psm !== undefined) {
      setHint(context, hintFromPsm(scid, dcidHint.psm));
    }
  } else if ((code === 0x06 || code === 0x07) && params.length >= 4) {
    removeCid(context, u16le(params, 0));
    removeCid(context, u16le(params, 2));
  } else if (cid === 0x0005 && code === 0x14 && params.length >= 10) {
    const psm = u16le(params, 0);
    const scid = u16le(params, 2);
    setHint(context, hintFromPsm(scid, psm));
  } else if (cid === 0x0005 && code === 0x15 && params.length >= 10) {
    const dcid = u16le(params, 0);
    const result = u16le(params, 8);
    if (result === 0x0000) {
      for (const hint of context.values()) {
        if (hint.psm !== undefined) {
          setHint(context, hintFromPsm(dcid, hint.psm));
          break;
        }
      }
    }
  }
}

function updateDirectionalContextFromFrame(context: PerEndpointContext, frame: HCIFrame): void {
  if (frame.typeCode !== 2 || !frame.data) return;
  const cid = getL2capCidFromHci(frame.data);
  const inner = getL2capInner(frame.data);
  if (cid === undefined || !inner) return;

  const dest = destinationEndpoint(frame);
  const src = sourceEndpoint(frame);

    if (cid >= 0x0040 && looksLikeSdpPdu(inner) && inner[0] === 0x02) {
      setHint(context[dest], { cid, protocol: 'SDP', profile: 'SDP', service: 'SDP' });
    }

  if (cid !== 0x0001 && cid !== 0x0005) return;
  if (inner.length < 4) return;

  const code = inner[0];
  const paramLen = u16le(inner, 2);
  const params = inner.slice(4, 4 + paramLen);

  if ((code === 0x02 || code === 0x0c) && params.length >= 4) {
    const psm = u16le(params, 0);
    const scid = u16le(params, 2);
    setHint(context[src], hintFromPsm(scid, psm));
  } else if ((code === 0x03 || code === 0x0d) && params.length >= 8) {
    const dcid = u16le(params, 0);
    const scid = u16le(params, 2);
    const result = u16le(params, 4);
    const psm = context[dest].get(scid)?.psm ?? context[src].get(dcid)?.psm;
    if (result === 0x0000 && psm !== undefined) {
      setHint(context[src], hintFromPsm(dcid, psm));
      setHint(context[dest], hintFromPsm(scid, psm));
      if (psm === 0x0017 || psm === 0x0019 || psm === 0x001b) {
        const profile = psm === 0x0017 ? 'AVRCP / HID Interrupt' : psm === 0x0019 ? 'A2DP' : 'AVRCP Browsing';
        recordProfileForCid(context, dcid, profile);
        recordProfileForCid(context, scid, profile);
      }
    }
  } else if ((code === 0x06 || code === 0x07) && params.length >= 4) {
    removeCidFromBoth(context, u16le(params, 0));
    removeCidFromBoth(context, u16le(params, 2));
  } else if (cid === 0x0005 && code === 0x14 && params.length >= 10) {
    const psm = u16le(params, 0);
    const scid = u16le(params, 2);
    setHint(context[src], hintFromPsm(scid, psm));
  } else if (cid === 0x0005 && code === 0x15 && params.length >= 10) {
    const dcid = u16le(params, 0);
    const result = u16le(params, 8);
    if (result === 0x0000) {
      for (const hint of context[dest].values()) {
        if (hint.psm !== undefined) {
          setHint(context[src], hintFromPsm(dcid, hint.psm));
          break;
        }
      }
    }
  }
}

export function collectChannelContext(frames: HCIFrame[]): Map<number, ChannelDecodeHint> {
  const context = createBaseContext();

  for (const frame of frames) {
    updateContextFromFrame(context, frame);
  }

  return context;
}

/** Scan L2CAP signaling and payloads, collecting dynamic SDP CIDs. */
export function collectSdpChannelCids(frames: HCIFrame[]): Set<number> {
  const context = collectChannelContext(frames);
  const sdpCids = new Set<number>();
  for (const [cid, hint] of context) {
    if (hint.protocol === 'SDP' || hint.profile === 'SDP') sdpCids.add(cid);
  }
  return sdpCids;
}

function pbfText(pbFlag: number): string {
  return pbFlag === 0 ? 'First' : pbFlag === 1 ? 'Continuing' : pbFlag === 2 ? 'First+Auto' : 'Complete';
}

/** Apply L2CAP signaling context to all ACL frames and refresh protocol/profile columns. */
export function applyProtocolContext(frames: HCIFrame[]): HCIFrame[] {
  const contextsByHandle = new Map<number, PerEndpointContext>();

  return frames.map((frame) => {
    if (frame.typeCode !== 2 || !frame.data || frame.data.length < 5) return frame;

    const connHandle = frameConnHandle(frame);
    let endpointContext = connHandle === null ? createPerEndpointContext() : contextsByHandle.get(connHandle);
    if (!endpointContext) {
      endpointContext = createPerEndpointContext();
      if (connHandle !== null) {
        contextsByHandle.set(connHandle, endpointContext);
      }
    }
    const dest = destinationEndpoint(frame);
    const channelInfoByCid = endpointContext[dest];

    const cid = getL2capCidFromHci(frame.data);
    const inner = getL2capInner(frame.data);
    const transientInfo = new Map(channelInfoByCid);
    const existingHint = cid !== undefined ? channelInfoByCid.get(cid) : undefined;
    if (
      cid !== undefined &&
      cid >= 0x0040 &&
      inner &&
      looksLikeSdpPdu(inner) &&
      inner[0] === 0x02 &&
      (!existingHint?.protocol || existingHint.protocol === 'Data') &&
      existingHint?.protocol !== 'AVDTP' &&
      existingHint?.profile !== 'A2DP'
    ) {
      transientInfo.set(cid, { cid, protocol: 'SDP', profile: 'SDP', service: 'SDP' });
    }
    const sdpChannelCids = new Set<number>();
    for (const [knownCid, hint] of transientInfo) {
      if (hint.protocol === 'SDP' || hint.profile === 'SDP') sdpChannelCids.add(knownCid);
    }

    const decoded = decodeAclPayload(frame.data, { channelInfoByCid: transientInfo, sdpChannelCids });
    const handleRaw = frame.data[1] | (frame.data[2] << 8);
    const frameHandle = handleRaw & 0x0fff;
    const pbFlag = (handleRaw >> 12) & 0x03;

    const enriched = {
      ...frame,
      opcode: decoded.l2cap ? hex16(decoded.l2cap.cid) : frame.opcode,
      opcodeGroup: decoded.topProtocol || frame.opcodeGroup,
      opcodeCommand: decoded.summary || frame.opcodeCommand,
      event: decoded.profile || frame.event,
      status: decoded.l2cap ? `PDU ${decoded.l2cap.pduLen} B` : frame.status,
      handle: hex16(frameHandle),
      pbf: pbfText(pbFlag),
      protocol: decoded.topProtocol || frame.protocol,
      profile: decoded.profile || frame.profile,
      l2capChannel: decoded.l2cap?.cidName || frame.l2capChannel,
      protocolTags: collectProtocolTags(2, decoded),
    };

    if (cid !== undefined && decoded.topProtocol === 'RFCOMM' && decoded.profile && decoded.profile !== 'RFCOMM Profiles') {
      setHint(channelInfoByCid, {
        cid,
        protocol: 'RFCOMM',
        profile: decoded.profile,
        service: channelInfoByCid.get(cid)?.service || enriched.l2capChannel || 'RFCOMM',
      });
      promoteRfcommProfile(endpointContext, decoded.profile);
    }

    updateDirectionalContextFromFrame(endpointContext, frame);
    return enriched;
  });
}

export function applySdpChannelContext(frames: HCIFrame[]): HCIFrame[] {
  return applyProtocolContext(frames);
}
