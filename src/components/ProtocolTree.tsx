import React, { useState } from 'react';
import type { ByteRange, TreeNode } from '@/types';

interface ProtocolTreeProps {
  title: string;
  data: TreeNode[];
  width: number;
  selectedNodeKey?: string | null;
  onNodeSelect?: (range: ByteRange, nodeKey: string) => void;
}

function nodeKey(node: TreeNode, path: string): string {
  return `${path}|${node.label}`;
}

function getNodeRange(node: TreeNode): ByteRange | null {
  if (node.byteStart !== undefined && node.byteEnd !== undefined && node.byteEnd > node.byteStart) {
    return { start: node.byteStart, end: node.byteEnd };
  }
  return null;
}

const TreeNodeItem: React.FC<{
  node: TreeNode;
  level?: number;
  path: string;
  selectedNodeKey?: string | null;
  onNodeSelect?: (range: ByteRange, nodeKey: string) => void;
}> = ({ node, level = 0, path, selectedNodeKey, onNodeSelect }) => {
  const [expanded, setExpanded] = useState(node.expanded ?? true);
  const hasChildren = Array.isArray(node.children) && node.children.length > 0;
  const key = nodeKey(node, path);
  const isSelected = selectedNodeKey === key;
  const range = getNodeRange(node);

  const handleSelect = () => {
    if (!onNodeSelect) return;
    if (range) {
      onNodeSelect(range, key);
      return;
    }
    if (hasChildren && node.children) {
      for (const child of node.children) {
        const childRange = getNodeRange(child);
        if (childRange) {
          onNodeSelect(childRange, nodeKey(child, key));
          return;
        }
      }
    }
  };

  return (
    <div className="select-none">
      <div
        className={`flex items-center gap-2 py-1 cursor-pointer ${
          isSelected ? 'bg-[#cce5ff]' : 'hover:bg-[#e5f3ff]'
        } ${node.color || 'text-gray-700'}`}
        style={{ paddingLeft: `${level * 16 + 4}px` }}
        onClick={handleSelect}
      >
        <button
          type="button"
          className="w-3.5 h-3.5 inline-flex items-center justify-center flex-shrink-0 text-[10px] text-gray-500 hover:text-gray-800"
          onClick={(e) => {
            e.stopPropagation();
            if (hasChildren) setExpanded(!expanded);
          }}
          aria-label={hasChildren ? (expanded ? 'Collapse' : 'Expand') : undefined}
        >
          {hasChildren ? (expanded ? '▼' : '▶') : ''}
        </button>

        <span className="text-xs font-mono whitespace-nowrap text-left flex-1 overflow-hidden">
          {node.label}
        </span>
      </div>

      {hasChildren && expanded && (
        <div>
          {(node.children ?? []).map((child, idx) => (
            <TreeNodeItem
              key={`${key}-${idx}`}
              node={child}
              level={level + 1}
              path={key}
              selectedNodeKey={selectedNodeKey}
              onNodeSelect={onNodeSelect}
            />
          ))}
        </div>
      )}
    </div>
  );
};

const ProtocolTree: React.FC<ProtocolTreeProps> = ({
  title,
  data,
  width,
  selectedNodeKey,
  onNodeSelect,
}) => {
  return (
    <div
      className="flex flex-col bg-white border-r border-[#d4d4d4] overflow-hidden"
      style={{
        width: width,
        minWidth: 180,
        maxWidth: 400,
      }}
    >
      <div className="bg-gradient-to-b from-[#f5f5f5] to-[#e8e8e8] px-2 py-1.5 text-xs font-semibold text-gray-700 border-b border-[#d4d4d4] flex items-center gap-1.5">
        <svg className="w-3.5 h-3.5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
        </svg>
        <span className="whitespace-nowrap">{title}</span>
      </div>

      <div className="flex-1 overflow-auto p-1 text-xs win32-scrollbar">
        {data.map((node, idx) => (
          <TreeNodeItem
            key={`root-${idx}`}
            node={node}
            path={`root-${idx}`}
            selectedNodeKey={selectedNodeKey}
            onNodeSelect={onNodeSelect}
          />
        ))}
      </div>
    </div>
  );
};

export default ProtocolTree;
