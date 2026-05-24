import React, { useRef, useEffect, useLayoutEffect, useState, useCallback, useMemo } from 'react';
import type { HCIFrame } from '@/types';
import { HCI_TYPES } from '@/utils/constants';
import {
  captureTimeBase,
  formatBtsnoopWallClock,
  formatTimestampDelta,
  formatTimestampForTable,
  formatTimestampForTableCell,
  isBtsnoopEpochMicros,
} from '@/utils/formatTime';
import {
  extractProfileTableFields,
  profileTableMode,
  type ProfileTableMode,
} from '@/utils/profileTable';

interface FrameTableProps {
  frames: HCIFrame[];
  selectedIndex: number;
  onSelectFrame: (index: number) => void;
  protocolTab?: string;
}

interface ColumnDef {
  key: string;
  title: string;
  width: number;
  minWidth: number;
}

const ROW_HEIGHT = 22;
const OVERSCAN = 20;

const DEFAULT_COLUMNS: ColumnDef[] = [
  { key: 'bookmark', title: 'B...', width: 48, minWidth: 30 },
  { key: 'id', title: 'Frame#', width: 64, minWidth: 50 },
  { key: 'timestamp', title: 'Time', width: 148, minWidth: 110 },
  { key: 'type', title: 'Type', width: 80, minWidth: 60 },
  { key: 'opcode', title: 'Opcode', width: 80, minWidth: 60 },
  { key: 'opcodeGroup', title: 'Opcode Group', width: 96, minWidth: 70 },
  { key: 'opcodeCommand', title: 'Opcode Command', width: 128, minWidth: 90 },
  { key: 'event', title: 'Event', width: 120, minWidth: 80 },
  { key: 'status', title: 'Status', width: 64, minWidth: 50 },
  { key: 'handle', title: 'Handle', width: 64, minWidth: 50 },
  { key: 'credits', title: 'Credits', width: 56, minWidth: 40 },
  { key: 'pbf', title: 'PBF', width: 48, minWidth: 35 },
  { key: 'length', title: 'Length', width: 56, minWidth: 45 },
];

const PROFILE_COLUMNS: Record<Exclude<ProfileTableMode, 'default'>, ColumnDef[]> = {
  avrcp: [
    { key: 'id', title: 'Frame', width: 72, minWidth: 54 },
    { key: 'timestamp', title: 'Timestamp', width: 148, minWidth: 110 },
    { key: 'profileRole', title: 'Role', width: 72, minWidth: 56 },
    { key: 'ctype', title: 'ctype', width: 112, minWidth: 76 },
    { key: 'response', title: 'Response', width: 112, minWidth: 76 },
    { key: 'volume', title: 'Volume', width: 88, minWidth: 64 },
    { key: 'avrcpOpcode', title: 'OpCode', width: 136, minWidth: 96 },
    { key: 'pduId', title: 'PDU ID', width: 168, minWidth: 110 },
  ],
  handsfree: [
    { key: 'id', title: 'Frame', width: 72, minWidth: 54 },
    { key: 'timestamp', title: 'Timestamp', width: 148, minWidth: 110 },
    { key: 'profileRole', title: 'Role', width: 88, minWidth: 64 },
    { key: 'handsFreeData', title: 'Hands-Free data', width: 240, minWidth: 140 },
    { key: 'atCmd', title: 'AT Cmd', width: 112, minWidth: 80 },
    { key: 'indication', title: 'Indication', width: 160, minWidth: 100 },
    { key: 'response', title: 'Response', width: 112, minWidth: 76 },
  ],
  avdtpSignaling: [
    { key: 'id', title: 'Frame', width: 72, minWidth: 54 },
    { key: 'timestamp', title: 'Timestamp', width: 148, minWidth: 110 },
    { key: 'profileRole', title: 'Role', width: 88, minWidth: 64 },
    { key: 'acpSeid', title: 'ACP SEID', width: 96, minWidth: 70 },
    { key: 'signalId', title: 'Signal ID', width: 168, minWidth: 110 },
  ],
  att: [
    { key: 'id', title: 'Frame', width: 72, minWidth: 54 },
    { key: 'timestamp', title: 'Timestamp', width: 148, minWidth: 110 },
    { key: 'attOpcode', title: 'Opcode', width: 200, minWidth: 120 },
    { key: 'attHandle', title: 'Handle', width: 96, minWidth: 70 },
    { key: 'uuid', title: 'UUID', width: 220, minWidth: 120 },
    { key: 'frameSize', title: 'Frame Size', width: 96, minWidth: 72 },
  ],
};

function columnsForMode(mode: ProfileTableMode): ColumnDef[] {
  return mode === 'default' ? DEFAULT_COLUMNS : PROFILE_COLUMNS[mode];
}

const FrameTable: React.FC<FrameTableProps> = ({ frames, selectedIndex, onSelectFrame, protocolTab = 'HCI UART' }) => {
  const scrollRef = useRef<HTMLDivElement>(null);
  const mode = useMemo(() => profileTableMode(protocolTab), [protocolTab]);
  const [columns, setColumns] = useState<ColumnDef[]>(() => columnsForMode(mode));
  const prevFrameCountRef = useRef(0);
  const timeBase = useMemo(() => captureTimeBase(frames), [frames]);

  const columnsRef = useRef(columns);
  columnsRef.current = columns;

  const resizingRef = useRef<{ index: number; startX: number; startWidth: number } | null>(null);
  const [visibleRange, setVisibleRange] = useState({ start: 0, end: 80 });

  useEffect(() => {
    setColumns(columnsForMode(mode));
  }, [mode]);

  const updateVisibleRange = useCallback(() => {
    const el = scrollRef.current;
    if (!el || frames.length === 0) {
      setVisibleRange({ start: 0, end: 0 });
      return;
    }
    const start = Math.max(0, Math.floor(el.scrollTop / ROW_HEIGHT) - OVERSCAN);
    const visibleCount = Math.max(
      40,
      Math.ceil(el.clientHeight / ROW_HEIGHT) + OVERSCAN * 2,
    );
    const end = Math.min(frames.length, start + visibleCount);
    setVisibleRange({ start, end: Math.max(end, Math.min(frames.length, start + 1)) });
  }, [frames.length]);

  useLayoutEffect(() => {
    const el = scrollRef.current;
    if (!el) return;

    const update = () => updateVisibleRange();
    update();

    const ro = new ResizeObserver(update);
    ro.observe(el);
    el.addEventListener('scroll', update, { passive: true });

    return () => {
      ro.disconnect();
      el.removeEventListener('scroll', update);
    };
  }, [frames.length, updateVisibleRange]);

  // 仅在列表长度变化时（导入/切换过滤）回到顶部，避免点击行时因 frames 引用变化而重置滚动
  useEffect(() => {
    if (frames.length !== prevFrameCountRef.current) {
      prevFrameCountRef.current = frames.length;
      const el = scrollRef.current;
      if (el) el.scrollTop = 0;
      setVisibleRange({ start: 0, end: Math.min(frames.length, 80) });
    }
  }, [frames.length]);

  // 仅当选中行不在可视区域时瞬时滚动（不用 scrollIntoView，避免虚拟列表 + smooth 动画）
  useEffect(() => {
    const el = scrollRef.current;
    if (!el || selectedIndex < 0 || frames.length === 0) return;

    const targetTop = selectedIndex * ROW_HEIGHT;
    const targetBottom = targetTop + ROW_HEIGHT;
    const { scrollTop, clientHeight } = el;

    if (targetTop < scrollTop) {
      el.scrollTop = targetTop;
      updateVisibleRange();
    } else if (targetBottom > scrollTop + clientHeight) {
      el.scrollTop = targetBottom - clientHeight;
      updateVisibleRange();
    }
  }, [selectedIndex, frames.length, updateVisibleRange]);

  const handleMouseMove = useCallback((e: MouseEvent) => {
    const resizing = resizingRef.current;
    if (!resizing) return;

    const delta = e.clientX - resizing.startX;
    const currentCol = columnsRef.current[resizing.index];
    const newWidth = Math.max(currentCol.minWidth, resizing.startWidth + delta);

    setColumns((prev) =>
      prev.map((col, i) => (i === resizing.index ? { ...col, width: newWidth } : col)),
    );
  }, []);

  const handleMouseUp = useCallback(() => {
    resizingRef.current = null;
    document.body.style.cursor = '';
    document.removeEventListener('mousemove', handleMouseMove);
    document.removeEventListener('mouseup', handleMouseUp);
  }, [handleMouseMove]);

  const handleResizeStart = useCallback(
    (index: number, e: React.MouseEvent) => {
      e.preventDefault();
      e.stopPropagation();

      resizingRef.current = {
        index,
        startX: e.clientX,
        startWidth: columnsRef.current[index].width,
      };

      document.body.style.cursor = 'col-resize';
      document.addEventListener('mousemove', handleMouseMove);
      document.addEventListener('mouseup', handleMouseUp);
    },
    [handleMouseMove, handleMouseUp],
  );

  useEffect(() => {
    return () => {
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseup', handleMouseUp);
      document.body.style.cursor = '';
    };
  }, [handleMouseMove, handleMouseUp]);

  const totalWidth = columns.reduce((sum, col) => sum + col.width, 0);
  const { start: visStart, end: visEnd } = visibleRange;
  const topPad = visStart * ROW_HEIGHT;
  const bottomPad = Math.max(0, (frames.length - visEnd) * ROW_HEIGHT);
  const visibleFrames = frames.slice(visStart, visEnd);

  const renderColGroup = () => (
    <colgroup>
      {columns.map((col) => (
        <col key={col.key} style={{ width: col.width, minWidth: col.minWidth }} />
      ))}
    </colgroup>
  );

  const renderCellContent = (
    frame: HCIFrame,
    col: ColumnDef,
    isSelected: boolean,
    prevFrame: HCIFrame | null,
    profileFields: ReturnType<typeof extractProfileTableFields>,
  ) => {
    const typeInfo = HCI_TYPES[frame.typeCode];
    let content: React.ReactNode = '';
    let className =
      'px-2 py-0.5 border-r border-[#e0e0e0] overflow-hidden text-ellipsis whitespace-nowrap font-mono text-xs align-middle box-border';

    switch (col.key) {
      case 'bookmark':
        content = isSelected ? '●' : '';
        className += ' text-center';
        break;
      case 'id':
        content = frame.id;
        break;
      case 'timestamp': {
        content = formatTimestampForTableCell(
          frame.timestamp,
          prevFrame?.timestamp,
          timeBase,
        );
        className += ' text-gray-600';
        const title =
          frame.timestamp > 0
            ? isBtsnoopEpochMicros(frame.timestamp)
              ? `${formatBtsnoopWallClock(frame.timestamp)}\nΔ ${formatTimestampDelta(frame.timestamp, timeBase)} s`
              : `Δ ${formatTimestampDelta(frame.timestamp, timeBase)} s`
            : undefined;
        return (
          <td key={col.key} className={className} title={title}>
            <span>{content}</span>
          </td>
        );
      }
      case 'type':
        content =
          frame.typeCode === 1
            ? frame.opcodeCommand || frame.type
            : frame.typeCode === 4
              ? frame.event || frame.opcodeCommand || frame.type
              : frame.typeCode === 2
                ? frame.opcodeCommand || frame.protocol || frame.l2capChannel || frame.type
                : frame.type;
        className = className.replace('font-mono', '');
        break;
      case 'opcode':
        content = frame.opcode;
        break;
      case 'opcodeGroup':
        content = frame.opcodeGroup;
        className += ' text-gray-500';
        break;
      case 'opcodeCommand':
        content = frame.opcodeCommand;
        break;
      case 'event':
        content = frame.event;
        break;
      case 'status':
        content = frame.status;
        break;
      case 'handle':
        content = frame.handle;
        className += ' text-[#0066cc]';
        break;
      case 'credits':
        content = frame.credits;
        break;
      case 'pbf':
        content = frame.pbf;
        className += ' text-gray-500';
        break;
      case 'length':
        content = frame.length;
        className += ' text-right pr-2';
        break;
      case 'profileRole':
        content = profileFields.role;
        break;
      case 'ctype':
        content = profileFields.ctype;
        break;
      case 'response':
        content = profileFields.response;
        break;
      case 'volume':
        content = profileFields.volume;
        break;
      case 'avrcpOpcode':
        content = profileFields.opcode;
        break;
      case 'pduId':
        content = profileFields.pduId;
        break;
      case 'handsFreeData':
        content = profileFields.handsFreeData;
        break;
      case 'atCmd':
        content = profileFields.atCmd;
        break;
      case 'indication':
        content = profileFields.indication;
        break;
      case 'acpSeid':
        content = profileFields.acpSeid;
        break;
      case 'signalId':
        content = profileFields.signalId;
        break;
      case 'attOpcode':
        content = profileFields.attOpcode;
        break;
      case 'attHandle':
        content = profileFields.attHandle;
        break;
      case 'uuid':
        content = profileFields.uuid;
        break;
      case 'frameSize':
        content = profileFields.frameSize;
        className += ' text-right pr-2';
        break;
    }

    return (
      <td key={col.key} className={className} title={typeof content === 'string' ? content : undefined}>
        <span style={{ color: col.key === 'type' ? typeInfo?.color || '#666' : undefined }}>
          {content}
        </span>
      </td>
    );
  };

  const renderRow = (frame: HCIFrame, idx: number) => {
    const isSelected = idx === selectedIndex;
    const prevFrame = idx > 0 ? frames[idx - 1] : null;
    const profileFields = mode === 'default' ? {} : extractProfileTableFields(frame, mode);
    return (
      <tr
        key={frame.id}
        className={`cursor-pointer ${isSelected ? 'selected' : ''} ${idx % 2 === 1 ? 'bg-[#f8f8f8]' : ''} hover:bg-[#e5f3ff]`}
        style={{ height: ROW_HEIGHT }}
        onClick={() => onSelectFrame(idx)}
      >
        {columns.map((col) => renderCellContent(frame, col, isSelected, prevFrame, profileFields))}
      </tr>
    );
  };

  return (
    <div className="flex-1 flex flex-col min-w-0 min-h-0 bg-white">
      <div ref={scrollRef} className="flex-1 overflow-auto win32-scrollbar">
        {frames.length === 0 ? (
          <div className="flex items-center justify-center h-full text-sm text-gray-500 p-4 text-center">
            请通过 File → Import Capture 导入 .cfa / .btsnoop 文件
          </div>
        ) : (
          <table
            className="border-collapse"
            style={{ width: totalWidth, minWidth: '100%', tableLayout: 'fixed' }}
          >
            {renderColGroup()}
            <thead className="sticky top-0 z-20">
              <tr className="bg-gradient-to-b from-[#f5f5f5] to-[#e8e8e8] border-b border-[#d4d4d4]">
                {columns.map((col, idx) => (
                  <th
                    key={col.key}
                    className="relative px-2 py-1 border-r border-[#d4d4d4] text-left text-xs font-semibold text-gray-700 overflow-hidden text-ellipsis whitespace-nowrap select-none box-border"
                  >
                    {col.title}
                    <div
                      className="absolute right-[-3px] top-0 bottom-0 w-[6px] cursor-col-resize hover:bg-[#0078d7] z-10"
                      onMouseDown={(e) => handleResizeStart(idx, e)}
                    />
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {topPad > 0 && (
                <tr aria-hidden="true">
                  <td colSpan={columns.length} style={{ height: topPad, padding: 0, border: 'none' }} />
                </tr>
              )}
              {visibleFrames.map((frame, i) => renderRow(frame, visStart + i))}
              {bottomPad > 0 && (
                <tr aria-hidden="true">
                  <td colSpan={columns.length} style={{ height: bottomPad, padding: 0, border: 'none' }} />
                </tr>
              )}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
};

export default FrameTable;
