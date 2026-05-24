import React from 'react';
import { Button, Select } from 'antd';
import {
  FileAddOutlined, FolderOpenOutlined, SaveOutlined,
  PlayCircleOutlined, StopOutlined, PauseOutlined,
  SearchOutlined, DownOutlined, UpOutlined,
  CodeOutlined, DownCircleOutlined, UpCircleOutlined,
} from '@ant-design/icons';

interface ToolbarProps {
  onOpenFile: () => void;
}

const Toolbar: React.FC<ToolbarProps> = ({ onOpenFile }) => {
  return (
    <div className="bg-gradient-to-b from-[#fafafa] to-[#f0f0f0] border-b border-[#d4d4d4] px-2 py-1 flex items-center gap-1 shadow-sm">
      <Button size="small" className="win32-btn" icon={<FileAddOutlined />} title="New" />
      <Button size="small" className="win32-btn" icon={<FolderOpenOutlined />} title="Open" onClick={onOpenFile} />
      <Button size="small" className="win32-btn" icon={<SaveOutlined />} title="Save" />
      <div className="w-px h-5 bg-[#d4d4d4] mx-1" />
      <Button size="small" className="win32-btn-pressed" icon={<PlayCircleOutlined className="text-green-600" />} title="Start Capture" />
      <Button size="small" className="win32-btn" icon={<StopOutlined className="text-red-600" />} title="Stop" />
      <Button size="small" className="win32-btn" icon={<PauseOutlined className="text-yellow-600" />} title="Pause" />
      <div className="w-px h-5 bg-[#d4d4d4] mx-1" />
      <Button size="small" className="win32-btn" icon={<SearchOutlined />} title="Find" />
      <Button size="small" className="win32-btn" icon={<DownOutlined />} title="Find Next" />
      <Button size="small" className="win32-btn" icon={<UpOutlined />} title="Find Previous" />
      <div className="w-px h-5 bg-[#d4d4d4] mx-1" />
      <Button size="small" className="win32-btn" icon={<CodeOutlined className="text-blue-600" />} title="Decode" />
      <Button size="small" className="win32-btn" icon={<DownCircleOutlined />} title="Expand All" />
      <Button size="small" className="win32-btn" icon={<UpCircleOutlined />} title="Collapse All" />
      <div className="flex-1" />
      <div className="flex items-center gap-2 text-xs text-gray-600 bg-white border border-[#d4d4d4] px-2 py-0.5 rounded">
        <span>Summary:</span>
        <Select
          size="small"
          variant='borderless'
          defaultValue="HCI"
          options={[
            { value: 'HCI', label: 'HCI' },
            { value: 'L2CAP', label: 'L2CAP' },
            { value: 'RFCOMM', label: 'RFCOMM' },
            { value: 'AVRCP', label: 'AVRCP' },
          ]}
          className="!text-xs"
        />
      </div>
      <span className="text-xs text-gray-500 ml-2">HCI UART with Auto-traverse</span>
    </div>
  );
};

export default Toolbar;
