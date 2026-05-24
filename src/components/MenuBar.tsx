import React, { useState, useRef, useEffect } from 'react';
import { MENU_ITEMS } from '@/utils/constants';
import type { MenuItem } from '@/types';

interface MenuBarProps {
  onMenuAction: (menu: string, item: string) => void;
  onOpenFile: () => void;
}

const MenuBar: React.FC<MenuBarProps> = ({ onMenuAction, onOpenFile }) => {
  const [activeMenu, setActiveMenu] = useState<string | null>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setActiveMenu(null);
      }
    };
    document.addEventListener('click', handleClickOutside);
    return () => document.removeEventListener('click', handleClickOutside);
  }, []);

  const toggleMenu = (menu: string) => {
    setActiveMenu(activeMenu === menu ? null : menu);
  };

  const handleItemClick = (menuName: string, item: MenuItem) => {
    setActiveMenu(null);
    if (item.label === 'Open...' || item.label === 'Import Capture...') {
      onOpenFile();
    } else {
      onMenuAction(menuName, item.label);
    }
  };

  const menuNames = Object.keys(MENU_ITEMS) as Array<keyof typeof MENU_ITEMS>;

  return (
    <div ref={menuRef} className="bg-[#f5f5f5] border-b border-[#d4d4d4] px-1 flex items-center h-7 relative">
      {menuNames.map((menuName) => (
        <div key={menuName} className="relative">
          <div
            className={`
              px-3 py-0.5 text-xs cursor-pointer rounded-sm border border-transparent
              ${activeMenu === menuName ? 'bg-[#cce8ff] border-[#7ec2ff]' : 'hover:bg-[#e5f3ff] hover:border-[#a8d8ff]'}
            `}
            onClick={() => toggleMenu(menuName)}
          >
            {menuName.charAt(0).toUpperCase() + menuName.slice(1)}
          </div>
          {activeMenu === menuName && (
            <div className="absolute top-full left-0 bg-[#f5f5f5] border border-[#a0a0a0] shadow-lg min-w-[220px] z-50 py-0.5 rounded-sm">
              {MENU_ITEMS[menuName].map((item, idx) => (
                'separator' in item && item.separator ? (
                  <div key={idx} className="h-px bg-gradient-to-r from-transparent via-[#d0d0d0] to-transparent my-0.5 mx-1" />
                ) : (
                  <div
                    key={idx}
                    className="px-7 py-1 text-xs cursor-pointer text-[#333] hover:bg-gradient-to-b hover:from-[#e5f3ff] hover:to-[#cce8ff] hover:border hover:border-[#a8d8ff] hover:-mx-px relative flex items-center justify-between"
                    onClick={() => handleItemClick(menuName, item as import('@/types').MenuItem)}
                  >
                    <span className="absolute left-1.5 w-4 text-center">{'icon' in item ? item.icon || '' : ''}</span>
                    <span>{'label' in item ? item.label : ''}</span>
                    {'shortcut' in item && item.shortcut && (
                      <span className="text-[11px] text-gray-500 ml-4">{item.shortcut}</span>
                    )}
                  </div>
                )
              ))}
            </div>
          )}
        </div>
      ))}
    </div>
  );
};

export default MenuBar;
