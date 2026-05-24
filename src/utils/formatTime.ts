/** Unix 纪元微秒合理范围（2000–2100） */
const EPOCH_US_MIN = 946_684_800_000_000; // 2000-01-01 UTC
const EPOCH_US_MAX = 4_102_444_800_000_000; // ~2100

export function isBtsnoopEpochMicros(micros: number): boolean {
  return micros >= EPOCH_US_MIN && micros < EPOCH_US_MAX;
}

/** 捕获中第一个有效时间戳，用作相对时间基准 */
export function captureTimeBase(frames: { timestamp: number }[]): number {
  for (const f of frames) {
    if (f.timestamp > 0) return f.timestamp;
  }
  return 0;
}

/** 相对捕获起点的秒（Wireshark / ComProbe “Time since beginning”） */
export function formatTimestampDelta(micros: number, baseMicros = 0): string {
  if (micros <= 0) return '—';
  const deltaUs = baseMicros > 0 ? micros - baseMicros : micros;
  const seconds = deltaUs / 1_000_000;
  if (seconds >= 3600) {
    const h = Math.floor(seconds / 3600);
    const m = Math.floor((seconds % 3600) / 60);
    const s = (seconds % 60).toFixed(6);
    return `${h}:${String(m).padStart(2, '0')}:${s}`;
  }
  return seconds.toFixed(6);
}

/** BTSnoop 墙钟时间（本地时区） */
export function formatBtsnoopWallClock(micros: number): string {
  if (micros <= 0) return '—';
  if (!isBtsnoopEpochMicros(micros)) {
    return formatTimestampDelta(micros, 0);
  }
  const ms = Math.floor(micros / 1000);
  const frac = String(micros % 1_000_000).padStart(6, '0');
  const d = new Date(ms);
  const pad = (n: number, w = 2) => String(n).padStart(w, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}.${frac}`;
}

/** 表格列：优先墙钟；同一天可省略日期 */
export function formatTimestampForTable(micros: number, baseMicros = 0): string {
  if (micros <= 0) return '—';
  if (!isBtsnoopEpochMicros(micros)) {
    return formatTimestampDelta(micros, baseMicros);
  }
  const ms = Math.floor(micros / 1000);
  const frac = String(micros % 1_000_000).padStart(6, '0');
  const d = new Date(ms);
  const pad = (n: number) => String(n).padStart(2, '0');

  if (baseMicros > 0 && isBtsnoopEpochMicros(baseMicros)) {
    const base = new Date(Math.floor(baseMicros / 1000));
    const sameDay =
      d.getFullYear() === base.getFullYear() &&
      d.getMonth() === base.getMonth() &&
      d.getDate() === base.getDate();
    if (sameDay) {
      return `${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}.${frac}`;
    }
  }

  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}.${frac}`;
}

/** 表格 Time 列：墙钟 + 与上一帧的时间差（同微秒时标 (=)） */
export function formatTimestampForTableCell(
  micros: number,
  prevMicros: number | undefined,
  baseMicros = 0,
): string {
  const main = formatTimestampForTable(micros, baseMicros);
  if (micros <= 0 || prevMicros === undefined || prevMicros <= 0) return main;
  const gap = micros - prevMicros;
  if (gap === 0) return `${main} (=)`;
  if (gap > 0 && gap < 1_000_000) {
    if (gap < 1000) return `${main} (+${gap}µs)`;
    return `${main} (+${(gap / 1000).toFixed(3)}ms)`;
  }
  return main;
}

/** @deprecated 使用 formatTimestampForTable */
export function formatTimestampMicros(micros: number, baseMicros = 0): string {
  return formatTimestampForTable(micros, baseMicros);
}
