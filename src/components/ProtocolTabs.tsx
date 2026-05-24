import React from 'react';
import { PROTOCOL_TABS } from '@/utils/constants';

interface ProtocolTabsProps {
  activeTab: string;
  onTabChange: (tab: string) => void;
}

const ProtocolTabs: React.FC<ProtocolTabsProps> = ({ activeTab, onTabChange }) => {
  return (
    <div className="bg-white border-b border-[#d4d4d4] px-2 py-1.5 flex items-center gap-1 overflow-x-auto">
      {PROTOCOL_TABS.map((tab) => (
        <button
          key={tab}
          className={`win32-tab-2 ${activeTab === tab ? 'active' : ''}`}
          onClick={() => onTabChange(tab)}
        >
          {tab}
        </button>
      ))}
    </div>
  );
};

export default ProtocolTabs;
