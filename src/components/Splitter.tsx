import React, { useRef, useEffect, useCallback } from 'react';

interface SplitterProps {
  direction: 'horizontal' | 'vertical';
  onResize: (delta: number) => void;
  className?: string;
}

const Splitter: React.FC<SplitterProps> = ({ direction, onResize, className = '' }) => {
  const isDragging = useRef(false);
  const startPos = useRef(0);

  const handleMouseDown = useCallback((e: React.MouseEvent) => {
    isDragging.current = true;
    startPos.current = direction === 'horizontal' ? e.clientY : e.clientX;
    document.body.style.cursor = direction === 'horizontal' ? 'row-resize' : 'col-resize';
    e.preventDefault();
  }, [direction]);

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      if (!isDragging.current) return;
      const currentPos = direction === 'horizontal' ? e.clientY : e.clientX;
      const delta = currentPos - startPos.current;
      startPos.current = currentPos;
      onResize(delta);
    };

    const handleMouseUp = () => {
      isDragging.current = false;
      document.body.style.cursor = '';
    };

    document.addEventListener('mousemove', handleMouseMove);
    document.addEventListener('mouseup', handleMouseUp);
    return () => {
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseup', handleMouseUp);
    };
  }, [direction, onResize]);

  return (
    <div
      className={`${
        direction === 'horizontal'
          ? 'h-1 cursor-row-resize hover:bg-[#a0a0a0]'
          : 'w-1 cursor-col-resize hover:bg-[#a0a0a0]'
      } bg-[#d4d4d4] transition-colors ${className}`}
      onMouseDown={handleMouseDown}
    />
  );
};

export default Splitter;
