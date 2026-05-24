import type { TreeNode } from '@/types';

const TAB_ROOT_LABELS: Record<string, string[]> = {
  'HCI UART': ['HCI UART:'],
  HCI: ['HCI UART:', 'HCI:'],
  L2CAP: ['HCI UART:', 'HCI:', 'L2CAP:'],
  SDP: ['HCI UART:', 'HCI:', 'L2CAP:', 'SDP:'],
  RFCOMM: ['HCI UART:', 'HCI:', 'L2CAP:', 'RFCOMM:'],
  AVCTP: ['HCI UART:', 'HCI:', 'L2CAP:', 'AVCTP:'],
  AVDTP: ['HCI UART:', 'HCI:', 'L2CAP:', 'AVDTP:'],
  'AVDTP Signaling': ['HCI UART:', 'HCI:', 'L2CAP:', 'AVDTP:', 'AVDTP Signaling:'],
  'AVDTP Media': ['HCI UART:', 'HCI:', 'L2CAP:', 'AVDTP:'],
  'Hands-Free': ['HCI UART:', 'HCI:', 'L2CAP:', 'RFCOMM:'],
  HSP: ['HCI UART:', 'HCI:', 'L2CAP:', 'RFCOMM:'],
  SPP: ['HCI UART:', 'HCI:', 'L2CAP:', 'RFCOMM:'],
  AVRCP: ['HCI UART:', 'HCI:', 'L2CAP:', 'AVCTP:', 'AVRCP:'],
  'AVRCP Browsing': ['HCI UART:', 'HCI:', 'L2CAP:', 'AVCTP:', 'AVRCP Browsing:'],
  A2DP: ['HCI UART:', 'HCI:', 'L2CAP:', 'AVDTP:', 'AVCTP:'],
  ATT: ['HCI UART:', 'HCI:', 'L2CAP:', 'ATT:'],
  GATT: ['HCI UART:', 'HCI:', 'L2CAP:', 'ATT:'],
  SMP: ['HCI UART:', 'HCI:', 'L2CAP:'],
  HID: ['HCI UART:', 'HCI:', 'L2CAP:', 'HID:'],
  iAP: ['HCI UART:', 'HCI:', 'L2CAP:'],
  iAP2: ['HCI UART:', 'HCI:', 'L2CAP:'],
  'HCI SCO/eSCO': ['HCI UART:', 'HCI:'],
  'iAP1 General': ['HCI UART:', 'HCI:', 'L2CAP:'],
  Data: ['HCI UART:', 'HCI:', 'L2CAP:', 'L2CAP Payload:'],
};

function nodeMatchesTab(node: TreeNode, tab: string): boolean {
  const prefixes = TAB_ROOT_LABELS[tab];
  if (!prefixes) return true;
  return prefixes.some((p) => node.label.startsWith(p));
}

function filterNode(node: TreeNode, tab: string): TreeNode | null {
  if (tab === 'Unfiltered' || !TAB_ROOT_LABELS[tab]) return node;

  if (!node.children?.length) {
    return nodeMatchesTab(node, tab) ? node : null;
  }

  const kids = node.children
    .map((c) => filterNode(c, tab))
    .filter((c): c is TreeNode => c !== null);

  if (kids.length > 0 || nodeMatchesTab(node, tab)) {
    return { ...node, expanded: true, children: kids.length ? kids : node.children };
  }
  return null;
}

export function filterProtocolTree(nodes: TreeNode[], tab: string): TreeNode[] {
  if (tab === 'All' || tab === 'HCI UART') return nodes;
  return nodes
    .map((n) => filterNode(n, tab))
    .filter((n): n is TreeNode => n !== null);
}
