import {unzlibSync} from 'fflate';

const CP1252_MAP: Record<number, number> = {
  0x80: 0x20ac, 0x82: 0x201a, 0x83: 0x0192, 0x84: 0x201e, 0x85: 0x2026,
  0x86: 0x2020, 0x87: 0x2021, 0x88: 0x02c6, 0x89: 0x2030, 0x8a: 0x0160,
  0x8b: 0x2039, 0x8c: 0x0152, 0x8e: 0x017d, 0x91: 0x2018, 0x92: 0x2019,
  0x93: 0x201c, 0x94: 0x201d, 0x95: 0x2022, 0x96: 0x2013, 0x97: 0x2014,
  0x98: 0x02dc, 0x99: 0x2122, 0x9a: 0x0161, 0x9b: 0x203a, 0x9c: 0x0153,
  0x9e: 0x017e, 0x9f: 0x0178,
};

export function decodeWindows1252(bytes: Uint8Array, start = 0, end = bytes.length): string {
  let out = '';
  for (let i = start; i < end; i++) {
    const b = bytes[i];
    if (b === 0) break;
    if (b >= 0x80 && b <= 0x9f && CP1252_MAP[b]) {
      out += String.fromCharCode(CP1252_MAP[b]);
    } else {
      out += String.fromCharCode(b);
    }
  }
  return out;
}

export function parseStringTable(bytes: Uint8Array, isLengthPrefixed: boolean): Map<number, string> {
  const map = new Map<number, string>();
  if (bytes.length < 8) return map;
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const count = view.getUint32(0, true);
  if (count === 0 || 8 + count * 8 > bytes.length) return map;

  const dataStart = 8 + count * 8;
  for (let i = 0; i < count; i++) {
    const off = 8 + i * 8;
    const id = view.getUint32(off, true);
    const rel = view.getUint32(off + 4, true);
    const abs = dataStart + rel;
    if (abs >= bytes.length) continue;

    if (isLengthPrefixed) {
      if (abs + 4 > bytes.length) continue;
      const len = view.getUint32(abs, true);
      const text = decodeWindows1252(bytes, abs + 4, Math.min(bytes.length, abs + 4 + len)).trim();
      if (text) map.set(id, text);
    } else {
      const text = decodeWindows1252(bytes, abs, bytes.length).trim();
      if (text) map.set(id, text);
    }
  }
  return map;
}

export interface BsaEntry {
  path: string;
  offset: number;
  size: number;
  isCompressed: boolean;
}

export interface ParsedBsaHandle {
  fileName: string;
  entries: BsaEntry[];
  readEntry: (relPath: string) => Uint8Array | null;
}

export function parseBsaBuffer(fileName: string, buffer: ArrayBuffer): ParsedBsaHandle | null {
  const bytes = new Uint8Array(buffer);
  if (bytes.length < 36) return null;
  const sig = String.fromCharCode(bytes[0], bytes[1], bytes[2], bytes[3]);
  if (sig !== 'BSA\0') return null;

  const view = new DataView(buffer);
  const version = view.getUint32(4, true);
  if (version !== 103 && version !== 104) return null;

  const dirOffset = view.getUint32(8, true);
  const archiveFlags = view.getUint32(12, true);
  const folderCount = view.getUint32(16, true);
  const fileCount = view.getUint32(20, true);
  const defaultCompressed = (archiveFlags & 0x0004) !== 0;
  const embedFileNames = (archiveFlags & 0x0100) !== 0 && version === 104;

  let pos = dirOffset;
  const folders: {count: number}[] = [];
  for (let i = 0; i < folderCount; i++) {
    if (pos + 16 > bytes.length) break;
    folders.push({count: view.getUint32(pos + 8, true)});
    pos += 16;
  }

  const queue: {folderName: string; sizeFlags: number; offset: number}[] = [];
  for (let i = 0; i < folders.length; i++) {
    if (pos >= bytes.length) break;
    const nameLen = bytes[pos++];
    const folderName = decodeWindows1252(bytes, pos, Math.min(bytes.length, pos + nameLen - 1))
      .replace(/\//g, '\\')
      .toLowerCase();
    pos += nameLen;

    for (let j = 0; j < folders[i].count; j++) {
      if (pos + 16 > bytes.length) break;
      queue.push({
        folderName,
        sizeFlags: view.getUint32(pos + 8, true),
        offset: view.getUint32(pos + 12, true),
      });
      pos += 16;
    }
  }

  const entryMap = new Map<string, BsaEntry>();
  const entries: BsaEntry[] = [];
  for (let i = 0; i < queue.length; i++) {
    if (pos >= bytes.length) break;
    let end = pos;
    while (end < bytes.length && bytes[end] !== 0) end++;
    const name = decodeWindows1252(bytes, pos, end).toLowerCase();
    pos = end + 1;
    const q = queue[i];
    const fullPath = q.folderName ? `${q.folderName}\\${name}` : name;
    const size = q.sizeFlags & 0x3fffffff;
    const invert = (q.sizeFlags & 0x40000000) !== 0;
    const isCompressed = defaultCompressed ? !invert : invert;
    const entry = {path: fullPath, offset: q.offset, size, isCompressed};
    entries.push(entry);
    entryMap.set(fullPath, entry);
  }

  return {
    fileName,
    entries,
    readEntry(relPath: string) {
      const key = relPath.replace(/\//g, '\\').toLowerCase();
      const entry = entryMap.get(key);
      if (!entry || entry.size === 0 || entry.offset + entry.size > bytes.length) return null;
      let slice = bytes.subarray(entry.offset, entry.offset + entry.size);
      if (embedFileNames && slice.length > 0) {
        slice = slice.subarray(1 + slice[0]);
      }
      if (entry.isCompressed) {
        if (slice.length <= 4) return null;
        try {
          return unzlibSync(slice.subarray(4));
        } catch {
          return null;
        }
      }
      return slice;
    },
  };
}
