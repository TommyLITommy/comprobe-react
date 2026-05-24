import React from 'react';

const TitleBar: React.FC = () => {
  return (
    <div className="bg-gradient-to-r from-[#005a9e] to-[#0078d7] text-white px-3 py-1.5 flex items-center justify-between shadow-sm">
      <div className="flex items-center gap-2">
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 3v2m6-2v2M9 19v2m6-2v2M5 9H3m2 6H3m18-6h-2m2 6h-2M7 19h10a2 2 0 002-2V7a2 2 0 00-2-2H7a2 2 0 00-2 2v10a2 2 0 002 2zM9 9h6v6H9V9z" />
        </svg>
        <span className="font-semibold tracking-wide text-sm">
          ComProbe Protocol Analysis System - HCI UART with Auto-traverse
        </span>
      </div>
      <div className="flex items-center gap-1">
        <button className="hover:bg-white/20 px-3 py-0.5 rounded text-xs">_</button>
        <button className="hover:bg-white/20 px-3 py-0.5 rounded text-xs">□</button>
        <button className="hover:bg-red-500 px-3 py-0.5 rounded text-xs">×</button>
      </div>
    </div>
  );
};

export default TitleBar;
