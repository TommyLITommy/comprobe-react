import React, { useState, useCallback } from 'react';
import { CloseOutlined } from '@ant-design/icons';
import type { ToastMessage } from '@/types';

let toastIdCounter = 0;

export function useToast() {
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const showToast = useCallback((title: string, message: string, type: ToastMessage['type'] = 'info', duration = 4000) => {
    const id = ++toastIdCounter;
    const toast: ToastMessage = { id, title, message, type, duration };
    setToasts(prev => [...prev, toast]);
    if (duration > 0) {
      setTimeout(() => {
        setToasts(prev => prev.filter(t => t.id !== id));
      }, duration);
    }
    return id;
  }, []);

  const closeToast = useCallback((id: number) => {
    setToasts(prev => prev.filter(t => t.id !== id));
  }, []);

  return { toasts, showToast, closeToast };
}

interface ToastContainerProps {
  toasts: ToastMessage[];
  onClose: (id: number) => void;
}

const ToastContainer: React.FC<ToastContainerProps> = ({ toasts, onClose }) => {
  const icons = { info: 'i', success: '✓', warning: '!', error: '✕' };
  const colors = {
    info: 'bg-[#0078d7]',
    success: 'bg-[#107c10]',
    warning: 'bg-[#ff8c00]',
    error: 'bg-[#d13438]',
  };

  return (
    <div className="fixed top-12 right-4 z-[9999] flex flex-col gap-2 pointer-events-none">
      {toasts.map(toast => (
        <div
          key={toast.id}
          className="pointer-events-auto relative flex items-start gap-2.5 p-2.5 pr-6 min-w-[240px] max-w-[360px] rounded border border-[#a0a0a0] shadow-lg"
          style={{ background: 'linear-gradient(to bottom, #ffffff, #f5f5f5)' }}
        >
          <div className={`w-5 h-5 rounded-full flex items-center justify-center shrink-0 text-white text-xs font-bold ${colors[toast.type]}`}>
            {icons[toast.type]}
          </div>
          <div className="flex-1 min-w-0">
            <div className="text-[13px] font-semibold text-[#333] mb-0.5">{toast.title}</div>
            <div className="text-xs text-[#666] leading-relaxed">{toast.message}</div>
          </div>
          <button
            className="absolute top-1.5 right-2 w-4 h-4 flex items-center justify-center rounded text-sm text-gray-500 hover:bg-gray-200 hover:text-gray-800"
            onClick={() => onClose(toast.id)}
          >
            <CloseOutlined className="text-xs" />
          </button>
        </div>
      ))}
    </div>
  );
};

export default ToastContainer;
