// ==================== 增强版文件解析器 ====================

import type { HCIFrame, FileFormat, ParsedFile } from '@/types';
import { BTSNOOP_MAGIC, L2CAP_CHANNELS } from './constants';
import {
  buildHCIFrame,
  isValidHciPacketType,
  normalizeHciPacket,
  readUInt32BE,
  readBtsnoopTimestampUs,
} from './hciDecode';
import { applySdpChannelContext } from './protocol/sdpChannels';

const MIN_HEURISTIC_FRAMES = 20;

// 辅助函数：读取小端序32位整数
export function readUInt32LE(data: Uint8Array, offset: number): number {
  return data[offset] | (data[offset + 1] << 8) | (data[offset + 2] << 16) | (data[offset + 3] << 24);
}

export function readUInt16LE(data: Uint8Array, offset: number): number {
  return data[offset] | (data[offset + 1] << 8);
}

export function readUInt64LE(data: Uint8Array, offset: number): number {
  const low = readUInt32LE(data, offset);
  const high = readUInt32LE(data, offset + 4);
  return low + high * 0x100000000;
}

export function formatBytes(bytes: number): string {
  if (bytes === 0) return '0 Bytes';
  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
}

export function getChannelType(cid: number): string {
  return L2CAP_CHANNELS[cid] || 'Unknown (0x' + cid.toString(16).padStart(4, '0') + ')';
}

function magicAt(data: Uint8Array, offset: number): boolean {
  if (offset + 8 > data.length) return false;
  for (let i = 0; i < 8; i++) {
    if (data[offset + i] !== BTSNOOP_MAGIC[i]) return false;
  }
  return true;
}

/** 在文件中查找所有 btsnoop 魔数位置（ComProbe .cfa 常在非 0 偏移内嵌 btsnoop） */
export function findAllBtsnoopOffsets(data: Uint8Array): number[] {
  const offsets: number[] = [];
  for (let i = 0; i <= data.length - 16; i++) {
    if (magicAt(data, i)) offsets.push(i);
  }
  return offsets;
}

export function findBtsnoopOffset(data: Uint8Array): number {
  const all = findAllBtsnoopOffsets(data);
  return all.length > 0 ? all[0] : -1;
}

export interface BTSnoopFileInfo {
  version: number;
  datalink: number;
  useAndroidHeader: boolean;
  baseOffset: number;
}

function readBtsnoopFileHeader(data: Uint8Array, baseOffset = 0): BTSnoopFileInfo | null {
  if (!magicAt(data, baseOffset) || baseOffset + 16 > data.length) return null;
  return {
    version: readUInt32BE(data, baseOffset + 8),
    datalink: readUInt32BE(data, baseOffset + 12),
    useAndroidHeader: false,
    baseOffset,
  };
}

/** 检测 Android 25 字节 record 头（type 在标准头末尾，payload 无 H4 前缀） */
function detectAndroidRecordHeader(data: Uint8Array, fileInfo: BTSnoopFileInfo): boolean {
  const recordStart = fileInfo.baseOffset + 16;
  if (data.length < recordStart + 41) return false;

  const inclLen = readUInt32BE(data, recordStart + 4);
  const payloadStart = recordStart + 24;

  if (inclLen > 0 && inclLen < 4096 && payloadStart + inclLen <= data.length) {
    if (isValidHciPacketType(data[payloadStart])) {
      return false;
    }
  }

  const hciType = data[recordStart + 24];
  if (
    inclLen > 0 &&
    inclLen < 4096 &&
    isValidHciPacketType(hciType) &&
    recordStart + 25 + inclLen <= data.length
  ) {
    const bodyStart = recordStart + 25;
    if (hciType === 1 && inclLen >= 3 && data[bodyStart + 2] === inclLen - 3) {
      fileInfo.useAndroidHeader = true;
      return true;
    }
    if (hciType === 4 && inclLen >= 2 && data[bodyStart + 1] === inclLen - 2) {
      fileInfo.useAndroidHeader = true;
      return true;
    }
  }
  return false;
}

export function getFileFormatLabel(format: FileFormat, filename: string): string {
  const lower = filename.toLowerCase();
  if (format === 'btsnoop' && lower.endsWith('.cfa')) {
    return 'ComProbe CFA (BTSnoop HCI)';
  }
  const labels: Record<FileFormat, string> = {
    btsnoop: 'BTSnoop HCI Log',
    cfa: 'CFA Format (Frontline Capture)',
    cfa_gz: 'CFA Format (Compressed)',
    hci_log: 'HCI UART Log (Text)',
    unknown: 'Unknown Format',
  };
  return labels[format] ?? format;
}

export function detectFileType(data: Uint8Array, filename: string): FileFormat {
  if (findBtsnoopOffset(data) >= 0) return 'btsnoop';

  const lowerName = filename.toLowerCase();
  if (lowerName.endsWith('.cfa.gz')) return 'cfa_gz';
  if (lowerName.endsWith('.cfa')) return 'cfa';
  if (lowerName.endsWith('.log') || lowerName.endsWith('.hci') || lowerName.endsWith('.txt')) {
    return 'hci_log';
  }

  return 'unknown';
}

// ==================== BTSnoop 解析 ====================
export function parseBTSnoop(data: Uint8Array, baseOffset = 0): HCIFrame[] {
  const fileInfo = readBtsnoopFileHeader(data, baseOffset);
  if (!fileInfo) return [];

  detectAndroidRecordHeader(data, fileInfo);

  const frames: HCIFrame[] = [];
  let offset = baseOffset + 16;
  let frameNum = 1;
  const recordHeaderSize = fileInfo.useAndroidHeader ? 25 : 24;

  while (offset + recordHeaderSize <= data.length) {
    const inclLen = readUInt32BE(data, offset + 4);
    const flags = readUInt32BE(data, offset + 8);
    /** BTSnoop ts_usec：Symbian 纪元微秒，经 KUnixTimeBase 换算为 Unix 墙钟微秒 */
    const tsMicros = readBtsnoopTimestampUs(data, offset + 16);

    let payloadOffset = offset + recordHeaderSize;
    let explicitType: number | undefined;

    if (fileInfo.useAndroidHeader) {
      explicitType = data[offset + 24];
      if (!isValidHciPacketType(explicitType)) {
        break;
      }
    }

    offset += recordHeaderSize;

    if (inclLen === 0 || payloadOffset + inclLen > data.length) break;

    const rawPayload = data.slice(payloadOffset, payloadOffset + inclLen);
    offset = payloadOffset + inclLen;

    const hciData = normalizeHciPacket(
      rawPayload,
      fileInfo.datalink,
      flags,
      explicitType,
    );

    if (!hciData.length || !isValidHciPacketType(hciData[0])) {
      continue;
    }

    frames.push(
      buildHCIFrame({
        id: frameNum++,
        data: hciData,
        timestamp: tsMicros,
        flags,
      }),
    );
  }

  return frames;
}

/** 尝试文件中每一处 btsnoop，取帧数最多的结果 */
export function parseBestBtsnoop(data: Uint8Array): { frames: HCIFrame[]; offset: number } {
  const offsets = findAllBtsnoopOffsets(data);
  let bestFrames: HCIFrame[] = [];
  let bestOffset = 0;

  for (const off of offsets) {
    const frames = parseBTSnoop(data, off);
    if (frames.length > bestFrames.length) {
      bestFrames = frames;
      bestOffset = off;
    }
  }

  return { frames: bestFrames, offset: bestOffset };
}

// ==================== CFA 解析 ====================
function finalizeFrames(frames: HCIFrame[]): HCIFrame[] {
  return applySdpChannelContext(frames);
}

export function parseCFA(data: Uint8Array): { frames: HCIFrame[]; parseSource: string } {
  const btsnoop = parseBestBtsnoop(data);
  if (btsnoop.frames.length > 0) {
    const label =
      btsnoop.offset === 0
        ? 'BTSnoop HCI (file header)'
        : `BTSnoop HCI (embedded @ 0x${btsnoop.offset.toString(16)})`;
    return { frames: finalizeFrames(btsnoop.frames), parseSource: label };
  }

  const frames = tryCFAFormatV1(data);
  if (frames.length >= MIN_HEURISTIC_FRAMES) {
    return { frames: finalizeFrames(frames), parseSource: 'CFA heuristic V1' };
  }

  const framesV2 = tryCFAFormatV2(data);
  if (framesV2.length >= MIN_HEURISTIC_FRAMES) {
    return { frames: finalizeFrames(framesV2), parseSource: 'CFA heuristic scan' };
  }

  const framesRaw = tryCFARaw(data);
  if (framesRaw.length >= MIN_HEURISTIC_FRAMES) {
    return { frames: finalizeFrames(framesRaw), parseSource: 'Raw HCI stream scan' };
  }

  if (btsnoop.frames.length > 0) {
    return { frames: finalizeFrames(btsnoop.frames), parseSource: 'BTSnoop (partial)' };
  }

  return {
    frames: finalizeFrames(framesRaw),
    parseSource: framesRaw.length > 0 ? 'Raw HCI (low confidence)' : 'none',
  };
}

function pushRawHciFrame(frames: HCIFrame[], hciData: Uint8Array, timestamp: number, frameNum: { n: number }): void {
  if (!hciData.length || !isValidHciPacketType(hciData[0])) return;
  frames.push(
    buildHCIFrame({
      id: frameNum.n++,
      data: hciData,
      timestamp,
    }),
  );
}

function tryCFAFormatV1(data: Uint8Array): HCIFrame[] {
  if (findBtsnoopOffset(data) >= 0) return [];

  const frameNum = { n: 1 };
  const possibleHeaders = [0, 16, 32, 64, 128, 256];

  for (const headerSize of possibleHeaders) {
    if (headerSize >= data.length) continue;

    let offset = headerSize;
    let successCount = 0;

    for (let i = 0; i < 10 && offset < data.length - 10; i++) {
      if (offset + 7 <= data.length) {
        const frameLen = readUInt16LE(data, offset + 4);
        const hciType = data[offset + 6];
        if (frameLen > 0 && frameLen < 2000 && hciType >= 1 && hciType <= 4) {
          successCount++;
        }
      }
      offset += 8;
    }

    if (successCount >= 3) {
      offset = headerSize;
      const trial: HCIFrame[] = [];

      while (offset < data.length - 3) {
        let timestamp = 0;
        let frameLen = 0;
        let hciOffset = offset;

        if (offset + 7 <= data.length) {
          timestamp = readUInt32LE(data, offset);
          frameLen = readUInt16LE(data, offset + 4);
          hciOffset = offset + 6;

          if (frameLen > 0 && frameLen < 2000 && hciOffset + frameLen <= data.length) {
            const hciType = data[hciOffset];
            if (hciType >= 1 && hciType <= 4) {
              const hciData = data.slice(hciOffset, hciOffset + frameLen);
              pushRawHciFrame(trial, hciData, timestamp, frameNum);
              offset = hciOffset + frameLen;
              continue;
            }
          }
        }

        if (offset + 11 <= data.length) {
          timestamp = readUInt64LE(data, offset);
          frameLen = readUInt16LE(data, offset + 8);
          hciOffset = offset + 10;

          if (frameLen > 0 && frameLen < 2000 && hciOffset + frameLen <= data.length) {
            const hciType = data[hciOffset];
            if (hciType >= 1 && hciType <= 4) {
              const hciData = data.slice(hciOffset, hciOffset + frameLen);
              pushRawHciFrame(trial, hciData, timestamp, frameNum);
              offset = hciOffset + frameLen;
              continue;
            }
          }
        }

        offset++;
      }

      if (trial.length >= MIN_HEURISTIC_FRAMES) return trial;
      frameNum.n = 1;
    }
  }

  return [];
}

function sliceHciFrame(data: Uint8Array, offset: number, frameLen: number): Uint8Array | null {
  const total = 1 + frameLen;
  if (frameLen <= 0 || offset + total > data.length) return null;
  return data.slice(offset, offset + total);
}

function tryScanHciStream(data: Uint8Array, startOffset: number): HCIFrame[] {
  const frames: HCIFrame[] = [];
  let offset = startOffset;
  let frameNum = 1;

  while (offset < data.length) {
    const hciType = data[offset];
    if (hciType < 1 || hciType > 4) {
      offset++;
      continue;
    }

    const remaining = data.length - offset - 1;
    let frameLen = remaining;

    if (hciType === 2 && remaining >= 4) {
      frameLen = 4 + readUInt16LE(data, offset + 3);
    } else if (hciType === 1 && remaining >= 3) {
      frameLen = 3 + data[offset + 3];
    } else if (hciType === 4 && remaining >= 2) {
      frameLen = 2 + data[offset + 2];
    } else if (hciType === 3 && remaining >= 3) {
      frameLen = 3 + data[offset + 3];
    }

    if (frameLen <= 0 || frameLen > remaining || frameLen > 2000) {
      offset++;
      continue;
    }

    const hciData = sliceHciFrame(data, offset, frameLen);
    if (hciData) {
      frames.push(buildHCIFrame({ id: frameNum++, data: hciData, timestamp: 0 }));
    }
    offset += 1 + frameLen;
  }

  return frames;
}

function tryCFAFormatV2(data: Uint8Array): HCIFrame[] {
  let offset = 0;
  while (offset < data.length && (data[offset] < 1 || data[offset] > 4)) {
    offset++;
  }
  const frames = tryScanHciStream(data, offset);
  return frames.length >= MIN_HEURISTIC_FRAMES ? frames : [];
}

function tryCFARaw(data: Uint8Array): HCIFrame[] {
  let offset = 0;
  while (offset < data.length && (data[offset] < 1 || data[offset] > 4)) {
    offset++;
  }
  const frames = tryScanHciStream(data, offset);
  return frames.length >= MIN_HEURISTIC_FRAMES ? frames : [];
}

export function parseHCILog(data: Uint8Array): HCIFrame[] {
  const frames: HCIFrame[] = [];
  const text = new TextDecoder('utf-8', { fatal: false }).decode(data);
  const lines = text.split(/\r?\n/);
  let frameNum = 1;

  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed) continue;

    let hciType = 0;
    const lower = trimmed.toLowerCase();
    if (lower.includes('hci cmd') || lower.includes('hci command') || /\bcmd\b/.test(lower)) {
      hciType = 1;
    } else if (lower.includes('acl')) hciType = 2;
    else if (lower.includes('sco')) hciType = 3;
    else if (lower.includes('hci evt') || lower.includes('hci event') || /\bevt\b/.test(lower)) {
      hciType = 4;
    }

    const hexMatch = trimmed.match(/([0-9A-Fa-f]{2}[\s:]+){2,}[0-9A-Fa-f]{2}/);
    if (!hexMatch) continue;

    const bytes = hexMatch[0]
      .split(/[\s:]+/)
      .map((h) => parseInt(h, 16))
      .filter((b) => !Number.isNaN(b));

    if (bytes.length === 0) continue;

    let hciData: Uint8Array;
    if (hciType > 0 && !isValidHciPacketType(bytes[0])) {
      hciData = new Uint8Array([hciType, ...bytes]);
    } else if (isValidHciPacketType(bytes[0])) {
      hciData = new Uint8Array(bytes);
    } else {
      continue;
    }

    frames.push(buildHCIFrame({ id: frameNum++, data: hciData, timestamp: 0 }));
  }

  return frames;
}

export function parseGenericHCI(data: Uint8Array): HCIFrame[] {
  const embedded = parseBestBtsnoop(data);
  if (embedded.frames.length > 0) return embedded.frames;

  let offset = 0;
  while (offset < data.length && (data[offset] < 1 || data[offset] > 4)) {
    offset++;
  }
  return tryScanHciStream(data, offset);
}

export async function parseFileAsync(data: Uint8Array, filename: string): Promise<ParsedFile> {
  const lowerName = filename.toLowerCase();
  if (lowerName.endsWith('.gz') && !lowerName.endsWith('.cfa.gz')) {
    try {
      const ds = new DecompressionStream('gzip');
      const stream = new Blob([data.slice()]).stream().pipeThrough(ds);
      const buf = await new Response(stream).arrayBuffer();
      data = new Uint8Array(buf);
      filename = filename.replace(/\.gz$/i, '');
    } catch (e) {
      console.warn('gzip decompress failed', e);
    }
  } else if (lowerName.endsWith('.cfa.gz')) {
    try {
      const ds = new DecompressionStream('gzip');
      const stream = new Blob([data.slice()]).stream().pipeThrough(ds);
      const buf = await new Response(stream).arrayBuffer();
      data = new Uint8Array(buf);
    } catch (e) {
      console.warn('gzip decompress failed', e);
    }
  }

  return parseFile(data, filename);
}

export function parseFile(data: Uint8Array, filename: string): ParsedFile {
  const format = detectFileType(data, filename);
  let frames: HCIFrame[] = [];
  let parseSource = '';

  switch (format) {
    case 'btsnoop': {
      const result = parseBestBtsnoop(data);
      frames = result.frames;
      parseSource =
        result.offset === 0
          ? 'BTSnoop HCI (file header)'
          : `BTSnoop HCI (embedded @ 0x${result.offset.toString(16)})`;
      break;
    }
    case 'cfa':
    case 'cfa_gz': {
      const result = parseCFA(data);
      frames = result.frames;
      parseSource = result.parseSource;
      break;
    }
    case 'hci_log':
      frames = parseHCILog(data);
      parseSource = 'HCI text log';
      break;
    default:
      frames = parseGenericHCI(data);
      parseSource = frames.length > 0 ? 'Generic HCI / embedded BTSnoop' : 'none';
  }

  frames = finalizeFrames(frames);

  return { format, frames, filename, size: data.length, parseSource };
}
