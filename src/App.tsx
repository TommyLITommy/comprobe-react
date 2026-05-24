import React, { useState, useCallback, useMemo } from 'react';
import TitleBar from '@/components/TitleBar';
import MenuBar from '@/components/MenuBar';
import Toolbar from '@/components/Toolbar';
import FilterTabs from '@/components/FilterTabs';
import ProtocolTabs from '@/components/ProtocolTabs';
import ProtocolTree from '@/components/ProtocolTree';
import FrameTable from '@/components/FrameTable';
import FrameDetails from '@/components/FrameDetails';
import HexViewer from '@/components/HexViewer';
import StatusBar from '@/components/StatusBar';
import ToastContainer, { useToast } from '@/components/ToastContainer';
import FileImportDialog from '@/components/FileImportDialog';
import Splitter from '@/components/Splitter';
import type { ByteRange, HCIFrame, TreeNode, ParsedFile } from '@/types';
import { generateProtocolTree } from '@/utils/protocolTree';
import {
  computeFrameStats,
  filterFrames,
  filterFramesByProtocolTab,
  findFirstInterestingFrameIndex,
} from '@/utils/frameFilters';
import { captureTimeBase } from '@/utils/formatTime';

// 默认协议树
const defaultTreeData: TreeNode[] = [
  {
    label: 'HCI UART:',
    expanded: true,
    color: 'proto-hci',
    children: [{ label: 'HCI Packet Type: ACL Data Packet', color: 'proto-hci' }],
  },
  {
    label: 'HCI:',
    expanded: true,
    color: 'proto-hci',
    children: [
      { label: 'Packet from: Unknown [-1]', color: 'proto-hci' },
      { label: 'Connection_Handle: 0x0081', color: 'proto-hci' },
      { label: 'Broadcast Flag: No broadcast, point-to-point', color: 'proto-hci' },
      { label: 'Packet Boundary Flag: First automatically-flushable L2CAP packet', color: 'proto-hci' },
      { label: 'Total Length: 495', color: 'proto-hci' },
      { label: 'Payload is fragmented: Decode is in another frame', color: 'text-yellow-600' },
    ],
  },
  {
    label: 'L2CAP:',
    expanded: true,
    color: 'proto-l2cap',
    children: [
      { label: 'Role: Unknown', color: 'proto-l2cap' },
      { label: 'Address: 129', color: 'proto-l2cap' },
      { label: 'PDU Length: 491', color: 'proto-l2cap' },
      { label: 'Channel ID: 0x004f', color: 'proto-l2cap' },
      { label: 'Payload is fragmented: Decode is in another frame', color: 'text-yellow-600' },
    ],
  },
];

const App: React.FC = () => {
  const [frames, setFrames] = useState<HCIFrame[]>([]);
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [filterTab, setFilterTab] = useState('HCI Command/Event');
  const [protocolTab, setProtocolTab] = useState('HCI UART');
  const [fileImportVisible, setFileImportVisible] = useState(false);
  const [leftPanelWidth, setLeftPanelWidth] = useState(256);
  const [rightPanelWidth, setRightPanelWidth] = useState(320);
  const [bottomPanelHeight, setBottomPanelHeight] = useState(192);
  const [hexHighlight, setHexHighlight] = useState<ByteRange | null>(null);
  const [selectedTreeNodeKey, setSelectedTreeNodeKey] = useState<string | null>(null);
  const { toasts, showToast, closeToast } = useToast();

  const displayFrames = useMemo(() => {
    const byProtocol = filterFramesByProtocolTab(frames, protocolTab);
    return filterFrames(byProtocol, filterTab);
  }, [frames, protocolTab, filterTab]);

  const frameStats = useMemo(() => computeFrameStats(frames), [frames]);
  const timeBase = useMemo(() => captureTimeBase(frames), [frames]);

  // 当前选中的帧（基于过滤后的列表）
  const selectedFrame = useMemo(() => {
    return displayFrames[selectedIndex] || null;
  }, [displayFrames, selectedIndex]);

  // 协议树数据
  const treeData = useMemo(() => {
    if (selectedFrame) {
      return generateProtocolTree(selectedFrame, protocolTab);
    }
    return defaultTreeData;
  }, [selectedFrame, protocolTab]);

  React.useEffect(() => {
    setHexHighlight(null);
    setSelectedTreeNodeKey(null);
  }, [selectedFrame?.id, protocolTab]);

  const handleTreeNodeSelect = useCallback((range: ByteRange, nodeKey: string) => {
    setHexHighlight(range);
    setSelectedTreeNodeKey(nodeKey);
  }, []);

  // 处理菜单动作
  const handleMenuAction = useCallback((menu: string, item: string) => {
    const messages: Record<string, Record<string, string>> = {
      File: {
        'New': '创建新的协议分析会话',
        'Open...': '打开已有的捕获文件',
        'Open Recent': '显示最近打开的文件列表',
        'Save': '保存当前捕获数据到文件',
        'Save As...': '将当前数据另存为新文件',
        'Import Capture...': '从外部格式导入捕获数据',
        'Export': '导出数据为多种格式',
        'Print...': '打印当前帧列表或协议树',
        'Exit': '退出 ComProbe Protocol Analysis System',
      },
      Edit: {
        'Undo': '撤销上一次操作',
        'Redo': '恢复上一次撤销的操作',
        'Cut': '剪切选中的内容到剪贴板',
        'Copy': '复制选中的内容到剪贴板',
        'Paste': '从剪贴板粘贴内容',
        'Delete': '删除选中的帧或书签',
        'Find...': '在捕获数据中查找特定内容',
        'Find Next': '查找下一个匹配项',
        'Replace...': '替换捕获数据中的文本',
        'Select All': '选中所有帧',
        'Preferences...': '打开首选项设置对话框',
      },
      View: {
        'Toolbar': '显示/隐藏工具栏',
        'Status Bar': '显示/隐藏状态栏',
        'Protocol Tree': '显示/隐藏左侧协议解析树',
        'Frame List': '显示/隐藏中间帧列表',
        'Frame Details': '显示/隐藏右侧帧详情面板',
        'Hex Dump': '显示/隐藏底部十六进制视图',
        'Zoom In': '放大界面显示',
        'Zoom Out': '缩小界面显示',
        'Reset Zoom': '恢复默认缩放比例',
      },
      Format: {
        'Time Display Format': '切换时间戳显示格式',
        'Name Resolution': '启用/禁用地址解析',
        'Packet Bytes': '切换数据包字节显示选项',
        'Expand All': '展开协议树所有节点',
        'Collapse All': '折叠协议树所有节点',
      },
      Filter: {
        'Display Filters...': '配置显示过滤器规则',
        'Capture Filters...': '配置捕获过滤器规则',
        'Apply as Filter': '将选中字段应用为过滤器',
        'Prepare a Filter': '准备过滤器表达式',
        'Enable All Protocols': '启用所有协议解析',
        'Disable All Protocols': '禁用所有协议解析',
      },
      Bookmarks: {
        'Toggle Bookmark': '为当前帧添加/移除书签',
        'Next Bookmark': '跳转到下一个书签位置',
        'Previous Bookmark': '跳转到上一个书签位置',
        'Clear All Bookmarks': '清除所有书签标记',
        'Bookmark List': '显示所有书签列表',
      },
      Options: {
        'Capture Options...': '配置数据捕获参数',
        'Protocol Preferences': '设置各协议的解析偏好',
        'Decryption Keys...': '管理解密密钥',
        'User Profiles': '切换用户配置文件',
        'Auto-traverse Settings': '配置自动遍历分析参数',
      },
      Window: {
        'New Window': '打开新的分析窗口',
        'Cascade': '层叠排列所有窗口',
        'Tile Horizontally': '水平平铺所有窗口',
        'Tile Vertically': '垂直平铺所有窗口',
        'Close All': '关闭所有分析窗口',
      },
      Help: {
        'Contents': '打开帮助文档目录',
        'Search': '搜索帮助文档',
        'Check for Updates': '检查软件更新',
        'About ComProbe': '显示软件版本和版权信息',
      },
    };

    const msg = messages[menu]?.[item] || `${menu} > ${item} 功能已触发`;
    showToast(`${menu} > ${item}`, msg, 'info', 4000);
  }, [showToast]);

  // 处理帧选择（index 为当前过滤列表中的下标）
  const handleSelectFrame = useCallback((index: number) => {
    if (index < 0 || index >= displayFrames.length) return;
    setSelectedIndex(index);
  }, [displayFrames.length]);

  // 处理文件导入
  const handleImport = useCallback((result: ParsedFile) => {
    if (result.frames.length > 0) {
      const stats = computeFrameStats(result.frames);
      setFrames(result.frames);
      const hasHci = stats.commands + stats.events > 0;
      const defaultFilter = hasHci ? 'HCI Command/Event' : stats.acl > 0 ? 'ACL Data' : 'Unfiltered';
      setFilterTab(defaultFilter);
      const visible = filterFrames(result.frames, defaultFilter);
      const pick =
        visible.length > 0
          ? findFirstInterestingFrameIndex(visible)
          : findFirstInterestingFrameIndex(result.frames);
      setSelectedIndex(pick);
      const src = result.parseSource ? ` [${result.parseSource}]` : '';
      const level = stats.total < 10 ? 'warning' : 'success';
      showToast(
        stats.total < 10 ? 'Import Warning' : 'Import Complete',
        `Imported ${stats.total} frames: ${stats.commands} cmd, ${stats.events} evt, ${stats.acl} acl${src}`,
        level,
        8000,
      );
    } else {
      showToast('Import Warning', 'No frames found in the file', 'warning', 4000);
    }
  }, [showToast]);

  // 处理标签切换
  const handleFilterTabChange = useCallback((tab: string) => {
    setFilterTab(tab);
    setSelectedIndex(0);
  }, []);

  const handleProtocolTabChange = useCallback((tab: string) => {
    setProtocolTab(tab);
    setSelectedIndex(0);
  }, []);

  return (
    <div className="h-screen flex flex-col overflow-hidden bg-[#f0f0f0]">
      <ToastContainer toasts={toasts} onClose={closeToast} />
      <FileImportDialog
        visible={fileImportVisible}
        onClose={() => setFileImportVisible(false)}
        onImport={handleImport}
      />

      <TitleBar />
      <MenuBar onMenuAction={handleMenuAction} onOpenFile={() => setFileImportVisible(true)} />
      <Toolbar onOpenFile={() => setFileImportVisible(true)} />
      <FilterTabs activeTab={filterTab} onTabChange={handleFilterTabChange} />
      <ProtocolTabs activeTab={protocolTab} onTabChange={handleProtocolTabChange} />

      {/* 主体三栏布局 */}
      <div className="flex-1 flex overflow-hidden">
        {/* 左侧协议树：绑定宽度 */}
        <ProtocolTree
          title={`Frame ${selectedFrame?.id || 11}: (Host) Len=${selectedFrame?.length || 127}`}
          data={treeData}
          width={leftPanelWidth}
          selectedNodeKey={selectedTreeNodeKey}
          onNodeSelect={handleTreeNodeSelect}
        />
        <Splitter direction="vertical" onResize={(delta) => setLeftPanelWidth(w => Math.max(180, Math.min(400, w + delta)))} />
        
        {/* 中间表格 */}
        <FrameTable
          frames={displayFrames}
          selectedIndex={selectedIndex}
          onSelectFrame={handleSelectFrame}
          protocolTab={protocolTab}
        />
        <Splitter direction="vertical" onResize={(delta) => setRightPanelWidth(w => Math.max(200, Math.min(500, w - delta)))} />
        
        {/* 右侧详情 */}
        <FrameDetails frame={selectedFrame} captureTimeBase={timeBase} />
      </div>

      <Splitter direction="horizontal" onResize={(delta) => setBottomPanelHeight(h => Math.max(100, Math.min(400, h + delta)))} />
      <HexViewer frame={selectedFrame} highlight={hexHighlight} />

      <StatusBar
        frameCount={displayFrames.length}
        totalFrames={frames.length}
        stats={frameStats}
        selectedFrame={selectedFrame ? `Frame ${selectedFrame.id}` : '—'}
        handle={selectedFrame?.handle || '—'}
        length={selectedFrame ? `${selectedFrame.length} bytes` : '—'}
        filterLabel={filterTab}
        protocolLabel={protocolTab}
      />
    </div>
  );
};

export default App;
