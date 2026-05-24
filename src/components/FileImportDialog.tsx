import React, { useState, useCallback } from 'react';
import { Button, Progress } from 'antd';
import { InboxOutlined } from '@ant-design/icons';
import type { ParsedFile } from '@/types';
import { parseFileAsync, formatBytes, detectFileType, getFileFormatLabel } from '@/utils/parsers';

interface FileImportDialogProps {
  visible: boolean;
  onClose: () => void;
  onImport: (result: ParsedFile) => void;
}

const FileImportDialog: React.FC<FileImportDialogProps> = ({ visible, onClose, onImport }) => {
  const [file, setFile] = useState<File | null>(null);
  const [fileInfo, setFileInfo] = useState<{ name: string; size: string; type: string } | null>(null);
  const [progress, setProgress] = useState(0);
  const [isImporting, setIsImporting] = useState(false);
  const [importError, setImportError] = useState<string | null>(null);
  const [dragOver, setDragOver] = useState(false);

  const reset = useCallback(() => {
    setFile(null);
    setFileInfo(null);
    setProgress(0);
    setIsImporting(false);
    setImportError(null);
    setDragOver(false);
  }, []);

  const handleClose = useCallback(() => {
    reset();
    onClose();
  }, [reset, onClose]);

  const processFile = useCallback((selectedFile: File) => {
    setFile(selectedFile);
    setImportError(null);
    const reader = new FileReader();
    reader.onload = (e) => {
      const data = new Uint8Array(e.target?.result as ArrayBuffer);
      const format = detectFileType(data, selectedFile.name);
      setFileInfo({
        name: selectedFile.name,
        size: formatBytes(selectedFile.size),
        type: getFileFormatLabel(format, selectedFile.name),
      });
    };
    reader.readAsArrayBuffer(selectedFile);
  }, []);

  const handleFileSelect = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0];
    if (selectedFile) processFile(selectedFile);
  }, [processFile]);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    const droppedFile = e.dataTransfer.files[0];
    if (droppedFile) processFile(droppedFile);
  }, [processFile]);

  const startImport = useCallback(async () => {
    if (!file) return;
    setIsImporting(true);
    setImportError(null);
    setProgress(10);

    try {
      const buffer = await file.arrayBuffer();
      setProgress(40);
      const data = new Uint8Array(buffer);
      const result = await parseFileAsync(data, file.name);
      setProgress(100);

      if (result.frames.length === 0) {
        setImportError('未能从文件中解析出 HCI 帧。请确认文件为 ComProbe CFA / BTSnoop 捕获。');
        setIsImporting(false);
        return;
      }

      if (result.frames.length < 10) {
        setImportError(
          `仅解析到 ${result.frames.length} 帧（${result.parseSource || 'unknown'}），可能不是标准 BTSnoop。` +
            ' 若文件来自 ComProbe，请确认导出的是完整 .cfa 捕获文件。',
        );
        setIsImporting(false);
        return;
      }

      onImport(result);
      handleClose();
    } catch (err) {
      setImportError(err instanceof Error ? err.message : '导入失败');
      setIsImporting(false);
    }
  }, [file, onImport, handleClose]);

  if (!visible) return null;

  return (
    <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center" onClick={handleClose}>
      <div className="bg-gradient-to-b from-[#f5f5f5] to-[#e8e8e8] border border-[#a0a0a0] shadow-2xl rounded w-[480px] overflow-hidden" onClick={e => e.stopPropagation()}>
        <div className="bg-gradient-to-b from-[#0078d7] to-[#005a9e] text-white px-4 py-2 text-sm font-semibold flex items-center justify-between">
          <span>Import Capture File</span>
          <button className="hover:bg-white/20 px-1.5 rounded" onClick={handleClose}>×</button>
        </div>
        <div className="p-4">
          <div
            className={`border-2 border-dashed rounded p-8 text-center cursor-pointer transition-all ${
              dragOver ? 'border-[#0078d7] bg-[#e5f3ff]' : 'border-[#a0a0a0] bg-white hover:border-[#0078d7]'
            }`}
            onClick={() => document.getElementById('fileInput')?.click()}
            onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
            onDragLeave={() => setDragOver(false)}
            onDrop={handleDrop}
          >
            <InboxOutlined className="text-3xl mb-2 text-gray-400" />
            <div className="text-sm text-gray-600">Click to select or drag & drop a file</div>
            <div className="text-xs text-gray-400 mt-1">Supported: .cfa, .btsnoop, .cfa.gz, .log, .hci, .gz</div>
          </div>
          <input type="file" id="fileInput" className="hidden" accept=".cfa,.btsnoop,.log,.cfa.gz,.hci,.gz,.txt" onChange={handleFileSelect} />

          {fileInfo && (
            <div className="mt-3 p-2 bg-white border border-[#d4d4d4] rounded text-xs text-gray-600">
              <div><strong>File:</strong> {fileInfo.name}</div>
              <div><strong>Size:</strong> {fileInfo.size}</div>
              <div><strong>Type:</strong> {fileInfo.type}</div>
              <div><strong>Status:</strong> {isImporting ? 'Importing…' : 'Ready to import'}</div>
            </div>
          )}

          {importError && (
            <div className="mt-3 p-2 bg-red-50 border border-red-200 rounded text-xs text-red-700">
              {importError}
            </div>
          )}

          {isImporting && (
            <div className="mt-3">
              <Progress percent={progress} size="small" status="active" />
            </div>
          )}
        </div>
        <div className="px-4 py-3 border-t border-[#d4d4d4] flex justify-end gap-2">
          <Button size="small" onClick={handleClose}>Cancel</Button>
          <Button size="small" type="primary" disabled={!file || isImporting} onClick={startImport}>
            Import
          </Button>
        </div>
      </div>
    </div>
  );
};

export default FileImportDialog;
