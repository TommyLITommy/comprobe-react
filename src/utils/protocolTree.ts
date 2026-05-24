// ==================== 协议树生成器 ====================

import type { HCIFrame, TreeNode } from '@/types';
import { HCI_TYPES } from './constants';
import { getCommandName, getEventName, getOgfName } from './hciCommands';
import { decodeAclPayload } from './protocol/decodeStack';
import { layerToTree } from './protocol/types';
import { filterProtocolTree } from './protocol/treeFilter';

export { filterProtocolTree } from './protocol/treeFilter';
export { decodeAclPayload } from './protocol/decodeStack';

function getPBFFlagText(flag: number): string {
  const texts: Record<number, string> = {
    0: 'First non-automatically-flushable L2CAP packet',
    1: 'Continuing fragment',
    2: 'First automatically-flushable L2CAP packet',
    3: 'Complete L2CAP PDU',
  };
  return texts[flag] || 'Reserved';
}

function parseACLTree(frame: HCIFrame): TreeNode[] {
  const tree: TreeNode[] = [];
  if (!frame.data || frame.data.length < 5) return tree;

  const handleRaw = frame.data[1] | (frame.data[2] << 8);
  const connHandle = handleRaw & 0x0fff;
  const pbFlag = (handleRaw >> 12) & 0x03;
  const bcFlag = (handleRaw >> 14) & 0x03;
  const aclLen = frame.data[3] | (frame.data[4] << 8);
  const l2capPresent = frame.data.length >= 9;
  const l2capLen = l2capPresent ? frame.data[5] | (frame.data[6] << 8) : 0;
  const fragmented = l2capPresent && frame.data.length - 5 < l2capLen + 4;

  const direction =
    frame.direction ||
    (frame.btsnoopFlags !== undefined
      ? (frame.btsnoopFlags & 0x01) === 0
        ? 'Host -> Controller'
        : 'Controller -> Host'
      : 'Bidirectional');

  const hciChildren: TreeNode[] = [
    { label: 'Packet from: ' + direction, color: 'proto-hci' },
    {
      label: 'Connection_Handle: 0x' + connHandle.toString(16).padStart(4, '0'),
      color: 'proto-hci',
      byteStart: 1,
      byteEnd: 3,
    },
    {
      label:
        'Broadcast Flag: ' + (bcFlag === 0 ? 'No broadcast, point-to-point' : 'Active broadcast'),
      color: 'proto-hci',
      byteStart: 1,
      byteEnd: 3,
    },
    {
      label: 'Packet Boundary Flag: ' + getPBFFlagText(pbFlag),
      color: 'proto-hci',
      byteStart: 1,
      byteEnd: 3,
    },
    { label: 'Total Length: ' + aclLen, color: 'proto-hci', byteStart: 3, byteEnd: 5 },
  ];

  if (fragmented) {
    hciChildren.push({
      label: 'Payload is fragmented: L2CAP PDU continues in next ACL fragment',
      color: 'text-yellow-600',
    });
  }

  if (frame.protocol) {
    hciChildren.push({ label: 'Protocol: ' + frame.protocol, color: 'proto-hci' });
  }
  if (frame.profile) {
    hciChildren.push({ label: 'Profile: ' + frame.profile, color: 'proto-hci' });
  }

  tree.push({
    label: 'HCI:',
    expanded: true,
    color: 'proto-hci',
    byteStart: 1,
    byteEnd: Math.min(frame.data.length, 5),
    children: hciChildren,
  });

  if (!l2capPresent) return tree;

  const channelInfoByCid =
    frame.protocol || frame.profile || frame.l2capChannel
      ? new Map([
          [
            frame.data[7] | (frame.data[8] << 8),
            {
              cid: frame.data[7] | (frame.data[8] << 8),
              protocol: frame.protocol,
              profile: frame.profile,
              service: frame.l2capChannel,
            },
          ],
        ])
      : undefined;
  const decoded = decodeAclPayload(frame.data, { channelInfoByCid });
  for (const layer of decoded.layers) {
    tree.push(layerToTree(layer));
  }

  return tree;
}

function parseCommandTree(frame: HCIFrame): TreeNode[] {
  const hciChildren: TreeNode[] = [];
  let paramLen = 0;
  if (frame.data && frame.data.length >= 4) {
    const opcode = frame.data[1] | (frame.data[2] << 8);
    const ogf = (opcode >> 10) & 0x3f;
    const ocf = opcode & 0x03ff;
    paramLen = frame.data[3];
    hciChildren.push(
      { label: 'Packet from: Host', color: 'proto-hci' },
      {
        label:
          'Opcode: 0x' +
          opcode.toString(16).padStart(4, '0') +
          ' (' +
          getCommandName(opcode) +
          ')',
        color: 'proto-hci',
        byteStart: 1,
        byteEnd: 3,
      },
      {
        label:
          'Opcode Group Field (OGF): 0x' +
          ogf.toString(16).padStart(2, '0') +
          ' (' +
          getOgfName(ogf) +
          ')',
        color: 'proto-hci',
        byteStart: 1,
        byteEnd: 2,
      },
      {
        label: 'Opcode Command Field (OCF): 0x' + ocf.toString(16).padStart(3, '0'),
        color: 'proto-hci',
        byteStart: 2,
        byteEnd: 3,
      },
      { label: 'Parameter Total Length: ' + paramLen, color: 'proto-hci', byteStart: 3, byteEnd: 4 },
    );
  }
  return [
    {
      label: 'HCI:',
      expanded: true,
      color: 'proto-hci',
      byteStart: 1,
      byteEnd: Math.min(frame.data?.length ?? 4, 4 + paramLen),
      children: hciChildren,
    },
  ];
}

function parseEventTree(frame: HCIFrame): TreeNode[] {
  const hciChildren: TreeNode[] = [];
  if (frame.data && frame.data.length >= 3) {
    const eventCode = frame.data[1];
    const paramLen = frame.data[2];
    hciChildren.push(
      { label: 'Packet from: Controller', color: 'proto-hci' },
      {
        label:
          'Event Code: 0x' +
          eventCode.toString(16).padStart(2, '0') +
          ' (' +
          getEventName(eventCode) +
          ')',
        color: 'proto-hci',
        byteStart: 1,
        byteEnd: 2,
      },
      { label: 'Parameter Total Length: ' + paramLen, color: 'proto-hci', byteStart: 2, byteEnd: 3 },
    );
  }
  const paramLen = frame.data?.[2] ?? 0;
  return [
    {
      label: 'HCI:',
      expanded: true,
      color: 'proto-hci',
      byteStart: 1,
      byteEnd: Math.min(frame.data?.length ?? 3, 3 + paramLen),
      children: hciChildren,
    },
  ];
}

export function generateProtocolTree(frame: HCIFrame, protocolTab?: string): TreeNode[] {
  const typeInfo = HCI_TYPES[frame.typeCode] || {
    name: frame.type,
    direction: 'Unknown',
    color: '#666',
  };
  const tree: TreeNode[] = [
    {
      label: 'HCI UART:',
      expanded: true,
      color: 'proto-hci',
      byteStart: 0,
      byteEnd: frame.data?.length ?? 1,
      children: [
        {
          label: 'HCI Packet Type: ' + typeInfo.name + ' Packet',
          color: 'proto-hci',
          byteStart: 0,
          byteEnd: 1,
        },
      ],
    },
  ];

  if (frame.data && frame.data.length > 0) {
    switch (frame.typeCode) {
      case 2:
        tree.push(...parseACLTree(frame));
        break;
      case 1:
        tree.push(...parseCommandTree(frame));
        break;
      case 4:
        tree.push(...parseEventTree(frame));
        break;
    }
  }

  if (protocolTab && protocolTab !== 'HCI UART') {
    return filterProtocolTree(tree, protocolTab);
  }
  return tree;
}
