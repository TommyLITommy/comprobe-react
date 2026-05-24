import React from 'react';
import type { FrameStats } from '@/utils/frameFilters';

interface StatusBarProps {
  frameCount: number;
  totalFrames: number;
  stats: FrameStats;
  selectedFrame: string;
  handle: string;
  length: string;
  filterLabel: string;
  protocolLabel?: string;
}

const StatusBar: React.FC<StatusBarProps> = ({
  frameCount,
  totalFrames,
  stats,
  selectedFrame,
  handle,
  length,
  filterLabel,
  protocolLabel,
}) => {
  return (
    <div className="bg-[#f0f0f0] border-t border-[#d4d4d4] h-7 flex items-center text-xs text-gray-600 px-1 gap-1 shadow-inner overflow-hidden">
      <div className="win32-status-panel px-2 py-0.5 flex items-center gap-1 shrink-0">
        <div className="w-2 h-2 rounded-full bg-green-500" />
        <span>Ready</span>
      </div>
      <div className="win32-status-panel px-2 py-0.5 shrink-0">
        Showing: <span className="font-mono font-semibold">{frameCount}</span>
        {totalFrames !== frameCount && (
          <span className="text-gray-500"> / {totalFrames}</span>
        )}
      </div>
      {totalFrames > 0 && (
        <div className="win32-status-panel px-2 py-0.5 shrink-0 hidden sm:block">
          HCI: <span className="font-mono">{stats.commands}</span> cmd,
          <span className="font-mono"> {stats.events}</span> evt,
          <span className="font-mono"> {stats.acl}</span> acl
        </div>
      )}
      {protocolLabel && protocolLabel !== 'HCI UART' && (
        <div className="win32-status-panel px-2 py-0.5 shrink-0 truncate max-w-[140px]" title={protocolLabel}>
          Protocol: {protocolLabel}
        </div>
      )}
      <div className="win32-status-panel px-2 py-0.5 shrink-0 truncate max-w-[120px]" title={filterLabel}>
        Filter: {filterLabel}
      </div>
      <div className="win32-status-panel px-2 py-0.5 shrink-0">
        Selected: <span className="font-mono">{selectedFrame}</span>
      </div>
      <div className="win32-status-panel px-2 py-0.5 shrink-0 truncate max-w-[140px]">
        {selectedFrame !== '—' && (
          <>
            <span className="text-[#0066cc] font-mono">{handle}</span>
            <span className="mx-1">·</span>
            <span className="font-mono">{length}</span>
          </>
        )}
      </div>
      <div className="flex-1" />
    </div>
  );
};

export default StatusBar;
