export type KnownProtocol =
  | 'SDP'
  | 'RFCOMM'
  | 'AVCTP'
  | 'AVCTP Browsing'
  | 'AVDTP'
  | 'ATT'
  | 'SMP'
  | 'HID'
  | 'Data';

export interface PsmInfo {
  psm: number;
  protocol: KnownProtocol;
  profile: string;
  label: string;
}

export const L2CAP_PSM_INFO: Record<number, PsmInfo> = {
  0x0001: { psm: 0x0001, protocol: 'SDP', profile: 'SDP', label: 'SDP' },
  0x0003: { psm: 0x0003, protocol: 'RFCOMM', profile: 'RFCOMM Profiles', label: 'RFCOMM' },
  0x0005: { psm: 0x0005, protocol: 'Data', profile: 'TCS BIN', label: 'TCS BIN' },
  0x0007: { psm: 0x0007, protocol: 'Data', profile: 'TCS BIN Cordless', label: 'TCS BIN Cordless' },
  0x0011: { psm: 0x0011, protocol: 'Data', profile: 'Object Push / FTP', label: 'OBEX' },
  0x0013: { psm: 0x0013, protocol: 'Data', profile: 'BIP', label: 'BIP' },
  0x0015: { psm: 0x0015, protocol: 'HID', profile: 'HID Control', label: 'HID Control' },
  0x0017: { psm: 0x0017, protocol: 'AVCTP', profile: 'AVRCP / HID Interrupt', label: 'AVCTP / HID Interrupt' },
  0x0019: { psm: 0x0019, protocol: 'AVDTP', profile: 'A2DP', label: 'AVDTP' },
  0x001b: { psm: 0x001b, protocol: 'AVCTP Browsing', profile: 'AVRCP Browsing', label: 'AVCTP Browsing' },
  0x001d: { psm: 0x001d, protocol: 'Data', profile: 'UDI C-Plane', label: 'UDI C-Plane' },
  0x001f: { psm: 0x001f, protocol: 'Data', profile: 'UDI ME-Plane', label: 'UDI ME-Plane' },
  0x0101: { psm: 0x0101, protocol: 'SMP', profile: 'SMP BR/EDR', label: 'SMP BR/EDR' },
};

export function psmInfo(psm: number): PsmInfo | undefined {
  return L2CAP_PSM_INFO[psm];
}

export function psmName(psm: number): string {
  return L2CAP_PSM_INFO[psm]?.label || 'Unknown';
}
