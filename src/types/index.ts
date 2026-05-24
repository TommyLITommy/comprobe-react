// ==================== 核心类型定义 ====================

export interface HCIFrame {
  id: number;
  type: string;
  typeCode: number;
  /** Host/Controller 方向描述 */
  direction: string;
  opcode: string;
  /** OGF 组名或 ACL/Event 分类 */
  opcodeGroup: string;
  /** HCI 命令名或事件子类型名 */
  opcodeCommand: string;
  event: string;
  status: string;
  handle: string;
  credits: string;
  pbf: string;
  length: number;
  timestamp: number;
  data: Uint8Array;
  selected: boolean;
  /** btsnoop 原始 flags（可选） */
  btsnoopFlags?: number;
  /** ACL 上层协议（L2CAP/ATT/AVCTP 等） */
  protocol?: string;
  /** 应用 Profile（AVRCP/HFP/A2DP 等） */
  profile?: string;
  /** L2CAP Channel ID 文本 */
  l2capChannel?: string;
  /** 协议/Profile 标签页匹配（HCI UART、L2CAP、AVRCP 等） */
  protocolTags?: string[];
}

export interface TreeNode {
  label: string;
  icon?: string;
  expanded?: boolean;
  color?: string;
  children?: TreeNode[];
  /** 在 frame.data 中的起始字节（含） */
  byteStart?: number;
  /** 在 frame.data 中的结束字节（不含） */
  byteEnd?: number;
}

export interface ByteRange {
  start: number;
  end: number;
}

export interface MenuItem {
  label: string;
  icon?: string;
  shortcut?: string;
  action?: () => void;
  separator?: boolean;
  disabled?: boolean;
  children?: MenuItem[];
}

export interface ToastMessage {
  id: number;
  title: string;
  message: string;
  type: 'info' | 'success' | 'warning' | 'error';
  duration?: number;
}

export interface BTSnoopHeader {
  magic: Uint8Array;
  version: number;
  datalinkType: number;
}

export interface BTSnoopRecord {
  origLen: number;
  inclLen: number;
  flags: number;
  drops: number;
  timestamp: number;
  data: Uint8Array;
}

export type FileFormat = 'btsnoop' | 'cfa' | 'cfa_gz' | 'hci_log' | 'unknown';

export interface ParsedFile {
  format: FileFormat;
  frames: HCIFrame[];
  filename: string;
  size: number;
  /** 解析来源说明（调试/导入提示） */
  parseSource?: string;
}

export interface ProtocolLayer {
  name: string;
  color: string;
  fields: ProtocolField[];
}

export interface ProtocolField {
  name: string;
  value: string;
  raw?: string;
}
