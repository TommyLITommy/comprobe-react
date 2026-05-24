import React, { useEffect, useRef } from 'react';
import type { ByteRange, HCIFrame } from '@/types';

interface HexViewerProps {
  frame: HCIFrame | null;
  highlight?: ByteRange | null;
}

const HexViewer: React.FC<HexViewerProps> = ({ frame, highlight }) => {
  const scrollRef = useRef<HTMLDivElement>(null);
  const firstHighlightRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    firstHighlightRef.current?.scrollIntoView({ block: 'nearest' });
  }, [frame?.id, highlight?.start, highlight?.end]);

  const data = frame?.data;

  if (!data || data.length === 0) {
    return (
      <div className="h-48 bg-white border-t border-[#d4d4d4] flex flex-col" style={{ minHeight: 100, maxHeight: 400 }}>
        <div className="bg-gradient-to-b from-[#f5f5f5] to-[#e8e8e8] px-2 py-1 text-xs font-semibold text-gray-700 border-b border-[#d4d4d4] flex items-center justify-between">
          <span>Binary / Hex / Radix View</span>
        </div>
        <div className="flex-1 overflow-auto p-2 font-mono text-xs text-gray-400">
          No data available
        </div>
      </div>
    );
  }

  const hlStart = highlight?.start ?? -1;
  const hlEnd = highlight?.end ?? -1;

  const rows: { offset: string; bytes: string[]; ascii: string }[] = [];
  for (let lineIdx = 0; lineIdx < Math.ceil(data.length / 16); lineIdx++) {
    const offset = (lineIdx * 16).toString(16).padStart(8, '0').toUpperCase();
    const bytes: string[] = [];
    let ascii = '';
    for (let i = 0; i < 16; i++) {
      const idx = lineIdx * 16 + i;
      if (idx < data.length) {
        bytes.push(data[idx].toString(16).padStart(2, '0'));
        const val = data[idx];
        ascii += val >= 32 && val <= 126 ? String.fromCharCode(val) : '.';
      } else {
        bytes.push('  ');
        ascii += ' ';
      }
    }
    rows.push({ offset, bytes, ascii });
  }

  return (
    <div className="h-48 bg-white border-t border-[#d4d4d4] flex flex-col" style={{ minHeight: 100, maxHeight: 400 }}>
      <div className="bg-gradient-to-b from-[#f5f5f5] to-[#e8e8e8] px-2 py-1 text-xs font-semibold text-gray-700 border-b border-[#d4d4d4] flex items-center justify-between">
        <span>Binary / Hex / Radix View</span>
        {highlight && hlEnd > hlStart && (
          <span className="font-mono font-normal text-gray-600">
            Highlight: 0x{hlStart.toString(16).padStart(4, '0')} – 0x{(hlEnd - 1).toString(16).padStart(4, '0')}
          </span>
        )}
      </div>
      <div ref={scrollRef} className="flex-1 overflow-auto p-2 font-mono text-xs win32-scrollbar">
        {rows.map((row, lineIdx) => (
          <div key={lineIdx} className="flex gap-2 mb-0.5">
            <span className="text-[#0066cc] w-20 shrink-0">{row.offset}</span>
            <span className="flex gap-1 flex-1">
              {row.bytes.map((b, i) => {
                const byteOffset = lineIdx * 16 + i;
                if (byteOffset >= data.length) {
                  return (
                    <span key={i} className="hex-byte text-transparent">
                      {b}
                    </span>
                  );
                }
                const inRange = byteOffset >= hlStart && byteOffset < hlEnd;
                const isFirst = inRange && byteOffset === hlStart;
                return (
                  <span
                    key={i}
                    ref={isFirst ? firstHighlightRef : undefined}
                    className={`hex-byte ${inRange ? 'in-range' : ''}`}
                    title={`Offset: 0x${byteOffset.toString(16).padStart(4, '0')}`}
                  >
                    {b}
                  </span>
                );
              })}
            </span>
            <span className="text-gray-400 w-16">{row.ascii}</span>
          </div>
        ))}
      </div>
    </div>
  );
};

export default HexViewer;
