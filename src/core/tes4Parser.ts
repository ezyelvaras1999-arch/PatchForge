import {unzlibSync} from 'fflate';
import type {PluginInfo, RecordCategory, TesRecord} from '../types/skyrim';

const SUPPORTED_RECORDS = new Set<RecordCategory>([
  'WEAP',
  'ARMO',
  'SPEL',
  'PERK',
  'NPC_',
  'KYWD',
  'OTFT',
  'FACT',
  'RACE',
  'ALCH',
  'INGR',
  'BOOK',
  'AMMO',
  'SCRL',
  'MISC',
  'MGEF',
  'SHOU',
  'FLST',
  'PACK',
  'PROJ',
  'MOVT',
  'LVLI',
  'LVSP',
]);

const textDecoder = new TextDecoder('utf-8', {fatal: false});

function readAscii(bytes: Uint8Array, offset: number, length: number): string {
  let out = '';
  for (let i = 0; i < length; i++) {
    out += String.fromCharCode(bytes[offset + i]);
  }
  return out;
}

function readZString(bytes: Uint8Array, offset: number, maxLen: number): string {
  let end = offset;
  const limit = Math.min(bytes.length, offset + maxLen);
  while (end < limit && bytes[end] !== 0) {
    end++;
  }
  return textDecoder.decode(bytes.subarray(offset, end)).trim();
}

function formatHex(num: number): {shortHex: string; paddedHex: string} {
  const clean = num >>> 0;
  const shortHex = clean.toString(16).toUpperCase();
  const paddedHex = shortHex.padStart(8, '0');
  return {shortHex, paddedHex};
}

function parseSubrecords(
  payload: Uint8Array,
  recType: RecordCategory,
): {
  editorId: string;
  fullName: string;
  stats?: TesRecord['stats'];
} {
  let editorId = '';
  let fullName = '';
  const stats: NonNullable<TesRecord['stats']> = {};
  let hasStats = false;

  const view = new DataView(payload.buffer, payload.byteOffset, payload.byteLength);
  let pos = 0;
  let overrideNextSize: number | null = null;

  while (pos + 6 <= payload.length) {
    const subType = readAscii(payload, pos, 4);
    let subSize = view.getUint16(pos + 4, true);
    pos += 6;

    if (subType === 'XXXX') {
      if (pos + 4 <= payload.length) {
        overrideNextSize = view.getUint32(pos, true);
      }
      pos += subSize;
      continue;
    }

    if (overrideNextSize !== null) {
      subSize = overrideNextSize;
      overrideNextSize = null;
    }

    if (pos + subSize > payload.length) {
      break;
    }

    if (subType === 'EDID' && subSize > 0) {
      editorId = readZString(payload, pos, subSize);
    } else if (subType === 'FULL' && subSize > 0) {
      // Localized plugins store a 4-byte uint32 string table ID in FULL.
      // Only treat as inline text if it ends with null or contains printable ASCII/UTF-8.
      if (subSize !== 4 || payload[pos + 3] === 0) {
        const candidate = readZString(payload, pos, subSize);
        if (candidate && !/[\x00-\x08\x0E-\x1F]/.test(candidate)) {
          fullName = candidate;
        }
      }
    } else if (subType === 'DATA') {
      if (recType === 'WEAP' && subSize >= 10) {
        stats.value = view.getUint32(pos, true);
        stats.weight = Number(view.getFloat32(pos + 4, true).toFixed(2));
        stats.damage = view.getUint16(pos + 8, true);
        hasStats = true;
      } else if (recType === 'ARMO' && subSize >= 8) {
        stats.value = view.getUint32(pos, true);
        stats.weight = Number(view.getFloat32(pos + 4, true).toFixed(2));
        hasStats = true;
      } else if (recType === 'AMMO' && subSize >= 16) {
        stats.damage = Number(view.getFloat32(pos + 8, true).toFixed(1));
        stats.value = view.getUint32(pos + 12, true);
        hasStats = true;
      } else if ((recType === 'ALCH' || recType === 'INGR' || recType === 'MISC') && subSize >= 8) {
        stats.value = view.getUint32(pos, true);
        stats.weight = Number(view.getFloat32(pos + 4, true).toFixed(2));
        hasStats = true;
      } else if (recType === 'BOOK' && subSize >= 16) {
        stats.value = view.getUint32(pos + 8, true);
        stats.weight = Number(view.getFloat32(pos + 12, true).toFixed(2));
        hasStats = true;
      }
    } else if (subType === 'DNAM' && recType === 'ARMO' && subSize >= 4) {
      stats.armorRating = Number((view.getUint32(pos, true) / 100).toFixed(1));
      hasStats = true;
    }

    pos += subSize;
  }

  return {
    editorId,
    fullName,
    stats: hasStats ? stats : undefined,
  };
}

export interface ParsePluginResult {
  plugin: PluginInfo;
  records: TesRecord[];
}

export async function parseTes4Plugin(
  fileName: string,
  buffer: ArrayBuffer,
  loadOrderIndex = 0,
  modFolder?: string,
  onProgress?: (percent: number) => void,
): Promise<ParsePluginResult> {
  const bytes = new Uint8Array(buffer);
  const view = new DataView(buffer);
  const masters: string[] = [];
  let isMaster = fileName.toLowerCase().endsWith('.esm');
  const records: TesRecord[] = [];

  if (bytes.length < 24 || readAscii(bytes, 0, 4) !== 'TES4') {
    throw new Error(`O arquivo "${fileName}" não possui um cabeçalho TES4 válido de Skyrim.`);
  }

  // Parse TES4 header
  const tes4Size = view.getUint32(4, true);
  const tes4Flags = view.getUint32(8, true);
  if ((tes4Flags & 0x00000001) !== 0) {
    isMaster = true;
  }

  let headerPos = 24;
  const headerEnd = Math.min(bytes.length, 24 + tes4Size);
  while (headerPos + 6 <= headerEnd) {
    const subType = readAscii(bytes, headerPos, 4);
    const subSize = view.getUint16(headerPos + 4, true);
    headerPos += 6;
    if (headerPos + subSize > headerEnd) break;
    if (subType === 'MAST' && subSize > 0) {
      const masterName = readZString(bytes, headerPos, subSize);
      if (masterName) masters.push(masterName);
    }
    headerPos += subSize;
  }

  // Walk GRUPs and records iteratively using a stack of end offsets
  let pos = headerEnd;
  let processedSinceYield = 0;
  let lastProgressReport = 0;

  while (pos + 24 <= bytes.length) {
    const sig = readAscii(bytes, pos, 4);
    const size = view.getUint32(pos + 4, true);

    if (sig === 'GRUP') {
      // GRUP header is 24 bytes; its children start right after pos + 24
      if (size < 24) break;
      pos += 24;
      continue;
    }

    const flags = view.getUint32(pos + 8, true);
    const rawFormId = view.getUint32(pos + 12, true);
    const dataStart = pos + 24;
    const dataEnd = Math.min(bytes.length, dataStart + size);

    if (SUPPORTED_RECORDS.has(sig as RecordCategory) && size > 0) {
      const recType = sig as RecordCategory;
      let payload: Uint8Array | null = bytes.subarray(dataStart, dataEnd);

      // Handle zlib compressed record (0x00040000)
      if ((flags & 0x00040000) !== 0 && payload.length > 4) {
        try {
          payload = unzlibSync(payload.subarray(4));
        } catch {
          payload = null;
        }
      }

      if (payload) {
        const masterIndex = (rawFormId >>> 24) & 0xff;
        const localId = rawFormId & 0x00ffffff;
        const isOverride = masterIndex < masters.length;
        const sourcePlugin = isOverride ? masters[masterIndex] : fileName;
        const {shortHex, paddedHex} = formatHex(localId);
        const parsed = parseSubrecords(payload, recType);

        records.push({
          id: `${fileName}:${paddedHex}:${records.length}`,
          recordType: recType,
          localFormIdHex: shortHex,
          paddedFormIdHex: paddedHex,
          sourcePlugin,
          loadedFromPlugin: fileName,
          isOverride,
          editorId: parsed.editorId || `${recType}_${paddedHex}`,
          fullName: parsed.fullName || parsed.editorId || `${recType}_${shortHex}`,
          stats: parsed.stats,
        });
      }
    }

    pos = dataEnd;
    processedSinceYield++;

    if (processedSinceYield >= 1200) {
      processedSinceYield = 0;
      const pct = Math.min(99, Math.round((pos / bytes.length) * 100));
      if (onProgress && pct !== lastProgressReport) {
        lastProgressReport = pct;
        onProgress(pct);
      }
      await new Promise<void>((resolve) => setTimeout(resolve, 0));
    }
  }

  onProgress?.(100);

  return {
    plugin: {
      filename: fileName,
      enabled: true,
      loadOrderIndex,
      isMaster,
      masters,
      recordCount: records.length,
      modFolder,
    },
    records,
  };
}
