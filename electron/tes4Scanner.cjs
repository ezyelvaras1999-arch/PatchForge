const fs = require('fs');
const path = require('path');
const zlib = require('zlib');
const {decodeWindows1252, parseStringTableBuffer, openBsaArchive} = require('./bsaStrings.cjs');

const SUPPORTED_RECORDS = new Set([
  'WEAP', 'ARMO', 'AMMO', 'PROJ', 'BOOK', 'MISC', 'SLGM', 'INGR', 'ALCH', 'SCRL',
  'SPEL', 'ENCH', 'MGEF', 'NPC_', 'RACE', 'OTFT', 'MOVT', 'CONT', 'LVLI', 'LVLN',
  'LVSP', 'COBJ', 'FLST', 'FACT', 'CELL', 'LCTN', 'ECZN', 'KYWD', 'PERK', 'SHOU',
  'CLAS', 'VTYP', 'ARMA', 'TXST', 'STAT', 'GLOB', 'PACK',
]);

const WEAP_ANIM_TYPES = [
  'handtohandmelee', 'onehandsword', 'onehanddagger', 'onehandaxe', 'onehandmace',
  'twohandsword', 'twohandaxe', 'bow', 'staff', 'crossbow',
];

const ACTOR_VALUES = {
  6: 'onehanded', 7: 'twohanded', 8: 'marksman', 9: 'block', 10: 'smithing',
  11: 'heavyarmor', 12: 'lightarmor', 13: 'pickpocket', 14: 'lockpicking',
  15: 'sneak', 16: 'alchemy', 17: 'speechcraft', 18: 'alteration',
  19: 'conjuration', 20: 'destruction', 21: 'illusion', 22: 'restoration',
  23: 'enchanting', 24: 'health', 25: 'magicka', 26: 'stamina',
};

function readZString(buf, offset, maxLen) {
  const limit = Math.min(buf.length, offset + maxLen);
  let end = offset;
  while (end < limit && buf[end] !== 0) end++;
  return decodeWindows1252(buf, offset, end).trim();
}

function formatHex(num) {
  const clean = num >>> 0;
  const shortHex = clean.toString(16).toUpperCase();
  const paddedHex = shortHex.padStart(8, '0');
  return {shortHex, paddedHex};
}

function resolveRawRef(rawFormId, masters, currentPlugin) {
  const clean = rawFormId >>> 0;
  if (clean === 0) return null;
  const masterIdx = (clean >>> 24) & 0xff;
  const localId = clean & 0x00ffffff;
  const owner = masterIdx < masters.length ? masters[masterIdx] : currentPlugin;
  const {shortHex, paddedHex} = formatHex(localId);
  return {
    owner,
    shortHex,
    paddedHex,
    ref: `${owner}|${shortHex}`,
  };
}

function extractBipedSlotsFromMask(mask) {
  const slots = [];
  for (let bit = 0; bit < 32; bit++) {
    if ((mask & (1 << bit)) !== 0) {
      slots.push(bit);
    }
  }
  return slots;
}

/**
 * Loads localized .STRINGS / .DLSTRINGS / .ILSTRINGS for a plugin from loose Data\Strings
 * or matching BSAs in priority order.
 */
function loadPluginStringTables(pluginName, vfsFiles, bsaCache, preferredLanguage = 'english') {
  const baseName = path.basename(pluginName, path.extname(pluginName)).toLowerCase();
  const langOrder = [preferredLanguage.toLowerCase(), 'portuguese', 'brazilian', 'spanish', 'english'];
  const uniqueLangs = Array.from(new Set(langOrder.filter(Boolean)));

  const combined = new Map();
  const suffixes = [
    {ext: 'strings', prefixed: false},
    {ext: 'dlstrings', prefixed: true},
    {ext: 'ilstrings', prefixed: true},
  ];

  // Pick winning language that exists
  let chosenLang = null;
  for (const lang of uniqueLangs) {
    const probeRel = `strings/${baseName}_${lang}.strings`;
    if (vfsFiles.has(probeRel)) {
      chosenLang = lang;
      break;
    }
    for (const [, bsa] of bsaCache) {
      if (bsa && bsa.hasEntry(probeRel)) {
        chosenLang = lang;
        break;
      }
    }
    if (chosenLang) break;
  }

  // Also fallback to ANY language matching strings/<baseName>_*.strings
  if (!chosenLang) {
    for (const rel of vfsFiles.keys()) {
      const m = rel.match(new RegExp(`^strings/${baseName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}_([a-z0-9_-]+)\\.strings$`));
      if (m) {
        chosenLang = m[1];
        break;
      }
    }
  }
  if (!chosenLang) {
    for (const [, bsa] of bsaCache) {
      if (!bsa) continue;
      for (const entry of bsa.entries) {
        const norm = entry.path.replace(/\\/g, '/');
        const m = norm.match(new RegExp(`^strings/${baseName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}_([a-z0-9_-]+)\\.strings$`));
        if (m) {
          chosenLang = m[1];
          break;
        }
      }
      if (chosenLang) break;
    }
  }

  if (!chosenLang) return combined;

  for (const {ext, prefixed} of suffixes) {
    const rel = `strings/${baseName}_${chosenLang}.${ext}`;
    let buf = null;

    if (vfsFiles.has(rel)) {
      try {
        buf = fs.readFileSync(vfsFiles.get(rel).fullPath);
      } catch {
        buf = null;
      }
    }

    if (!buf) {
      // Search matching plugin BSA first, then Skyrim - Interface.bsa, then others
      const candidateKeys = [];
      for (const key of bsaCache.keys()) {
        if (key.startsWith(`${baseName}.`) || key.startsWith(`${baseName} `)) {
          candidateKeys.unshift(key);
        } else if (key.includes('interface.bsa')) {
          candidateKeys.push(key);
        } else {
          candidateKeys.push(key);
        }
      }
      for (const key of candidateKeys) {
        const bsa = bsaCache.get(key);
        if (!bsa) continue;
        const data = bsa.readEntry(rel);
        if (data) {
          buf = data;
          break;
        }
      }
    }

    if (buf) {
      const table = parseStringTableBuffer(buf, prefixed);
      for (const [id, text] of table.entries()) {
        combined.set(id, text);
      }
    }
  }

  return combined;
}

function parseSubrecords(payload, recType, masters, currentPlugin, isLocalized, stringTable) {
  let editorId = '';
  let fullName = '';
  const keywords = [];
  const magicEffects = [];
  const referencedForms = [];
  const stats = {};
  let hasStats = false;
  const meta = {};

  let pos = 0;
  let overrideNextSize = null;

  while (pos + 6 <= payload.length) {
    const subType = payload.toString('ascii', pos, pos + 4);
    let subSize = payload.readUInt16LE(pos + 4);
    pos += 6;

    if (subType === 'XXXX') {
      if (pos + 4 <= payload.length) {
        overrideNextSize = payload.readUInt32LE(pos);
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
        const strId = payload.readUInt32LE(pos);
        if (strId !== 0 && stringTable && stringTable.has(strId)) {
          fullName = stringTable.get(strId);
        }
      } else if (subSize !== 4 || payload[pos + 3] === 0) {
        const candidate = readZString(payload, pos, subSize);
        if (candidate && !/[\x00-\x08\x0E-\x1F]/.test(candidate)) {
          fullName = candidate;
        }
      }
    } else if (subType === 'KWDA' && subSize >= 4) {
      for (let off = 0; off + 4 <= subSize; off += 4) {
        const resolved = resolveRawRef(payload.readUInt32LE(pos + off), masters, currentPlugin);
        if (resolved) keywords.push(resolved.ref);
      }
    } else if (subType === 'EFID' && subSize >= 4) {
      const resolved = resolveRawRef(payload.readUInt32LE(pos), masters, currentPlugin);
      if (resolved) magicEffects.push(resolved.ref);
    } else if (subType === 'MOD2' || subType === 'MODL') {
      if (recType === 'ARMO' && subType === 'MODL' && subSize === 4) {
        const resolved = resolveRawRef(payload.readUInt32LE(pos), masters, currentPlugin);
        if (resolved) referencedForms.push(resolved.ref);
      } else if (!meta.model && subSize > 0) {
        const pathStr = readZString(payload, pos, subSize);
        if (pathStr && pathStr.toLowerCase().includes('.nif')) {
          meta.model = pathStr;
        }
      }
    } else if (subType === 'DATA') {
      if (recType === 'WEAP' && subSize >= 10) {
        stats.value = payload.readUInt32LE(pos);
        stats.weight = Number(payload.readFloatLE(pos + 4).toFixed(2));
        stats.damage = payload.readUInt16LE(pos + 8);
        hasStats = true;
      } else if (recType === 'ARMO' && subSize >= 8) {
        stats.value = payload.readUInt32LE(pos);
        stats.weight = Number(payload.readFloatLE(pos + 4).toFixed(2));
        hasStats = true;
      } else if (recType === 'AMMO' && subSize >= 16) {
        const flags = payload[pos + 4];
        meta.isBolt = (flags & 0x04) === 0; // nonbolt flag in Skyrim AMMO
        stats.damage = Number(payload.readFloatLE(pos + 8).toFixed(1));
        stats.value = payload.readUInt32LE(pos + 12);
        hasStats = true;
      } else if ((recType === 'ALCH' || recType === 'INGR' || recType === 'MISC' || recType === 'SLGM') && subSize >= 8) {
        stats.value = payload.readUInt32LE(pos);
        stats.weight = Number(payload.readFloatLE(pos + 4).toFixed(2));
        hasStats = true;
      } else if (recType === 'BOOK' && subSize >= 16) {
        const flags = payload[pos];
        meta.teachesSpell = (flags & 0x04) !== 0;
        meta.isSkillBook = (flags & 0x01) !== 0;
        stats.value = payload.readUInt32LE(pos + 8);
        stats.weight = Number(payload.readFloatLE(pos + 12).toFixed(2));
        hasStats = true;
      } else if (recType === 'PROJ' && subSize >= 20) {
        meta.gravity = Number(payload.readFloatLE(pos + 4).toFixed(2));
        meta.speed = Number(payload.readFloatLE(pos + 8).toFixed(1));
        meta.range = Number(payload.readFloatLE(pos + 12).toFixed(1));
      } else if (recType === 'ECZN' && subSize >= 8) {
        meta.minLevel = payload.readInt8(pos + 6);
        meta.maxLevel = payload.readInt8(pos + 7);
      } else if (recType === 'CELL' && subSize >= 1) {
        const cflags = payload[pos];
        meta.isInterior = (cflags & 0x01) !== 0;
      }
    } else if (subType === 'DNAM') {
      if (recType === 'ARMO' && subSize >= 4) {
        stats.armorRating = Number((payload.readUInt32LE(pos) / 100).toFixed(1));
        hasStats = true;
      } else if (recType === 'WEAP' && subSize >= 16) {
        const animIdx = payload[pos];
        meta.animationType = WEAP_ANIM_TYPES[animIdx] || 'onehandsword';
        stats.speed = Number(payload.readFloatLE(pos + 4).toFixed(2));
        stats.reach = Number(payload.readFloatLE(pos + 8).toFixed(2));
        if (subSize >= 20) {
          const skillVal = payload.readInt32LE(pos + 16);
          if (ACTOR_VALUES[skillVal]) meta.skill = ACTOR_VALUES[skillVal];
        }
        hasStats = true;
      }
    } else if ((subType === 'BODT' || subType === 'BOD2') && recType === 'ARMO' && subSize >= 8) {
      const mask = payload.readUInt32LE(pos);
      meta.bipedSlots = extractBipedSlotsFromMask(mask);
      const typeIdx = subType === 'BODT' && subSize >= 12 ? payload.readUInt32LE(pos + 8) : payload.readUInt32LE(pos + 4);
      meta.armorType = typeIdx === 0 ? 'light' : typeIdx === 1 ? 'heavy' : 'clothing';
    } else if (subType === 'ACBS' && recType === 'NPC_' && subSize >= 24) {
      const acbsFlags = payload.readUInt32LE(pos);
      meta.gender = (acbsFlags & 0x01) !== 0 ? 'female' : 'male';
      meta.essential = (acbsFlags & 0x02) !== 0;
      meta.autoCalc = (acbsFlags & 0x10) !== 0;
      meta.unique = (acbsFlags & 0x20) !== 0;
      meta.pcLevelMult = (acbsFlags & 0x80) !== 0;
      meta.protected = (acbsFlags & 0x800) !== 0;
      meta.level = payload.readUInt16LE(pos + 16);
      meta.calcMin = payload.readUInt16LE(pos + 18);
      meta.calcMax = payload.readUInt16LE(pos + 20);
    } else if (subType === 'RNAM' && recType === 'NPC_' && subSize === 4) {
      const resolved = resolveRawRef(payload.readUInt32LE(pos), masters, currentPlugin);
      if (resolved) meta.race = resolved.ref;
    } else if (subType === 'CNAM') {
      if (recType === 'NPC_' && subSize === 4) {
        const resolved = resolveRawRef(payload.readUInt32LE(pos), masters, currentPlugin);
        if (resolved) meta.npcClass = resolved.ref;
      } else if (recType === 'COBJ' && subSize === 4) {
        const resolved = resolveRawRef(payload.readUInt32LE(pos), masters, currentPlugin);
        if (resolved) meta.createdObject = resolved.ref;
      }
    } else if (subType === 'DOFT' && recType === 'NPC_' && subSize === 4) {
      const resolved = resolveRawRef(payload.readUInt32LE(pos), masters, currentPlugin);
      if (resolved) meta.defaultOutfit = resolved.ref;
    } else if (subType === 'SNAM' && recType === 'NPC_' && subSize >= 4) {
      const resolved = resolveRawRef(payload.readUInt32LE(pos), masters, currentPlugin);
      if (resolved) {
        meta.factions = meta.factions || [];
        meta.factions.push(resolved.ref);
      }
    } else if (subType === 'BNAM' && recType === 'COBJ' && subSize === 4) {
      const resolved = resolveRawRef(payload.readUInt32LE(pos), masters, currentPlugin);
      if (resolved) meta.workbenchKeyword = resolved.ref;
    } else if (subType === 'CNTO' && (recType === 'NPC_' || recType === 'CONT' || recType === 'COBJ') && subSize >= 4) {
      const resolved = resolveRawRef(payload.readUInt32LE(pos), masters, currentPlugin);
      if (resolved) referencedForms.push(resolved.ref);
    } else if ((subType === 'INAM' && recType === 'OTFT') || (subType === 'LNAM' && recType === 'FLST')) {
      for (let off = 0; off + 4 <= subSize; off += 4) {
        const resolved = resolveRawRef(payload.readUInt32LE(pos + off), masters, currentPlugin);
        if (resolved) referencedForms.push(resolved.ref);
      }
    } else if (subType === 'LVLO' && (recType === 'LVLI' || recType === 'LVLN' || recType === 'LVSP') && subSize >= 8) {
      const resolved = resolveRawRef(payload.readUInt32LE(pos + 4), masters, currentPlugin);
      if (resolved) referencedForms.push(resolved.ref);
    } else if (subType === 'SPIT' && (recType === 'SPEL' || recType === 'SCRL') && subSize >= 12) {
      stats.value = payload.readUInt32LE(pos); // baseCost
      hasStats = true;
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

async function parsePluginFromDisk({
  fileName,
  filePath,
  loadOrderIndex,
  modFolder,
  vfsFiles,
  bsaCache,
  preferredLanguage,
}) {
  const buf = await fs.promises.readFile(filePath);
  if (buf.length < 24 || buf.toString('ascii', 0, 4) !== 'TES4') {
    throw new Error(`Invalid TES4 header in ${fileName}`);
  }

  const tes4Size = buf.readUInt32LE(4);
  const tes4Flags = buf.readUInt32LE(8);
  const isMaster = fileName.toLowerCase().endsWith('.esm') || (tes4Flags & 0x00000001) !== 0;
  const isLocalized = (tes4Flags & 0x00000080) !== 0;

  const masters = [];
  let headerPos = 24;
  const headerEnd = Math.min(buf.length, 24 + tes4Size);
  while (headerPos + 6 <= headerEnd) {
    const subType = buf.toString('ascii', headerPos, headerPos + 4);
    const subSize = buf.readUInt16LE(headerPos + 4);
    headerPos += 6;
    if (headerPos + subSize > headerEnd) break;
    if (subType === 'MAST' && subSize > 0) {
      const masterName = readZString(buf, headerPos, subSize);
      if (masterName) masters.push(masterName);
    }
    headerPos += subSize;
  }

  const stringTable = isLocalized
    ? loadPluginStringTables(fileName, vfsFiles, bsaCache, preferredLanguage)
    : null;

  const records = [];
  let pos = headerEnd;
  let yieldCount = 0;

  while (pos + 24 <= buf.length) {
    const sig = buf.toString('ascii', pos, pos + 4);
    const size = buf.readUInt32LE(pos + 4);

    if (sig === 'GRUP') {
      if (size < 24) break;
      pos += 24;
      continue;
    }

    const flags = buf.readUInt32LE(pos + 8);
    const rawFormId = buf.readUInt32LE(pos + 12);
    const dataStart = pos + 24;
    const dataEnd = Math.min(buf.length, dataStart + size);

    if (SUPPORTED_RECORDS.has(sig) && size > 0) {
      let payload = buf.subarray(dataStart, dataEnd);
      if ((flags & 0x00040000) !== 0 && payload.length > 4) {
        try {
          payload = zlib.inflateSync(payload.subarray(4));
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

        const parsed = parseSubrecords(payload, sig, masters, fileName, isLocalized, stringTable);

        records.push({
          id: `${sourcePlugin}|${paddedHex}`,
          recordType: sig,
          localFormIdHex: shortHex,
          paddedFormIdHex: paddedHex,
          sourcePlugin,
          loadedFromPlugin: fileName,
          isOverride,
          editorId: parsed.editorId || `${sig}_${paddedHex}`,
          fullName: parsed.fullName || parsed.editorId || `${sig}_${shortHex}`,
          keywords: parsed.keywords,
          magicEffects: parsed.magicEffects,
          referencedForms: parsed.referencedForms,
          stats: parsed.stats,
          meta: parsed.meta,
        });
      }
    }

    pos = dataEnd;
    yieldCount++;
    if (yieldCount >= 2500) {
      yieldCount = 0;
      await new Promise((r) => setImmediate(r));
    }
  }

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

function buildBsaCache(vfsFiles) {
  const cache = new Map();
  for (const [rel, info] of vfsFiles.entries()) {
    if (rel.endsWith('.bsa') && !rel.includes('/')) {
      const bsa = openBsaArchive(info.fullPath);
      if (bsa) cache.set(rel, bsa);
    }
  }
  return cache;
}

module.exports = {
  parsePluginFromDisk,
  buildBsaCache,
};
