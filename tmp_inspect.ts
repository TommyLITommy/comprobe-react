import { readFileSync } from 'fs';
import { parseFile } from './src/utils/parsers';
import { extractProfileTableFields, profileTableMode } from './src/utils/profileTable';
import { filterFramesByProtocolTab } from './src/utils/frameFilters';

const data = new Uint8Array(readFileSync('2026-05-04-01-45-26-749-COM14.cfa'));
const parsed = parseFile(data, '2026-05-04-01-45-26-749-COM14.cfa');
const tabs = ['AVRCP', 'Hands-Free', 'AVDTP Signaling', 'ATT', 'GATT'];
const profileRows = Object.fromEntries(
  tabs.map((tab) => {
    const mode = profileTableMode(tab);
    const rows = filterFramesByProtocolTab(parsed.frames, tab)
      .slice(0, 12)
      .map((f) => ({
        id: f.id,
        direction: f.direction,
        protocol: f.protocol,
        profile: f.profile,
        data: Array.from(f.data.slice(0, 48)).map((b) => b.toString(16).padStart(2, '0')).join(' '),
        fields: extractProfileTableFields(f, mode),
      }));
    return [tab, rows];
  }),
);
const interesting = parsed.frames.filter((f) =>
  ['SDP', 'AVCTP', 'AVDTP', 'RFCOMM', 'ATT', 'SMP', 'HID'].includes(f.protocol || '') ||
  /AVRCP|Hands-Free|HFP|SDP|RFCOMM/.test(f.profile || f.opcodeCommand || ''),
);
console.log(JSON.stringify({
  format: parsed.format,
  source: parsed.parseSource,
  total: parsed.frames.length,
  profileRows,
  protocols: parsed.frames.reduce<Record<string, number>>((acc, f) => {
    const key = `${f.protocol || f.opcodeGroup || 'unknown'}|${f.profile || ''}`;
    acc[key] = (acc[key] || 0) + 1;
    return acc;
  }, {}),
  interesting: interesting.slice(0, 80).map((f) => ({
    id: f.id,
    type: f.type,
    direction: f.direction,
    opcodeGroup: f.opcodeGroup,
    cmd: f.opcodeCommand,
    status: f.status,
    protocol: f.protocol,
    profile: f.profile,
    cid: f.opcode,
    channel: f.l2capChannel,
    tags: f.protocolTags,
    data: Array.from(f.data.slice(0, 32)).map((b) => b.toString(16).padStart(2, '0')).join(' '),
  })),
}, null, 2));
