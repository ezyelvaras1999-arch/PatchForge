import {unzlibSync} from 'fflate';
import type {PluginInfo, RecordCategory, TesRecord, TesRecordMeta} from '../types/skyrim';
import {decodeWindows1252, parseStringTable, type ParsedBsaHandle} from './bsaParser';

const SUPPORTED_RECORDS = new Set<RecordCategory>([
  'WEAP', 'ARMO', 'AMMO', 'PROJ', 'BOOK', 'MISC', 'SLGM', 'INGR', 'ALCH', 'SCRL',
  'SPEL', 'ENCH', 'MGEF', 'NPC_', 'RACE', 'OTFT', 'MOVT', 'CONT', 'LVLI', 'LVLN',
  'LVSP', 'COBJ', 'FLST', 'FACT', 'CELL', 'LCTN', 'ECZN', 'KYWD', 'PERK', 'SHOU',
  'CLAS', 'VTYP', 'ARMA', 'TXST', 'STAT', 'GLOB', 'PACK',
]);

const WEAP_ANIM_TYPES = [
  'handtohandmelee', 'onehandsword', 'onehanddagger', 'onehandaxe', 'onehandmace',
  'twohandsword', 'twohandaxe', 'bow', 'staff', 'crossbow',
];

function readAscii(bytes: Uint8Array, offset: number, length: number): string {
  let out = '';
  for (let i = 0; i < length; i++) {
    out += String.fromCharCode(bytes[offset + i]);
  }
  return out;
}

function readZString(bytes: Uint8Array, offset: number, maxLen: number): string {
  const limit = Math.min(bytes.length, offset + maxLen);
  let end = offset;
  while (end < limit && bytes[end] !== 0) end++;
  return decodeWindows1252(bytes, offset, end).trim();
}

function formatHex(num: number): {shortHex: string; paddedHex: string} {
  const clean = num >>> 0;
  const shortHex = clean.toString(16).toUpperCase();
  const paddedHex = shortHex.padStart(8, '0');
  return {shortHex, paddedHex};
}

function resolveRawRef(rawFormId: number, masters: string[], currentPlugin: string): string | null {
  const clean = rawFormId >>> 0;
  if (clean === 0) return null;
  const masterIdx = (clean >>> 24) & 0xff;
  const localId = clean & 0x00ffffff;
  const owner = masterIdx < masters.length ? masters[masterIdx] : currentPlugin;
  return `${owner}|${formatHex(localId).shortHex}`;
}

export function buildStringTableForPlugin(
  pluginName: string,
  looseStrings: Map<string, Uint8Array>,
  bsas: ParsedBsaHandle[],
): Map<number, string> | null {
  const baseName = pluginName.replace(/\.[^.]+$/, '').toLowerCase();
  const langs = ['portuguese', 'brazilian', 'spanish', 'english'];

  const findEntry = (rel: string): Uint8Array | null => {
    const norm = rel.replace(/\\/g, '/').toLowerCase();
    if (looseStrings.has(norm)) return looseStrings.get(norm)!;
    for (const bsa of bsas) {
      const data = bsa.readEntry(rel);
      if (data) return data;
    }
    return null;
  };

  let chosenLang: string | null = null;
  for (const lang of langs) {
    if (findEntry(`strings/${baseName}_${lang}.strings`)) {
      chosenLang = lang;
      break;
    }
  }
  if (!chosenLang) return null;

  const merged = new Map<number, string>();
  const s1 = findEntry(`strings/${baseName}_${chosenLang}.strings`);
  if (s1) {
    for (const [k, v] of parseStringTable(s1, false)) merged.set(k, v);
  }
  const s2 = findEntry(`strings/${baseName}_${chosenLang}.dlstrings`);
  if (s2) {
    for (const [k, v] of parseStringTable(s2, true)) merged.set(k, v);
  }
  const s3 = findEntry(`strings/${baseName}_${chosenLang}.ilstrings`);
  if (s3) {
    for (const [k, v] of parseStringTable(s3, true)) merged.set(k, v);
  }
  return merged;
}

function parseSubrecords(
  payload: Uint8Array,
  recType: RecordCategory,
  masters: string[],
  currentPlugin: string,
  isLocalized: boolean,
  stringTable: Map<number, string> | null,
): {
  editorId: string;
  fullName: string;
  keywords: string[];
  magicEffects: string[];
  referencedForms: string[];
  stats?: TesRecord['stats'];
  meta?: TesRecordMeta;
} {
  let editorId = '';
  let fullName = '';
  const keywords: string[] = [];
  const magicEffects: string[] = [];
  const referencedForms: string[] = [];
  const stats: NonNullable<TesRecord['stats']> = {};
  let hasStats = false;
  const meta: TesRecordMeta = {};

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

    if (pos + subSize > payload.length) break;

    if (subType === 'EDID' && subSize > 0) {
      editorId = readZString(payload, pos, subSize);
    } else if (subType === 'FULL' && subSize > 0) {
      if (isLocalized && subSize === 4) {
        const sid = view.getUint32(pos, true);
        if (sid !== 0 && stringTable?.has(sid)) {
          fullName = stringTable.get(sid) || '';
        }
      } else if (subSize !== 4 || payload[pos + 3] === 0) {
        const candidate = readZString(payload, pos, subSize);
        if (candidate && !/[\x00-\x08\x0E-\x1F]/.test(candidate)) {
          fullName = candidate;
        }
      }
    } else if (subType === 'KWDA' && subSize >= 4) {
      for (let off = 0; off + 4 <= subSize; off += 4) {
        const r = resolveRawRef(view.getUint32(pos + off, true), masters, currentPlugin);
        if (r) keywords.push(r);
      }
    } else if (subType === 'EFID' && subSize >= 4) {
      const r = resolveRawRef(view.getUint32(pos, true), masters, currentPlugin);
      if (r) magicEffects.push(r);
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
        meta.isBolt = (payload[pos + 4] & 0x04) === 0;
        stats.damage = Number(view.getFloat32(pos + 8, true).toFixed(1));
        stats.value = view.getUint32(pos + 12, true);
        hasStats = true;
      } else if (
        (recType === 'ALCH' || recType === 'INGR' || recType === 'MISC' || recType === 'SLGM') &&
        subSize >= 8
      ) {
        stats.value = view.getUint32(pos, true);
        stats.weight = Number(view.getFloat32(pos + 4, true).toFixed(2));
        hasStats = true;
      } else if (recType === 'BOOK' && subSize >= 16) {
        meta.teachesSpell = (payload[pos] & 0x04) !== 0;
        meta.isSkillBook = (payload[pos] & 0x01) !== 0;
        stats.value = view.getUint32(pos + 8, true);
        stats.weight = Number(view.getFloat32(pos + 12, true).toFixed(2));
        hasStats = true;
      } else if (recType === 'PROJ' && subSize >= 20) {
        meta.gravity = Number(view.getFloat32(pos + 4, true).toFixed(2));
        meta.speed = Number(view.getFloat32(pos + 8, true).toFixed(1));
        meta.range = Number(view.getFloat32(pos + 12, true).toFixed(1));
      } else if (recType === 'CELL' && subSize >= 1) {
        meta.isInterior = (payload[pos] & 0x01) !== 0;
      }
    } else if (subType === 'DNAM') {
      if (recType === 'ARMO' && subSize >= 4) {
        stats.armorRating = Number((view.getUint32(pos, true) / 100).toFixed(1));
        hasStats = true;
      } else if (recType === 'WEAP' && subSize >= 12) {
        meta.animationType = WEAP_ANIM_TYPES[payload[pos]] || 'onehandsword';
        stats.speed = Number(view.getFloat32(pos + 4, true).toFixed(2));
        stats.reach = Number(view.getFloat32(pos + 8, true).toFixed(2));
        hasStats = true;
      }
    } else if ((subType === 'BODT' || subType === 'BOD2') && recType === 'ARMO' && subSize >= 8) {
      const mask = view.getUint32(pos, true);
      const slots: number[] = [];
      for (let b = 0; b < 32; b++) {
        if ((mask & (1 << b)) !== 0) slots.push(b);
      }
      meta.bipedSlots = slots;
      const typeIdx = subType === 'BODT' && subSize >= 12 ? view.getUint32(pos + 8, true) : view.getUint32(pos + 4, true);
      meta.armorType = typeIdx === 0 ? 'light' : typeIdx === 1 ? 'heavy' : 'clothing';
    } else if (subType === 'ACBS' && recType === 'NPC_' && subSize >= 24) {
      const fl = view.getUint32(pos, true);
      meta.gender = (fl & 0x01) !== 0 ? 'female' : 'male';
      meta.essential = (fl & 0x02) !== 0;
      meta.autoCalc = (fl & 0x10) !== 0;
      meta.unique = (fl & 0x20) !== 0;
      meta.pcLevelMult = (fl & 0x80) !== 0;
      meta.protected = (fl & 0x800) !== 0;
      meta.level = view.getUint16(pos + 16, true);
    } else if (subType === 'RNAM' && recType === 'NPC_' && subSize === 4) {
      const r = resolveRawRef(view.getUint32(pos, true), masters, currentPlugin);
      if (r) meta.race = r;
    } else if (subType === 'DOFT' && recType === 'NPC_' && subSize === 4) {
      const r = resolveRawRef(view.getUint32(pos, true), masters, currentPlugin);
      if (r) meta.defaultOutfit = r;
    } else if (subType === 'SNAM' && recType === 'NPC_' && subSize >= 4) {
      const r = resolveRawRef(view.getUint32(pos, true), masters, currentPlugin);
      if (r) {
        meta.factions = meta.factions || [];
        meta.factions.push(r);
      }
    } else if (subType === 'BNAM' && recType === 'COBJ' && subSize === 4) {
      const r = resolveRawRef(view.getUint32(pos, true), masters, currentPlugin);
      if (r) meta.workbenchKeyword = r;
    }

    pos += subSize;
  }

  return {
    editorId,
    fullName,
    keywords,
    magicEffects,
    referencedForms,
    stats: hasStats ? stats : undefined,
    meta: Object.keys(meta).length > 0 ? meta : undefined,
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
  stringTable?: Map<number, string> | null,
): Promise<ParsePluginResult> {
  const bytes = new Uint8Array(buffer);
  const view = new DataView(buffer);
  const masters: string[] = [];
  let isMaster = fileName.toLowerCase().endsWith('.esm');
  const records: TesRecord[] = [];

  if (bytes.length < 24 || readAscii(bytes, 0, 4) !== 'TES4') {
    throw new Error(`Invalid TES4 header in "${fileName}".`);
  }

  const tes4Size = view.getUint32(4, true);
  const tes4Flags = view.getUint32(8, true);
  if ((tes4Flags & 0x00000001) !== 0) isMaster = true;
  const isLocalized = (tes4Flags & 0x00000080) !== 0;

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

  let pos = headerEnd;
  let processedSinceYield = 0;
  let lastProgressReport = 0;

  while (pos + 24 <= bytes.length) {
    const sig = readAscii(bytes, pos, 4);
    const size = view.getUint32(pos + 4, true);

    if (sig === 'GRUP') {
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
        const parsed = parseSubrecords(
          payload,
          recType,
          masters,
          fileName,
          isLocalized,
          stringTable || null,
        );

        records.push({
          id: `${sourcePlugin}|${paddedHex}`,
          recordType: recType,
          localFormIdHex: shortHex,
          paddedFormIdHex: paddedHex,
          sourcePlugin,
          loadedFromPlugin: fileName,
          isOverride,
          editorId: parsed.editorId || `${recType}_${paddedHex}`,
          fullName: parsed.fullName || parsed.editorId || `${recType}_${shortHex}`,
          keywords: parsed.keywords,
          magicEffects: parsed.magicEffects,
          referencedForms: parsed.referencedForms,
          stats: parsed.stats,
          meta: parsed.meta,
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
      isLocalized,
      masters,
      recordCount: records.length,
      modFolder,
    },
    records,
  };
}
