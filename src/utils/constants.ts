// ==================== HCI 常量定义 ====================

export const BTSNOOP_MAGIC = new Uint8Array([0x62, 0x74, 0x73, 0x6e, 0x6f, 0x6f, 0x70, 0x00]);
export const BTSNOOP_VERSION = 1;

export interface HCITypeInfo {
  name: string;
  color: string;
  direction: string;
}

export const HCI_TYPES: Record<number, HCITypeInfo> = {
  1: { name: 'Command', color: '#0066cc', direction: 'Host -> Controller' },
  2: { name: 'ACL Data', color: '#009900', direction: 'Bidirectional' },
  3: { name: 'SCO Data', color: '#cc6600', direction: 'Bidirectional' },
  4: { name: 'Event', color: '#9900cc', direction: 'Controller -> Host' },
};

export const L2CAP_CHANNELS: Record<number, string> = {
  0x0001: 'Signaling',
  0x0002: 'Connectionless',
  0x0003: 'AMP Manager',
  0x0004: 'ATT',
  0x0005: 'LE Signaling',
  0x0006: 'Security Manager',
};

export const DEFAULT_FRAME_DATA = [
  468, 479, 506, 502, 487, 466, 509, 511, 473, 476, 495, 503, 487, 504, 498,
  495, 509, 469, 491, 0, 483, 491, 469,
];

export const MENU_ITEMS = {
  file: [
    { label: 'New', icon: '📄', shortcut: 'Ctrl+N' },
    { label: 'Open...', icon: '📂', shortcut: 'Ctrl+O' },
    { label: 'Open Recent' },
    { separator: true },
    { label: 'Save', icon: '💾', shortcut: 'Ctrl+S' },
    { label: 'Save As...', shortcut: 'Ctrl+Shift+S' },
    { separator: true },
    { label: 'Import Capture...', icon: '📥' },
    { label: 'Export', icon: '📤' },
    { separator: true },
    { label: 'Print...', icon: '🖨️', shortcut: 'Ctrl+P' },
    { separator: true },
    { label: 'Exit', icon: '🚪' },
  ],
  edit: [
    { label: 'Undo', icon: '↩️', shortcut: 'Ctrl+Z' },
    { label: 'Redo', icon: '↪️', shortcut: 'Ctrl+Y' },
    { separator: true },
    { label: 'Cut', icon: '✂️', shortcut: 'Ctrl+X' },
    { label: 'Copy', icon: '📋', shortcut: 'Ctrl+C' },
    { label: 'Paste', icon: '📌', shortcut: 'Ctrl+V' },
    { label: 'Delete', icon: '🗑️', shortcut: 'Del' },
    { separator: true },
    { label: 'Find...', icon: '🔍', shortcut: 'Ctrl+F' },
    { label: 'Find Next', shortcut: 'F3' },
    { label: 'Replace...', shortcut: 'Ctrl+H' },
    { separator: true },
    { label: 'Select All', shortcut: 'Ctrl+A' },
    { label: 'Preferences...', icon: '⚙️' },
  ],
  view: [
    { label: 'Toolbar', icon: '☑️' },
    { label: 'Status Bar', icon: '☑️' },
    { separator: true },
    { label: 'Protocol Tree', icon: '🌳' },
    { label: 'Frame List', icon: '📋' },
    { label: 'Frame Details', icon: '📄' },
    { label: 'Hex Dump', icon: '🔢' },
    { separator: true },
    { label: 'Zoom In', icon: '🔍+', shortcut: 'Ctrl++' },
    { label: 'Zoom Out', icon: '🔍-', shortcut: 'Ctrl+-' },
    { label: 'Reset Zoom', shortcut: 'Ctrl+0' },
  ],
  format: [
    { label: 'Time Display Format', icon: '⏱️' },
    { label: 'Name Resolution' },
    { separator: true },
    { label: 'Packet Bytes' },
    { label: 'Expand All', icon: '📂' },
    { label: 'Collapse All', icon: '📁' },
  ],
  filter: [
    { label: 'Display Filters...', icon: '🔧' },
    { label: 'Capture Filters...', icon: '🔧' },
    { separator: true },
    { label: 'Apply as Filter' },
    { label: 'Prepare a Filter' },
    { separator: true },
    { label: 'Enable All Protocols', icon: '✅' },
    { label: 'Disable All Protocols', icon: '❌' },
  ],
  bookmarks: [
    { label: 'Toggle Bookmark', icon: '🔖', shortcut: 'Ctrl+B' },
    { label: 'Next Bookmark', icon: '⬇️' },
    { label: 'Previous Bookmark', icon: '⬆️' },
    { separator: true },
    { label: 'Clear All Bookmarks', icon: '🗑️' },
    { label: 'Bookmark List', icon: '📑' },
  ],
  options: [
    { label: 'Capture Options...', icon: '⚙️' },
    { label: 'Protocol Preferences', icon: '🔧' },
    { separator: true },
    { label: 'Decryption Keys...', icon: '🔑' },
    { label: 'User Profiles', icon: '👤' },
    { separator: true },
    { label: 'Auto-traverse Settings', icon: '🔄' },
  ],
  window: [
    { label: 'New Window', icon: '🪟' },
    { label: 'Cascade' },
    { label: 'Tile Horizontally' },
    { label: 'Tile Vertically' },
    { separator: true },
    { label: 'Close All', icon: '❌' },
  ],
  help: [
    { label: 'Contents', icon: '📖', shortcut: 'F1' },
    { label: 'Search', icon: '🔍' },
    { separator: true },
    { label: 'Check for Updates', icon: '🔄' },
    { label: 'About ComProbe', icon: 'ℹ️' },
  ],
} as const;

/** 与 ComProbe Protocol Analysis System 一致的协议/Profile 标签顺序 */
export const PROTOCOL_TABS = [
  'HCI UART',
  'HCI',
  'L2CAP',
  'SDP',
  'RFCOMM',
  'AVCTP',
  'AVDTP',
  'AVDTP Signaling',
  'AVDTP Media',
  'Hands-Free',
  'HSP',
  'SPP',
  'AVRCP',
  'AVRCP Browsing',
  'A2DP',
  'ATT',
  'GATT',
  'SMP',
  'HID',
  'iAP',
  'iAP2',
  'HCI SCO/eSCO',
  'iAP1 General',
  'Data',
] as const;

export const FILTER_TABS = [
  'Unfiltered',
  'HCI Command/Event',
  'HCI Commands',
  'HCI Events',
  'ACL Data',
  'L2CAP / Profiles',
  'Errors',
] as const;
