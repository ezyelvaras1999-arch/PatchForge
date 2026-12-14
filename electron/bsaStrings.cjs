const fs = require('fs');
const zlib = require('zlib');

// Windows-1252 (CP1252) decode table for 0x80..0x9F
const CP1252_MAP = {
  0x80: 0x20ac, 0x82: 0x201a, 0x83: 0x0192, 0x84: 0x201e, 0x85: 0x2026,
  0x86: 0x2020, 0x87: 0x2021, 0x88: 0x02c6, 0x89: 0x2030, 0x8a: 0x0160,
  0x8b: 0x2039, 0x8c: 0x0152, 0x8e: 0x017d, 0x91: 0x2018, 0x92: 0x2019,
  0x93: 0x201c, 0x94: 0x201d, 0x95: 0x2022, 0x96: 0x2013, 0x97: 0x2014,
  0x98: 0x02dc, 0x99: 0x2122, 0x9a: 0x0161, 0x9b: 0x203a, 0x9c: 0x0153,
  0x9e: 0x017e, 0x9f: 0x0178,
};

function decodeWindows1252(buf, start = 0, end = buf.length) {
  let out = '';
  for (let i = start; i < end; i++) {
    const b = buf[i];
    if (b === 0) break;
    if (b < 0x80) {
      out += String.fromCharCode(b);
    } else if (b >= 0x80 && b <= 0x9f && CP1252_MAP[b]) {
      out += String.fromCharCode(CP1252_MAP[b]);
    } else {
      out += String.fromCharCode(b);
    }
  }
  return out;
}

function readZString1252(buf, offset, maxEnd) {
  let end = offset;
  while (end < maxEnd && buf[end] !== 0) {
    end++;
  }
  return {
    text: decodeWindows1252(buf, offset, end),
    nextOffset: end + 1,
  };
}

/**
 * Parses a Skyrim LE .STRINGS / .DLSTRINGS / .ILSTRINGS buffer into a Map<number, string>
 */
function parseStringTableBuffer(buf, isLengthPrefixed) {
  const map = new Map();
  if (!buf || buf.length < 8) return map;

  const count = buf.readUInt32LE(0);
  // Sanity limit
  if (count === 0 || 8 + count * 8 > buf.length) return map;

  const dataStart = 8 + count * 8;
  for (let i = 0; i < count; i++) {
    const entryOffset = 8 + i * 8;
    const stringId = buf.readUInt32LE(entryOffset);
    const relOffset = buf.readUInt32LE(entryOffset + 4);
    const absOffset = dataStart + relOffset;
    if (absOffset >= buf.length) continue;

    if (isLengthPrefixed) {
      if (absOffset + 4 > buf.length) continue;
      const len = buf.readUInt32LE(absOffset);
      const strStart = absOffset + 4;
      const strEnd = Math.min(buf.length, strStart + len);
      const text = decodeWindows1252(buf, strStart, strEnd).trim();
      if (text) map.set(stringId, text);
    } else {
      const {text} = readZString1252(buf, absOffset, buf.length);
      if (text.trim()) map.set(stringId, text.trim());
    }
  }

  return map;
}

/**
 * Reads Skyrim LE BSA (version 103 or 104) directory and exposes entry extraction.
 */
function openBsaArchive(filePath) {
  const fd = fs.openSync(filePath, 'r');
  try {
    const header = Buffer.allocUnsafe(36);
    const bytesRead = fs.readSync(fd, header, 0, 36, 0);
    if (bytesRead < 36) return null;

    if (header.toString('ascii', 0, 4) !== 'BSA\0') return null;
    const version = header.readUInt32LE(4);
    if (version !== 103 && version !== 104) return null;

    const dirOffset = header.readUInt32LE(8);
    const archiveFlags = header.readUInt32LE(12);
    const folderCount = header.readUInt32LE(16);
    const fileCount = header.readUInt32LE(20);
    const totalFolderNameLength = header.readUInt32LE(24);
    const totalFileNameLength = header.readUInt32LE(28);

    const defaultCompressed = (archiveFlags & 0x0004) !== 0;
    const embedFileNames = (archiveFlags & 0x0100) !== 0 && version === 104;

    const folderRecordSize = 16;
    const fileRecordSize = 16;
    const directorySize =
      folderCount * folderRecordSize +
      (folderCount + totalFolderNameLength) +
      fileCount * fileRecordSize +
      totalFileNameLength;

    if (directorySize <= 0 || directorySize > 256 * 1024 * 1024) return null;

    const dirBuf = Buffer.allocUnsafe(directorySize);
    fs.readSync(fd, dirBuf, 0, directorySize, dirOffset);

    const foldersMeta = [];
    let pos = 0;
    for (let i = 0; i < folderCount; i++) {
      if (pos + 16 > dirBuf.length) break;
      const count = dirBuf.readUInt32LE(pos + 8);
      foldersMeta.push({count});
      pos += 16;
    }

    const entries = [];
    const fileRecordQueue = [];

    for (let i = 0; i < foldersMeta.length; i++) {
      if (pos >= dirBuf.length) break;
      const nameLen = dirBuf[pos];
      pos += 1;
      const folderName = decodeWindows1252(dirBuf, pos, Math.min(dirBuf.length, pos + nameLen - 1))
        .replace(/\//g, '\\')
        .toLowerCase();
      pos += nameLen;

      const count = foldersMeta[i].count;
      for (let j = 0; j < count; j++) {
        if (pos + 16 > dirBuf.length) break;
        const sizeFlags = dirBuf.readUInt32LE(pos + 8);
        const offset = dirBuf.readUInt32LE(pos + 12);
        pos += 16;
        fileRecordQueue.push({
          folderName,
          sizeFlags,
          offset,
        });
      }
    }

    for (let i = 0; i < fileRecordQueue.length; i++) {
      if (pos >= dirBuf.length) break;
      const {text: fileName, nextOffset} = readZString1252(dirBuf, pos, dirBuf.length);
      pos = nextOffset;
      const rec = fileRecordQueue[i];
      const fullPath = rec.folderName ? `${rec.folderName}\\${fileName.toLowerCase()}` : fileName.toLowerCase();
      const rawSize = rec.sizeFlags & 0x3fffffff;
      const invertCompression = (rec.sizeFlags & 0x40000000) !== 0;
      const isCompressed = defaultCompressed ? !invertCompression : invertCompression;
      entries.push({
        path: fullPath,
        offset: rec.offset,
        size: rawSize,
        isCompressed,
      });
    }

    const entryMap = new Map();
    for (const e of entries) {
      entryMap.set(e.path, e);
    }

    return {
      filePath,
      entries,
      hasEntry(relPath) {
        return entryMap.has(relPath.replace(/\//g, '\\').toLowerCase());
      },
      readEntry(relPath) {
        const key = relPath.replace(/\//g, '\\').toLowerCase();
        const entry = entryMap.get(key);
        if (!entry || entry.size === 0) return null;

        const rfd = fs.openSync(filePath, 'r');
        try {
          const raw = Buffer.allocUnsafe(entry.size);
          const readCount = fs.readSync(rfd, raw, 0, entry.size, entry.offset);
          let slice = raw.subarray(0, readCount);

          if (embedFileNames && slice.length > 0) {
            const nameLen = slice[0];
            slice = slice.subarray(1 + nameLen);
          }

          if (entry.isCompressed) {
            if (slice.length <= 4) return null;
            // First 4 bytes = uncompressed size
            return zlib.inflateSync(slice.subarray(4));
          }
          return slice;
        } catch {
          return null;
        } finally {
          fs.closeSync(rfd);
        }
      },
    };
  } catch {
    return null;
  } finally {
    fs.closeSync(fd);
  }
}

module.exports = {
  decodeWindows1252,
  parseStringTableBuffer,
  openBsaArchive,
};
