const fs = require('fs');
const os = require('os');
const path = require('path');
const {decodeWindows1252} = require('./bsaStrings.cjs');
const {buildBsaCache, parsePluginFromDisk} = require('./tes4Scanner.cjs');

function fileExists(p) {
  try {
    return fs.existsSync(p);
  } catch {
    return false;
  }
}

function isDir(p) {
  try {
    return fs.existsSync(p) && fs.statSync(p).isDirectory();
  } catch {
    return false;
  }
}

function readTextSafe(p) {
  const buf = fs.readFileSync(p);
  // Strip UTF-8 BOM if present, otherwise decode Latin-1/UTF-8 safely
  if (buf.length >= 3 && buf[0] === 0xef && buf[1] === 0xbb && buf[2] === 0xbf) {
    return buf.subarray(3).toString('utf-8');
  }
  const utf8 = buf.toString('utf-8');
  // If replacement character appears, decode as Windows-1252
  if (utf8.includes('\uFFFD')) {
    return decodeWindows1252(buf);
  }
  return utf8;
}

function parseIniSections(content) {
  const sections = {};
  let current = 'General';
  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith(';') || line.startsWith('#')) continue;
    const secMatch = line.match(/^\[([^\]]+)\]$/);
    if (secMatch) {
      current = secMatch[1];
      if (!sections[current]) sections[current] = {};
      continue;
    }
    const eqIdx = line.indexOf('=');
    if (eqIdx > 0) {
      const k = line.slice(0, eqIdx).trim();
      const v = line.slice(eqIdx + 1).trim();
      if (!sections[current]) sections[current] = {};
      sections[current][k] = v;
    }
  }
  return sections;
}

function parseByteArrayPath(val) {
  if (!val) return '';
  let clean = val.trim();
  if (clean.startsWith('@ByteArray(') && clean.endsWith(')')) {
    clean = clean.slice('@ByteArray('.length, -1);
  }
  return clean.replace(/\\\\/g, '\\').replace(/\//g, path.sep);
}

function resolveMo2Path(rawValue, mo2Root, baseDir) {
  if (!rawValue) return '';
  let expanded = parseByteArrayPath(rawValue);
  expanded = expanded.replace(/%BASE_DIR%/gi, baseDir || mo2Root);
  if (!path.isAbsolute(expanded)) {
    return path.resolve(mo2Root, expanded);
  }
  return path.normalize(expanded);
}

function parseModlistTxt(content) {
  const lines = content
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0 && !l.startsWith('#'));

  const modLines = lines.filter((l) => l.startsWith('+') || l.startsWith('-') || l.startsWith('*'));
  const total = modLines.length;
  return modLines.map((line, idx) => ({
    name: line.slice(1).trim(),
    enabled: line.startsWith('+') || line.startsWith('*'),
    priority: total - idx - 1,
    isSeparator: line.endsWith('_separator'),
  }));
}

function parsePluginsTxt(content) {
  const lines = content
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0 && !l.startsWith('#'));

  return lines.map((line, idx) => {
    const hasStar = line.startsWith('*');
    return {
      filename: hasStar ? line.slice(1).trim() : line,
      enabled: true,
      index: idx,
    };
  });
}

function getDocumentsSkyrimSkseDir() {
  const home = os.homedir();
  const candidates = [
    path.join(home, 'Documents', 'My Games', 'Skyrim', 'SKSE'),
    path.join(home, 'OneDrive', 'Documents', 'My Games', 'Skyrim', 'SKSE'),
  ];
  for (const c of candidates) {
    if (isDir(c)) return c;
  }
  return candidates[0];
}

function getPreferredGameLanguage() {
  const home = os.homedir();
  const iniCandidates = [
    path.join(home, 'Documents', 'My Games', 'Skyrim', 'Skyrim.ini'),
    path.join(home, 'OneDrive', 'Documents', 'My Games', 'Skyrim', 'Skyrim.ini'),
  ];
  for (const iniPath of iniCandidates) {
    if (fileExists(iniPath)) {
      const secs = parseIniSections(readTextSafe(iniPath));
      const lang = secs.General?.sLanguage || secs.general?.sLanguage;
      if (lang) return lang.trim().toLowerCase();
    }
  }
  return 'english';
}

function detectEnvironments() {
  const detected = [];
  const seenRoots = new Set();
  const home = os.homedir();
  const localAppData = process.env.LOCALAPPDATA || path.join(home, 'AppData', 'Local');
  const appData = process.env.APPDATA || path.join(home, 'AppData', 'Roaming');

  const addCandidate = (candidate) => {
    const key = path.normalize(candidate.rootPath).toLowerCase();
    if (seenRoots.has(key)) return;
    seenRoots.add(key);
    detected.push(candidate);
  };

  // 1. MO2 AppData instances
  const mo2AppData = path.join(localAppData, 'ModOrganizer');
  if (isDir(mo2AppData)) {
    for (const entry of fs.readdirSync(mo2AppData, {withFileTypes: true})) {
      if (!entry.isDirectory()) continue;
      const iniPath = path.join(mo2AppData, entry.name, 'ModOrganizer.ini');
      if (fileExists(iniPath)) {
        const secs = parseIniSections(readTextSafe(iniPath));
        const gameName = secs.General?.gameName || '';
        const gamePath = parseByteArrayPath(secs.General?.gamePath || '');
        if (
          gameName.toLowerCase().includes('skyrim') &&
          !gameName.toLowerCase().includes('special') &&
          !gameName.toLowerCase().includes('vr')
        ) {
          addCandidate({
            manager: 'MO2',
            label: `MO2 (${entry.name})`,
            rootPath: path.join(mo2AppData, entry.name),
            gamePath,
          });
        }
      }
    }
  }

  // 2. Common portable MO2 folders on Windows drives
  const commonMo2Folders = [
    'C:\\Modding\\MO2',
    'C:\\ModOrganizer2',
    'C:\\MO2',
    'D:\\Modding\\MO2',
    'D:\\MO2',
    'E:\\MO2',
    path.join(home, 'Desktop', 'MO2'),
    path.join(home, 'Documents', 'MO2'),
  ];
  for (const dir of commonMo2Folders) {
    if (fileExists(path.join(dir, 'ModOrganizer.ini'))) {
      const secs = parseIniSections(readTextSafe(path.join(dir, 'ModOrganizer.ini')));
      addCandidate({
        manager: 'MO2',
        label: `MO2 (${path.basename(dir)})`,
        rootPath: dir,
        gamePath: parseByteArrayPath(secs.General?.gamePath || ''),
      });
    }
  }

  // 3. Steam Skyrim LE Data folders + Vortex detection
  const skyrimDataPaths = [
    'C:\\Program Files (x86)\\Steam\\steamapps\\common\\Skyrim Legendary\\Data',
    'C:\\Program Files (x86)\\Steam\\steamapps\\common\\Skyrim\\Data',
    'D:\\SteamLibrary\\steamapps\\common\\Skyrim Legendary\\Data',
    'D:\\SteamLibrary\\steamapps\\common\\Skyrim\\Data',
    'E:\\SteamLibrary\\steamapps\\common\\Skyrim Legendary\\Data',
  ];

  for (const dataDir of skyrimDataPaths) {
    if (!isDir(dataDir)) continue;
    const hasVortexDeployment =
      fileExists(path.join(dataDir, 'vortex.deployment.json')) ||
      fileExists(path.join(dataDir, '__folder_managed_by_vortex'));
    addCandidate({
      manager: hasVortexDeployment ? 'Vortex' : 'Data',
      label: hasVortexDeployment ? 'Vortex (Skyrim LE Data)' : 'Skyrim LE (Data)',
      rootPath: dataDir,
      gamePath: path.dirname(dataDir),
    });
  }

  // 4. Vortex AppData staging probe
  const vortexSkyrimDir = path.join(appData, 'Vortex', 'skyrim');
  if (isDir(vortexSkyrimDir) && detected.every((d) => d.manager !== 'Vortex')) {
    addCandidate({
      manager: 'Vortex',
      label: 'Vortex (AppData Skyrim)',
      rootPath: vortexSkyrimDir,
      gamePath: '',
    });
  }

  return {
    candidates: detected,
    skseLogsDir: getDocumentsSkyrimSkseDir(),
    preferredLanguage: getPreferredGameLanguage(),
  };
}

function detectIniFrameworkFromRel(rel) {
  const norm = rel.replace(/\\/g, '/').toLowerCase();
  // OnlyPatch reads ANY file whose name contains ".ini" inside SkyPatcher/
  if (norm.includes('skse/plugins/skypatcher/')) {
    if (norm.includes('.ini')) return 'OnlyPatch';
    return null;
  }
  if (!norm.endsWith('.ini')) return null;
  if (norm.endsWith('_distr.ini')) return 'SPID';
  if (norm.endsWith('_kid.ini')) return 'KID';
  return null;
}

function walkDataTree(baseDir, originModName, targetVfsMap, existingIniList, hazardList, depth = 0) {
  if (depth > 8 || !isDir(baseDir)) return;
  let entries;
  try {
    entries = fs.readdirSync(baseDir, {withFileTypes: true});
  } catch {
    return;
  }

  for (const entry of entries) {
    const fullPath = path.join(baseDir, entry.name);
    if (entry.isDirectory()) {
      const lower = entry.name.toLowerCase();
      if (['meshes', 'textures', 'sound', 'music', 'video', 'interface', 'scripts', 'seq'].includes(lower)) {
        continue;
      }
      walkDataTree(fullPath, originModName, targetVfsMap, existingIniList, hazardList, depth + 1);
    } else if (entry.isFile()) {
      // Compute relative path inside Data/
      // handled by caller passing relBase, wait - let's compute in wrapper below
      void fullPath;
    }
  }
}

function collectDataFolderIntoVfs(dataRoot, originModName, vfsFiles, existingInisMap, skypatcherHazards) {
  if (!isDir(dataRoot)) return;

  function recurse(curDir, relPrefix, depth) {
    if (depth > 8) return;
    let items;
    try {
      items = fs.readdirSync(curDir, {withFileTypes: true});
    } catch {
      return;
    }
    for (const item of items) {
      const fullPath = path.join(curDir, item.name);
      const relPath = relPrefix ? `${relPrefix}/${item.name}` : item.name;
      const relLower = relPath.toLowerCase();

      if (item.isDirectory()) {
        const lowerName = item.name.toLowerCase();
        if (['meshes', 'textures', 'sound', 'music', 'video', 'interface', 'scripts', 'seq'].includes(lowerName)) {
          continue;
        }
        recurse(fullPath, relPath, depth + 1);
      } else if (item.isFile()) {
        vfsFiles.set(relLower, {
          relPath,
          fullPath,
          modName: originModName,
        });

        // Detect OnlyPatch hazardous non-.ini files containing ".ini" (e.g. .ini.bak)
        if (relLower.includes('skse/plugins/skypatcher/') && relLower.includes('.ini') && !relLower.endsWith('.ini')) {
          skypatcherHazards.push({
            modName: originModName,
            relativePath: `Data/${relPath}`,
            reason: 'backup_ini_read',
          });
        }

        const fw = detectIniFrameworkFromRel(relPath);
        if (fw) {
          existingInisMap.set(relLower, {
            id: `${originModName}:${relPath}`,
            modName: originModName,
            relativePath: `Data/${relPath}`,
            framework: fw,
            fullPath,
          });
        }
      }
    }
  }

  recurse(dataRoot, '', 0);
}

function resolveVortexDeployment(dataDir) {
  const depPath = path.join(dataDir, 'vortex.deployment.json');
  const map = new Map(); // lower relPath -> modName
  if (!fileExists(depPath)) return map;
  try {
    const parsed = JSON.parse(readTextSafe(depPath));
    const files = Array.isArray(parsed.files) ? parsed.files : [];
    for (const f of files) {
      if (f.relPath && f.source) {
        map.set(f.relPath.replace(/\\/g, '/').toLowerCase(), f.source);
      }
    }
  } catch {
    // Ignore malformed deployment file
  }
  return map;
}

function scanEnvironment(selectedRootPath, requestedProfile) {
  const normalizedRoot = path.normalize(selectedRootPath);
  if (!isDir(normalizedRoot)) {
    throw new Error(`Folder not found: ${normalizedRoot}`);
  }

  const localAppData = process.env.LOCALAPPDATA || path.join(os.homedir(), 'AppData', 'Local');
  const mo2IniPath = path.join(normalizedRoot, 'ModOrganizer.ini');

  let manager = 'Data';
  let gamePath = '';
  let dataDir = '';
  let modsDir = '';
  let profilesDir = '';
  let activeProfile = requestedProfile || '';
  let availableProfiles = [];

  if (fileExists(mo2IniPath)) {
    manager = 'MO2';
    const ini = parseIniSections(readTextSafe(mo2IniPath));
    const baseDir = resolveMo2Path(ini.Settings?.base_directory || '', normalizedRoot, normalizedRoot) || normalizedRoot;
    gamePath = resolveMo2Path(ini.General?.gamePath || '', normalizedRoot, baseDir);
    dataDir = gamePath ? path.join(gamePath, 'Data') : '';
    modsDir = resolveMo2Path(ini.Settings?.mods_directory || 'mods', normalizedRoot, baseDir);
    profilesDir = resolveMo2Path(ini.Settings?.profiles_directory || 'profiles', normalizedRoot, baseDir);

    if (!activeProfile) {
      activeProfile = parseByteArrayPath(ini.General?.selected_profile || 'Default') || 'Default';
    }
    if (isDir(profilesDir)) {
      availableProfiles = fs
        .readdirSync(profilesDir, {withFileTypes: true})
        .filter((d) => d.isDirectory())
        .map((d) => d.name);
      if (availableProfiles.length > 0 && !availableProfiles.includes(activeProfile)) {
        activeProfile = availableProfiles[0];
      }
    }
  } else {
    // Check if normalizedRoot is Skyrim root or Data folder or Vortex staging
    if (isDir(path.join(normalizedRoot, 'Data'))) {
      gamePath = normalizedRoot;
      dataDir = path.join(normalizedRoot, 'Data');
    } else {
      dataDir = normalizedRoot;
      gamePath = path.dirname(normalizedRoot);
    }

    if (
      fileExists(path.join(dataDir, 'vortex.deployment.json')) ||
      fileExists(path.join(dataDir, '__folder_managed_by_vortex'))
    ) {
      manager = 'Vortex';
    }
  }

  const vfsFiles = new Map();
  const existingInisMap = new Map();
  const skypatcherHazards = [];
  const mods = [];
  let pluginsOrderRaw = [];

  // Base Game Data first (lowest priority)
  if (isDir(dataDir)) {
    collectDataFolderIntoVfs(dataDir, manager === 'Vortex' ? 'Vortex / Skyrim Data' : 'Skyrim Data (Base)', vfsFiles, existingInisMap, skypatcherHazards);
  }

  if (manager === 'MO2' && activeProfile && isDir(profilesDir)) {
    const profilePath = path.join(profilesDir, activeProfile);
    const modlistPath = path.join(profilePath, 'modlist.txt');
    const loadorderPath = path.join(profilePath, 'loadorder.txt');
    const pluginsPath = path.join(profilePath, 'plugins.txt');

    if (fileExists(modlistPath)) {
      const parsedMods = parseModlistTxt(readTextSafe(modlistPath));
      // Sort ascending by priority so higher-priority mods overwrite lower ones in VFS
      const sortedAsc = [...parsedMods].sort((a, b) => a.priority - b.priority);
      for (const m of sortedAsc) {
        if (m.isSeparator) continue;
        const modFolder = path.join(modsDir, m.name);
        const modEntry = {
          id: m.name,
          name: m.name,
          enabled: m.enabled,
          priority: m.priority,
          hasSpidIni: false,
          hasKidIni: false,
          hasOnlyPatchIni: false,
          iniFiles: [],
          plugins: [],
        };
        if (m.enabled && isDir(modFolder)) {
          const beforeKeys = new Set(vfsFiles.keys());
          collectDataFolderIntoVfs(modFolder, m.name, vfsFiles, existingInisMap, skypatcherHazards);
          for (const [relLower, info] of vfsFiles.entries()) {
            if (info.modName === m.name && (!beforeKeys.has(relLower) || info.modName === m.name)) {
              if ((relLower.endsWith('.esp') || relLower.endsWith('.esm')) && !relLower.includes('/')) {
                modEntry.plugins.push(path.basename(info.relPath));
              }
            }
          }
        }
        mods.push(modEntry);
      }
      // Keep display order descending (highest priority or matching MO2)
      mods.sort((a, b) => a.priority - b.priority);
    }

    const loSource = fileExists(loadorderPath)
      ? readTextSafe(loadorderPath)
      : fileExists(pluginsPath)
        ? readTextSafe(pluginsPath)
        : '';
    if (loSource) {
      const activeSet = fileExists(pluginsPath)
        ? new Set(parsePluginsTxt(readTextSafe(pluginsPath)).map((p) => p.filename.toLowerCase()))
        : null;
      pluginsOrderRaw = parsePluginsTxt(loSource).map((p, idx) => ({
        filename: p.filename,
        enabled: activeSet
          ? activeSet.has(p.filename.toLowerCase()) ||
            ['skyrim.esm', 'update.esm'].includes(p.filename.toLowerCase())
          : p.enabled,
        index: idx,
      }));
    }
  } else {
    // Vortex / Direct Data mode
    const vortexDep = resolveVortexDeployment(dataDir);
    const modGroups = new Map();

    for (const [relLower, info] of vfsFiles.entries()) {
      const deployedOwner = vortexDep.get(relLower);
      if (deployedOwner) {
        info.modName = deployedOwner;
      }
      let m = modGroups.get(info.modName);
      if (!m) {
        m = {
          id: info.modName,
          name: info.modName,
          enabled: true,
          priority: modGroups.size,
          hasSpidIni: false,
          hasKidIni: false,
          hasOnlyPatchIni: false,
          iniFiles: [],
          plugins: [],
        };
        modGroups.set(info.modName, m);
      }
      if ((relLower.endsWith('.esp') || relLower.endsWith('.esm')) && !relLower.includes('/')) {
        const base = path.basename(info.relPath);
        if (!m.plugins.includes(base)) m.plugins.push(base);
      }
    }
    mods.push(...modGroups.values());

    const skyrimLocalDir = path.join(localAppData, 'Skyrim');
    const loPath = path.join(skyrimLocalDir, 'loadorder.txt');
    const plPath = path.join(skyrimLocalDir, 'plugins.txt');
    const loSource = fileExists(loPath)
      ? readTextSafe(loPath)
      : fileExists(plPath)
        ? readTextSafe(plPath)
        : '';
    if (loSource) {
      const activeSet = fileExists(plPath)
        ? new Set(parsePluginsTxt(readTextSafe(plPath)).map((p) => p.filename.toLowerCase()))
        : null;
      pluginsOrderRaw = parsePluginsTxt(loSource).map((p, idx) => ({
        filename: p.filename,
        enabled: activeSet
          ? activeSet.has(p.filename.toLowerCase()) ||
            ['skyrim.esm', 'update.esm'].includes(p.filename.toLowerCase())
          : p.enabled,
        index: idx,
      }));
    }
  }

  // Finalize Existing INIs & attach to mods
  const existingPatches = [];
  for (const [, iniMeta] of existingInisMap.entries()) {
    let rawContent = '';
    try {
      rawContent = readTextSafe(iniMeta.fullPath);
    } catch {
      rawContent = '';
    }
    const lines = rawContent
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter((l) => l.length > 0 && !l.startsWith(';') && !l.startsWith('#'));

    const patchObj = {
      id: iniMeta.id,
      modName: iniMeta.modName,
      relativePath: iniMeta.relativePath,
      framework: iniMeta.framework,
      lineCount: lines.length,
      rawContent,
      lines,
    };
    existingPatches.push(patchObj);

    const modRef = mods.find((m) => m.name === iniMeta.modName);
    if (modRef) {
      if (iniMeta.framework === 'SPID') modRef.hasSpidIni = true;
      if (iniMeta.framework === 'KID') modRef.hasKidIni = true;
      if (iniMeta.framework === 'OnlyPatch') modRef.hasOnlyPatchIni = true;
      modRef.iniFiles.push(patchObj);
    }
  }

  // Detect SKSE plugins and OnlyPatch.ini in VFS
  const skseDlls = {
    onlyPatchDll: vfsFiles.has('skse/plugins/onlypatch.dll'),
    skyPatcherConflictDll:
      vfsFiles.has('skse/plugins/skypatcher.dll') || vfsFiles.has('skse/plugins/skypatcher le.dll'),
    spidDll: vfsFiles.has('skse/plugins/po3_spellperkitemdistributor.dll'),
    kidDll: vfsFiles.has('skse/plugins/po3_keyworditemdistributor.dll'),
    tweaksDll: vfsFiles.has('skse/plugins/po3_tweaks.dll'),
    papyrusExtenderDll: vfsFiles.has('skse/plugins/po3_papyrusextender.dll'),
  };

  let onlyPatchIni = null;
  if (vfsFiles.has('skse/plugins/onlypatch.ini')) {
    const info = vfsFiles.get('skse/plugins/onlypatch.ini');
    try {
      const raw = readTextSafe(info.fullPath);
      onlyPatchIni = {
        filePath: info.fullPath,
        modName: info.modName,
        rawContent: raw,
        sections: parseIniSections(raw),
      };
    } catch {
      onlyPatchIni = null;
    }
  }

  // Build PluginInfo[] matching VFS files
  const plugins = [];
  const seenPlugins = new Set();

  for (const p of pluginsOrderRaw) {
    const vfsMatch = vfsFiles.get(p.filename.toLowerCase());
    if (!vfsMatch) continue;
    seenPlugins.add(p.filename.toLowerCase());
    plugins.push({
      filename: path.basename(vfsMatch.relPath),
      enabled: p.enabled,
      loadOrderIndex: plugins.length,
      isMaster: p.filename.toLowerCase().endsWith('.esm'),
      masters: [],
      recordCount: 0,
      modFolder: vfsMatch.modName,
      fullPath: vfsMatch.fullPath,
    });
  }

  // Add loose plugins in Data/VFS not listed in plugins.txt (mark inactive unless core ESM)
  for (const [relLower, info] of vfsFiles.entries()) {
    if (!relLower.includes('/') && (relLower.endsWith('.esp') || relLower.endsWith('.esm'))) {
      if (seenPlugins.has(relLower)) continue;
      plugins.push({
        filename: path.basename(info.relPath),
        enabled: pluginsOrderRaw.length === 0,
        loadOrderIndex: plugins.length,
        isMaster: relLower.endsWith('.esm'),
        masters: [],
        recordCount: 0,
        modFolder: info.modName,
        fullPath: info.fullPath,
      });
    }
  }

  return {
    manager,
    rootPath: normalizedRoot,
    gamePath,
    dataDir,
    modsDir,
    profilesDir,
    activeProfile,
    availableProfiles,
    preferredLanguage: getPreferredGameLanguage(),
    skseLogsDir: getDocumentsSkyrimSkseDir(),
    skseDlls,
    onlyPatchIni,
    skypatcherHazards,
    mods,
    plugins,
    existingPatches,
    vfsEntries: Array.from(vfsFiles.entries()),
  };
}

async function indexEnvironmentPlugins(scanResult, onProgress) {
  const vfsMap = new Map(scanResult.vfsEntries);
  const bsaCache = buildBsaCache(vfsMap);
  const activePlugins = scanResult.plugins.filter((p) => p.enabled && p.fullPath);

  // Key by creatorPlugin|paddedFormIdHex so overrides merge cleanly preserving creatorPlugin
  const mergedRecordMap = new Map();
  const updatedPlugins = [...scanResult.plugins];

  for (let i = 0; i < activePlugins.length; i++) {
    const plugin = activePlugins[i];
    onProgress?.({
      current: i + 1,
      total: activePlugins.length,
      filename: plugin.filename,
    });

    try {
      const parsed = await parsePluginFromDisk({
        fileName: plugin.filename,
        filePath: plugin.fullPath,
        loadOrderIndex: plugin.loadOrderIndex,
        modFolder: plugin.modFolder,
        vfsFiles: vfsMap,
        bsaCache,
        preferredLanguage: scanResult.preferredLanguage || 'english',
      });

      const idx = updatedPlugins.findIndex((p) => p.filename === plugin.filename);
      if (idx >= 0) {
        updatedPlugins[idx] = {
          ...updatedPlugins[idx],
          isMaster: parsed.plugin.isMaster,
          isLocalized: parsed.plugin.isLocalized,
          masters: parsed.plugin.masters,
          recordCount: parsed.plugin.recordCount,
        };
      }

      for (const rec of parsed.records) {
        const key = `${rec.sourcePlugin.toLowerCase()}|${rec.paddedFormIdHex}`;
        const prev = mergedRecordMap.get(key);
        if (!prev) {
          mergedRecordMap.set(key, rec);
        } else {
          // Override updates current winning attributes while keeping original creator sourcePlugin
          mergedRecordMap.set(key, {
            ...prev,
            loadedFromPlugin: rec.loadedFromPlugin,
            isOverride: true,
            editorId: rec.editorId && !rec.editorId.startsWith(`${rec.recordType}_`) ? rec.editorId : prev.editorId,
            fullName: rec.fullName && !rec.fullName.startsWith(`${rec.recordType}_`) ? rec.fullName : prev.fullName,
            keywords: rec.keywords.length > 0 ? rec.keywords : prev.keywords,
            magicEffects: rec.magicEffects.length > 0 ? rec.magicEffects : prev.magicEffects,
            referencedForms: rec.referencedForms.length > 0 ? rec.referencedForms : prev.referencedForms,
            stats: rec.stats ? {...prev.stats, ...rec.stats} : prev.stats,
            meta: rec.meta ? {...prev.meta, ...rec.meta} : prev.meta,
          });
        }
      }
    } catch {
      // Skip malformed plugin safely
    }
  }

  return {
    plugins: updatedPlugins,
    records: Array.from(mergedRecordMap.values()),
  };
}

function readSkseLogs(customDir) {
  const dir = customDir && isDir(customDir) ? customDir : getDocumentsSkyrimSkseDir();
  const targets = [
    {key: 'onlyPatch', file: 'OnlyPatch.log'},
    {key: 'spid', file: 'po3_SpellPerkItemDistributor.log'},
    {key: 'kid', file: 'po3_KeywordItemDistributor.log'},
    {key: 'papyrusExtender', file: 'po3_papyrusextender.log'},
  ];

  const logs = [];
  const diagnostics = [];

  for (const t of targets) {
    const fullPath = path.join(dir, t.file);
    if (!fileExists(fullPath)) continue;
    const raw = readTextSafe(fullPath);
    const lines = raw.split(/\r?\n/);

    let errors = 0;
    let warnings = 0;
    let changesApplied = 0;
    const highlights = [];

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      const lower = line.toLowerCase();

      if (t.key === 'onlyPatch') {
        if (lower.includes('stopped') || lower.includes('fault') || lower.includes('not the executable')) {
          errors++;
          highlights.push({line: i + 1, severity: 'error', text: line.trim()});
        } else if (lower.includes('invalid form id') || lower.includes('skipping config file')) {
          warnings++;
          highlights.push({line: i + 1, severity: 'warning', text: line.trim()});
        } else if (lower.includes('changed ')) {
          changesApplied++;
        } else if (lower.includes('editor ids:') || lower.includes('finished in')) {
          highlights.push({line: i + 1, severity: 'info', text: line.trim()});
        }
      } else if (t.key === 'kid') {
        if (lower.includes('0/') && lower.includes('matches')) {
          warnings++;
          highlights.push({line: i + 1, severity: 'warning', text: line.trim()});
        } else if (lower.includes('mergemapper')) {
          highlights.push({line: i + 1, severity: 'info', text: line.trim()});
        } else if (lower.includes('[error]') || lower.includes('fail')) {
          errors++;
          highlights.push({line: i + 1, severity: 'error', text: line.trim()});
        }
      } else if (t.key === 'spid') {
        if (lower.includes('[error]') || lower.includes('failed')) {
          errors++;
          highlights.push({line: i + 1, severity: 'error', text: line.trim()});
        } else if (lower.includes('po3_tweaks') || lower.includes('outfit') || lower.includes('cleared')) {
          highlights.push({line: i + 1, severity: 'info', text: line.trim()});
        }
      }
    }

    diagnostics.push({
      key: t.key,
      filename: t.file,
      errors,
      warnings,
      changesApplied,
      highlights: highlights.slice(0, 80),
    });

    logs.push({
      key: t.key,
      filename: t.file,
      fullPath,
      lineCount: lines.length,
      rawContent: raw.slice(0, 250_000),
    });
  }

  return {
    directory: dir,
    logs,
    diagnostics,
  };
}

function saveOnlyPatchIniFile(filePath, rawContent) {
  if (!filePath) throw new Error('OnlyPatch.ini path not provided');
  fs.mkdirSync(path.dirname(filePath), {recursive: true});
  // Write UTF-8 without BOM + CRLF
  fs.writeFileSync(filePath, rawContent.replace(/\r?\n/g, '\r\n'), {encoding: 'utf-8'});
  return {ok: true, filePath};
}

function applyPatchFilesToDisk({
  manager,
  targetRootPath,
  modsDir,
  profilesDir,
  activeProfile,
  packName,
  packVersion,
  packAuthor,
  files,
  includeMetaIni,
  activateInMo2,
}) {
  const safeName = (packName || 'PatchForge_SkyrimLE').replace(/[<>:"/\\|?*]/g, '_').trim();
  let destRoot = targetRootPath;

  if (manager === 'MO2' && modsDir) {
    destRoot = path.join(modsDir, safeName);
  }

  fs.mkdirSync(destRoot, {recursive: true});

  const written = [];
  for (const file of files) {
    const rel = file.path.replace(/^Data[\\/]/i, '').replace(/\\/g, path.sep);
    const fullTarget = path.join(destRoot, rel);
    fs.mkdirSync(path.dirname(fullTarget), {recursive: true});
    // Strict UTF-8 WITHOUT BOM and CRLF line endings
    fs.writeFileSync(fullTarget, file.content.replace(/\r?\n/g, '\r\n'), {encoding: 'utf-8'});
    written.push(fullTarget);
  }

  if (manager === 'MO2' && includeMetaIni) {
    const metaContent = [
      '[General]',
      'modid=0',
      `version=${packVersion || '1.0.0'}`,
      `newestVersion=${packVersion || '1.0.0'}`,
      'category="24,"',
      'nexusFileStatus=1',
      `comments=Skyrim LE PatchForge (${files.length} INI)`,
      `notes=Author: ${packAuthor || 'PatchForge'}`,
      'nexusDescription=Automated SPID / KID / OnlyPatch package for Skyrim LE.',
      '',
      '[installedFiles]',
      'size=0',
      '',
    ].join('\r\n');
    const metaPath = path.join(destRoot, 'meta.ini');
    fs.writeFileSync(metaPath, metaContent, {encoding: 'utf-8'});
    written.push(metaPath);
  }

  let activatedModlist = false;
  if (manager === 'MO2' && activateInMo2 && profilesDir && activeProfile) {
    const modlistPath = path.join(profilesDir, activeProfile, 'modlist.txt');
    if (fileExists(modlistPath)) {
      const current = readTextSafe(modlistPath);
      const lines = current.split(/\r?\n/);
      const existsIdx = lines.findIndex(
        (l) => l.trim().slice(1).toLowerCase() === safeName.toLowerCase(),
      );
      if (existsIdx === -1) {
        // Backup OUTSIDE any SkyPatcher folder
        fs.writeFileSync(`${modlistPath}.patchforge-backup`, current, {encoding: 'utf-8'});
        // Top of modlist.txt = highest priority in MO2
        const firstModIdx = lines.findIndex((l) => l.trim().startsWith('+') || l.trim().startsWith('-'));
        if (firstModIdx >= 0) {
          lines.splice(firstModIdx, 0, `+${safeName}`);
        } else {
          lines.push(`+${safeName}`);
        }
        fs.writeFileSync(modlistPath, lines.join('\r\n'), {encoding: 'utf-8'});
        activatedModlist = true;
      } else if (lines[existsIdx].trim().startsWith('-')) {
        fs.writeFileSync(`${modlistPath}.patchforge-backup`, current, {encoding: 'utf-8'});
        lines[existsIdx] = `+${safeName}`;
        fs.writeFileSync(modlistPath, lines.join('\r\n'), {encoding: 'utf-8'});
        activatedModlist = true;
      }
    }
  }

  return {
    destRoot,
    writtenCount: written.length,
    written,
    activatedModlist,
  };
}

module.exports = {
  detectEnvironments,
  scanEnvironment,
  indexEnvironmentPlugins,
  readSkseLogs,
  saveOnlyPatchIniFile,
  applyPatchFilesToDisk,
};
