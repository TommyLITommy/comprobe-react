export function u16le(data: Uint8Array, offset: number): number {
  return data[offset] | (data[offset + 1] << 8);
}

export function u16be(data: Uint8Array, offset: number): number {
  return (data[offset] << 8) | data[offset + 1];
}

export function hex8(value: number): string {
  return `0x${value.toString(16).padStart(2, '0')}`;
}

export function hex16(value: number): string {
  return `0x${value.toString(16).padStart(4, '0')}`;
}

export function bytesToHex(data: Uint8Array, maxBytes = data.length): string {
  const shown = data.slice(0, maxBytes);
  const hex = Array.from(shown)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join(' ');
  return data.length > maxBytes ? `${hex} ... (${data.length} B)` : hex;
}

export function bytesToAscii(data: Uint8Array): string {
  return Array.from(data)
    .map((b) => (b >= 0x20 && b <= 0x7e ? String.fromCharCode(b) : '.'))
    .join('');
}

export function printableText(data: Uint8Array): string {
  return Array.from(data)
    .filter((b) => b === 0x0d || b === 0x0a || (b >= 0x20 && b <= 0x7e))
    .map((b) => String.fromCharCode(b))
    .join('')
    .trim();
}
