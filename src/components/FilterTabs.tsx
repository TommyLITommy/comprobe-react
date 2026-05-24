import React from 'react';
import { FILTER_TABS } from '@/utils/constants';

interface FilterTabsProps {
  activeTab: string;
  onTabChange: (tab: string) => void;
}

const FilterTabs: React.FC<FilterTabsProps> = ({ activeTab, onTabChange }) => {
  return (
    <div className="bg-[#e8e8e8] border-b border-[#b0b0b0] px-2 pt-1 flex items-end">
      {FILTER_TABS.map((tab) => (
        <button
          key={tab}
          className={`win32-tab-1 ${activeTab === tab ? 'active' : ''}`}
          onClick={() => onTabChange(tab)}
        >
          {tab}
        </button>
      ))}
    </div>
  );
};

export default FilterTabs;
