import type { DecodedLayer } from './types';
import { hex16, hex8 } from './bytes';
import { tryDecodeAvrcp } from './avrcp';

const AVCTP_PKT: Record<number, string> = {
  0: 'Command',
  1: 'Response',
  2: 'Reject',
  3: 'Not Understood',
};

const BT_PROFILES: Record<number, string> = {
  0x1108: 'HID',
  0x110a: 'A2DP Source',
  0x110b: 'A2DP Sink',
  0x110c: 'AVRCP Target',
  0x110e: 'AVRCP Controller',
  0x1112: 'HSP HS',
  0x111f: 'HFP AG',
  0x1130: 'PBAP PSE',
  0x1200: 'PnP Information',
};

export function tryDecodeAvctp(payload: Uint8Array, browsing = false): DecodedLayer | null {
  if (payload.length < 3) return null;

  const hdr = payload[0];
  const pktType = (hdr >> 2) & 0x03;
  const cr = (hdr >> 1) & 0x01;
  const ipid = hdr & 0x01;
  const label = (hdr >> 4) & 0x0f;
  const pktName = AVCTP_PKT[pktType];
  if (pktName === undefined) return null;

  const pid = (payload[1] << 8) | payload[2];
  const profileName = BT_PROFILES[pid] || '';
  const isAvrcp = pid === 0x110c || pid === 0x110e;

  const fields = [
    { name: 'Transaction Label', value: String(label) },
    { name: 'Packet Type', value: pktName },
    { name: 'C/R', value: cr ? 'Response' : 'Command' },
    { name: 'IPID', value: ipid ? 'Invalid PID' : 'Valid' },
    { name: 'Profile ID', value: hex16(pid) },
  ];
  if (profileName) fields.push({ name: 'Profile', value: profileName });

  const children: DecodedLayer[] = [];
  if (payload.length > 3) {
    const avcPayload = payload.slice(3);
    const avrcp = isAvrcp ? tryDecodeAvrcp(avcPayload) : null;
    if (avrcp) {
      if (browsing) {
        avrcp.name = 'AVRCP Browsing';
        avrcp.tab = 'AVRCP Browsing';
      }
      children.push(avrcp);
    } else {
      children.push({
        name: isAvrcp ? (browsing ? 'AVRCP Browsing' : 'AVRCP') : 'AVCTP Payload',
        tab: isAvrcp ? (browsing ? 'AVRCP Browsing' : 'AVRCP') : 'AVCTP',
        color: isAvrcp ? 'proto-avrcp' : 'proto-avctp',
        summary: `${avcPayload.length} bytes`,
        fields: [
          {
            name: 'PDU',
            value: avcPayload.length > 0 ? hex8(avcPayload[0]) : '',
          },
        ],
      });
    }
  }

  return {
    name: browsing ? 'AVCTP Browsing' : 'AVCTP',
    tab: browsing ? 'AVRCP Browsing' : 'AVCTP',
    color: 'proto-avctp',
    summary: `${pktName} - ${profileName || `PID ${hex16(pid)}`}`,
    fields,
    children: children.length ? children : undefined,
  };
}
