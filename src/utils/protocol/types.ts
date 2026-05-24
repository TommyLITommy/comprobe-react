import type { TreeNode } from '@/types';

export interface DecodedField {
  name: string;
  value: string;
  /** 相对当前层载荷的字节偏移 */
  byteStart?: number;
  byteLength?: number;
}

export interface DecodedLayer {
  /** 层名称，如 L2CAP / ATT / AVCTP */
  name: string;
  /** 协议标签页匹配名 */
  tab: string;
  color: string;
  summary: string;
  fields: DecodedField[];
  children?: DecodedLayer[];
  /** 相对 frame.data 的起止字节 */
  byteStart?: number;
  byteEnd?: number;
}

export interface AclDecodeResult {
  hciPayloadLen: number;
  l2cap?: {
    pduLen: number;
    cid: number;
    cidName: string;
  };
  layers: DecodedLayer[];
  /** 最高层协议名 */
  topProtocol: string;
  /** Profile（AVRCP / HFP / A2DP 等） */
  profile: string;
  /** 帧表摘要 */
  summary: string;
}

export type TreeBuildOptions = {
  direction: string;
  connHandle: number;
  pbFlag: number;
  bcFlag: number;
};

function fieldToTreeNode(f: DecodedField, color: string, layerBase: number): TreeNode {
  const node: TreeNode = { label: `${f.name}: ${f.value}`, color };
  if (f.byteStart !== undefined && f.byteLength !== undefined) {
    node.byteStart = layerBase + f.byteStart;
    node.byteEnd = layerBase + f.byteStart + f.byteLength;
  }
  return node;
}

export function fieldNodes(fields: DecodedField[], color: string, layerBase = 0): TreeNode[] {
  return fields.map((f) => fieldToTreeNode(f, color, layerBase));
}

export function layerToTree(layer: DecodedLayer): TreeNode {
  const base = layer.byteStart ?? 0;
  const children: TreeNode[] = fieldNodes(layer.fields, layer.color, base);
  if (layer.children?.length) {
    children.push(...layer.children.map(layerToTree));
  }
  return {
    label: `${layer.name}: ${layer.summary}`,
    expanded: true,
    color: layer.color,
    byteStart: layer.byteStart,
    byteEnd: layer.byteEnd,
    children,
  };
}
