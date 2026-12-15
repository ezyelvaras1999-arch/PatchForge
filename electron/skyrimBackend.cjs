const fs = require('fs');
const os = require('os');
const path = require('path');
const {execFileSync} = require('child_process');
const {decodeWindows1252} = require('./bsaStrings.cjs');
const {buildBsaCache, parsePluginFromDisk} = require('./tes4Scanner.cjs');

function fileExists(p) {
  try {
    return Boolean(p) && fs.existsSync(p) && fs.statSync(p).isFile();
  } catch {
    return false;
  }
}

function isDir(p) {
  try {
    return Boolean(p) && fs.existsSync(p) && fs.statSync(p).isDirectory();
  } catch {
    return false;
  }
}

function readTextSafe(p) {
  const buf = fs.readFileSync(p);
  if (buf.length >= 3 && buf[0] === 0xef && buf[1] === 0xbb && buf[2] === 0xbf) {
    return buf.subarray(3).toString('utf-8');
  }
  const utf8 = buf.toString('utf-8');
  if (utf8.includes('\uFFFD')) {
    return decodeWindows1252(buf);
  }
  return utf8;
}

/**
 * Reads VS_FIXEDFILEINFO from a Windows PE (.exe / .dll) file without external tools.
 */
function readPeVersion(exePath) {
  if (!fileExists(exePath)) return '';
  try {
    const stat = fs.statSync(exePath);
    // Read up to 4 MB from tail/whole file (version resource lives in .rsrc near end of TESV.exe)
    const maxRead = Math.min(stat.size, 6 * 1024 * 1024);
    const startPos = Math.max(0, stat.size - maxRead);
    const fd = fs.openSync(exePath, 'r');
    const buf = Buffer.allocUnsafe(maxRead);
    fs.readSync(fd, buf, 0, maxRead, startPos);
    fs.closeSync(fd);

    // Search for VS_FIXEDFILEINFO signature 0xFEEF04BD (little-endian: BD 04 EF FE)
    const idx = buf.indexOf(Buffer.from([0xbd, 0x04, 0xef, 0xfe]));
    if (idx >= 0 && idx + 20 <= buf.length) {
      const ms = buf.readUInt32LE(idx + 8);
      const ls = buf.readUInt32LE(idx + 12);
      const major = (ms >>> 16) & 0xffff;
      const minor = ms & 0xffff;
      const build = (ls >>> 16) & 0xffff;
      const rev = ls & 0xffff;
      return `${major}.${minor}.${build}.${rev}`;
    }
  } catch {
    // Ignore PE read failures
  }
  return '';
}

function queryWindowsRegValue(regKey, valueName) {
  if (process.platform !== 'win32') return '';
  try {
    const out = execFileSync('reg', ['query', regKey, '/v', valueName], {
      encoding: 'utf-8',
      timeout: 1500,
      windowsHide: true,
    });
    const lines = out.split(/\r?\n/);
    for (const line of lines) {
      const m = line.match(new RegExp(`${valueName}\\s+REG_\\w+\\s+(.+)$`, 'i'));
      if (m) return m[1].trim();
    }
  } catch {
    // Ignore missing registry keys
  }
  return '';
}

function getSteamLibraryGameFolders() {
  const found = [];
  const steamRoots = [];

  const regSteam = queryWindowsRegValue('HKCU\\Software\\Valve\\Steam', 'SteamPath');
  if (regSteam) steamRoots.push(path.normalize(regSteam));
  steamRoots.push('C:\\Program Files (x86)\\Steam', 'C:\\Program Files\\Steam');

  for (const sRoot of steamRoots) {
    const vdfPath = path.join(sRoot, 'steamapps', 'libraryfolders.vdf');
    const libRoots = new Set([sRoot]);
    if (fileExists(vdfPath)) {
      try {
        const text = readTextSafe(vdfPath);
        const matches = text.matchAll(/"path"\s+"([^"]+)"/gi);
        for (const m of matches) {
          libRoots.add(path.normalize(m[1].replace(/\\\\/g, '\\')));
        }
      } catch {
        // ignore
      }
    }

    for (const lib of libRoots) {
      for (const folderName of ['Skyrim', 'Skyrim Legendary']) {
        const candidate = path.join(lib, 'steamapps', 'common', folderName);
        if (isDir(candidate) && fileExists(path.join(candidate, 'TESV.exe'))) {
          found.push(candidate);
        }
      }
    }
  }
  return found;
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

function getDocumentsSkyrimDir() {
  const home = os.homedir();
  const candidates = [
    path.join(home, 'Documents', 'My Games', 'Skyrim'),
    path.join(home, 'OneDrive', 'Documents', 'My Games', 'Skyrim'),
  ];
  for (const c of candidates) {
    if (isDir(c)) return c;
  }
  return candidates[0];
}

function getDocumentsSkyrimSkseDir() {
  return path.join(getDocumentsSkyrimDir(), 'SKSE');
}

function getPreferredGameLanguage(gameRootPath) {
  const iniCandidates = [
    path.join(getDocumentsSkyrimDir(), 'Skyrim.ini'),
    gameRootPath ? path.join(gameRootPath, 'Skyrim_default.ini') : '',
    gameRootPath ? path.join(gameRootPath, 'Skyrim.ini') : '',
  ].filter(Boolean);

  for (const iniPath of iniCandidates) {
    if (fileExists(iniPath)) {
      const secs = parseIniSections(readTextSafe(iniPath));
      const lang = secs.General?.sLanguage || secs.general?.sLanguage;
      if (lang) return lang.trim().toLowerCase();
    }
  }
  return 'english';
}

function resolveGameFolderParts(inputPath) {
  if (!inputPath) return {gamePath: '', dataDir: ''};
  const norm = path.normalize(inputPath);
  if (!isDir(norm)) return {gamePath: '', dataDir: ''};
  if (isDir(path.join(norm, 'Data')) || fileExists(path.join(norm, 'TESV.exe'))) {
    return {gamePath: norm, dataDir: path.join(norm, 'Data')};
  }
  if (path.basename(norm).toLowerCase() === 'data') {
    return {gamePath: path.dirname(norm), dataDir: norm};
  }
  return {gamePath: norm, dataDir: ''};
}

function inspectGameInstall(gameRootPath) {
  const {gamePath, dataDir} = resolveGameFolderParts(gameRootPath);
  const tesvPath = gamePath ? path.join(gamePath, 'TESV.exe') : '';
  const skseLoaderPath = gamePath ? path.join(gamePath, 'skse_loader.exe') : '';
  const skseDllPath = gamePath ? path.join(gamePath, 'skse_1_9_32.dll') : '';

  const tesvExeExists = fileExists(tesvPath);
  const tesvVersion = tesvExeExists ? readPeVersion(tesvPath) : '';
  const skseLoaderExists = fileExists(skseLoaderPath);
  const skseRuntimeDllExists = fileExists(skseDllPath);

  const baseEsms = [];
  const bsaFiles = [];
  let sksePluginsCount = 0;

  if (isDir(dataDir)) {
    try {
      const dataEntries = fs.readdirSync(dataDir, {withFileTypes: true});
      for (const e of dataEntries) {
        if (!e.isFile()) continue;
        const low = e.name.toLowerCase();
        if (['skyrim.esm', 'update.esm', 'dawnguard.esm', 'hearthfires.esm', 'dragonborn.esm'].includes(low)) {
          baseEsms.push(e.name);
        } else if (low.endsWith('.bsa')) {
          bsaFiles.push(e.name);
        }
      }
    } catch {
      // ignore
    }

    const sksePluginsDir = path.join(dataDir, 'SKSE', 'Plugins');
    if (isDir(sksePluginsDir)) {
      try {
        sksePluginsCount = fs
          .readdirSync(sksePluginsDir, {withFileTypes: true})
          .filter((e) => e.isFile() && e.name.toLowerCase().endsWith('.dll')).length;
      } catch {
        // ignore
      }
    }
  }

  return {
    gamePath,
    dataDir,
    tesvExeExists,
    tesvVersion,
    skseLoaderExists,
    skseRuntimeDllExists,
    baseEsms,
    bsaFiles,
    skyrimIniExists: fileExists(path.join(getDocumentsSkyrimDir(), 'Skyrim.ini')),
    sksePluginsCount,
  };
}

function detectEnvironments() {
  const detected = [];
  const seenRoots = new Set();
  const gameCandidates = [];
  const seenGames = new Set();

  const home = os.homedir();
  const localAppData = process.env.LOCALAPPDATA || path.join(home, 'AppData', 'Local');
  const appData = process.env.APPDATA || path.join(home, 'AppData', 'Roaming');

  const addCandidate = (candidate) => {
    const key = path.normalize(candidate.rootPath).toLowerCase();
    if (seenRoots.has(key)) return;
    seenRoots.add(key);
    detected.push(candidate);
  };

  const addGameCandidate = (gameDir, labelSuffix = '') => {
    const {gamePath, dataDir} = resolveGameFolderParts(gameDir);
    if (!gamePath || !isDir(dataDir)) return;
    const key = gamePath.toLowerCase();
    if (seenGames.has(key)) return;
    seenGames.add(key);
    const tesvPath = path.join(gamePath, 'TESV.exe');
    const ver = fileExists(tesvPath) ? readPeVersion(tesvPath) : '';
    gameCandidates.push({
      label: labelSuffix ? `${path.basename(gamePath)} (${labelSuffix})` : path.basename(gamePath),
      gamePath,
      dataDir,
      tesvVersion: ver,
    });
  };

  // 0. Registry + Steam libraryfolders.vdf discovery for Skyrim LE
  const regPath =
    queryWindowsRegValue('HKLM\\SOFTWARE\\WOW6432Node\\Bethesda Softworks\\Skyrim', 'Installed Path') ||
    queryWindowsRegValue('HKLM\\SOFTWARE\\Bethesda Softworks\\Skyrim', 'Installed Path');
  if (regPath) addGameCandidate(regPath, 'Registry');

  for (const steamGame of getSteamLibraryGameFolders()) {
    addGameCandidate(steamGame, 'Steam');
  }

  // 1. MO2 AppData instances
  const mo2AppData = path.join(localAppData, 'ModOrganizer');
  if (isDir(mo2AppData)) {
    for (const entry of fs.readdirSync(mo2AppData, {withFileTypes: true})) {
      if (!entry.isDirectory()) continue;
      const rootDir = path.join(mo2AppData, entry.name);
      const iniPath = path.join(rootDir, 'ModOrganizer.ini');
      if (fileExists(iniPath)) {
        const secs = parseIniSections(readTextSafe(iniPath));
        const gameName = secs.General?.gameName || '';
        const gamePath = resolveMo2Path(secs.General?.gamePath || '', rootDir, rootDir);
        if (
          gameName.toLowerCase().includes('skyrim') &&
          !gameName.toLowerCase().includes('special') &&
          !gameName.toLowerCase().includes('vr')
        ) {
          addCandidate({
            manager: 'MO2',
            label: `MO2 (${entry.name})`,
            rootPath: rootDir,
            gamePath,
          });
          if (gamePath) addGameCandidate(gamePath, `MO2: ${entry.name}`);
        }
      }
    }
  }

  // 2. Portable MO2 folders on Windows drives
  const driveLetters = ['C', 'D', 'E', 'F', 'G'];
  const mo2Subfolders = ['Modding\\MO2', 'ModOrganizer2', 'ModOrganizer', 'MO2', 'Games\\MO2'];
  const commonMo2Folders = [
    path.join(home, 'Desktop', 'MO2'),
    path.join(home, 'Documents', 'MO2'),
  ];
  for (const drv of driveLetters) {
    for (const sub of mo2Subfolders) {
      commonMo2Folders.push(`${drv}:\\${sub}`);
    }
  }

  for (const dir of commonMo2Folders) {
    const iniPath = path.join(dir, 'ModOrganizer.ini');
    const isPortableMo2 = fileExists(iniPath) || (isDir(path.join(dir, 'mods')) && isDir(path.join(dir, 'profiles')));
    if (isPortableMo2) {
      let gp = '';
      if (fileExists(iniPath)) {
        const secs = parseIniSections(readTextSafe(iniPath));
        gp = resolveMo2Path(secs.General?.gamePath || '', dir, dir);
        const gn = (secs.General?.gameName || '').toLowerCase();
        if (gn && (gn.includes('special') || gn.includes('vr') || gn.includes('fallout'))) {
          continue;
        }
      }
      addCandidate({
        manager: 'MO2',
        label: `MO2 (${dir})`,
        rootPath: dir,
        gamePath: gp,
      });
      if (gp) addGameCandidate(gp, 'MO2 Portable');
    }
  }

  // 3. Vortex detection inside discovered Game Data folders + AppData
  for (const gc of gameCandidates) {
    const hasVortexDeployment =
      fileExists(path.join(gc.dataDir, 'vortex.deployment.json')) ||
      fileExists(path.join(gc.dataDir, '__folder_managed_by_vortex'));
    if (hasVortexDeployment) {
      addCandidate({
        manager: 'Vortex',
        label: `Vortex (${gc.gamePath})`,
        rootPath: gc.dataDir,
        gamePath: gc.gamePath,
      });
    }
  }

  const vortexSkyrimDir = path.join(appData, 'Vortex', 'skyrim');
  if (isDir(vortexSkyrimDir) && detected.every((d) => d.manager !== 'Vortex')) {
    addCandidate({
      manager: 'Vortex',
      label: 'Vortex (AppData Skyrim)',
      rootPath: vortexSkyrimDir,
      gamePath: gameCandidates[0]?.gamePath || '',
    });
  }

  // Fallback game Data manager if no MO2/Vortex found
  if (detected.length === 0 && gameCandidates.length > 0) {
    addCandidate({
      manager: 'Data',
      label: `Skyrim LE (${gameCandidates[0].gamePath})`,
      rootPath: gameCandidates[0].dataDir,
      gamePath: gameCandidates[0].gamePath,
    });
  }

  return {
    candidates: detected,
    gameCandidates,
    skseLogsDir: getDocumentsSkyrimSkseDir(),
    preferredLanguage: getPreferredGameLanguage(gameCandidates[0]?.gamePath),
  };
}

function detectIniFrameworkFromRel(rel) {
  const norm = rel.replace(/\\/g, '/').toLowerCase();
  if (norm.includes('skse/plugins/skypatcher/')) {
    if (norm.includes('.ini')) return 'OnlyPatch';
    return null;
  }
  if (!norm.endsWith('.ini')) return null;
  if (norm.endsWith('_distr.ini')) return 'SPID';
  if (norm.endsWith('_kid.ini')) return 'KID';
  return null;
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
  const map = new Map();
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

function scanEnvironment(selectedRootPath, requestedProfile, explicitGameRoot) {
  const normalizedRoot = selectedRootPath ? path.normalize(selectedRootPath) : '';
  const hasRoot = Boolean(normalizedRoot && isDir(normalizedRoot));
  if (!hasRoot && !explicitGameRoot) {
    throw new Error(`Folder not found: ${normalizedRoot || '(empty)'}`);
  }

  const localAppData = process.env.LOCALAPPDATA || path.join(os.homedir(), 'AppData', 'Local');
  const mo2IniPath = hasRoot ? path.join(normalizedRoot, 'ModOrganizer.ini') : '';
  const hasMo2Layout =
    hasRoot &&
    (fileExists(mo2IniPath) ||
      (isDir(path.join(normalizedRoot, 'mods')) && isDir(path.join(normalizedRoot, 'profiles'))));

  let manager = 'Data';
  let gamePath = '';
  let dataDir = '';
  let modsDir = '';
  let profilesDir = '';
  let overwriteDir = '';
  let activeProfile = requestedProfile || '';
  let availableProfiles = [];

  if (hasMo2Layout) {
    manager = 'MO2';
    const ini = fileExists(mo2IniPath) ? parseIniSections(readTextSafe(mo2IniPath)) : {};
    const baseDir =
      resolveMo2Path(ini.Settings?.base_directory || '', normalizedRoot, normalizedRoot) || normalizedRoot;
    const iniGamePath = resolveMo2Path(ini.General?.gamePath || '', normalizedRoot, baseDir);

    if (explicitGameRoot) {
      const resolved = resolveGameFolderParts(explicitGameRoot);
      gamePath = resolved.gamePath;
      dataDir = resolved.dataDir;
    } else if (iniGamePath) {
      const resolved = resolveGameFolderParts(iniGamePath);
      gamePath = resolved.gamePath;
      dataDir = resolved.dataDir;
    }

    modsDir = resolveMo2Path(ini.Settings?.mods_directory || 'mods', normalizedRoot, baseDir);
    profilesDir = resolveMo2Path(ini.Settings?.profiles_directory || 'profiles', normalizedRoot, baseDir);
    overwriteDir = resolveMo2Path(ini.Settings?.overwrite_directory || 'overwrite', normalizedRoot, baseDir);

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
    const targetForGame = explicitGameRoot || normalizedRoot;
    const resolved = resolveGameFolderParts(targetForGame);
    gamePath = resolved.gamePath;
    dataDir = resolved.dataDir;

    const rootHasVortex =
      (dataDir &&
        (fileExists(path.join(dataDir, 'vortex.deployment.json')) ||
          fileExists(path.join(dataDir, '__folder_managed_by_vortex')))) ||
      (normalizedRoot && normalizedRoot.toLowerCase().includes('vortex'));
    if (rootHasVortex) {
      manager = 'Vortex';
    }
  }

  const gameInfo = inspectGameInstall(gamePath || dataDir);
  if (!dataDir && gameInfo.dataDir) dataDir = gameInfo.dataDir;
  if (!gamePath && gameInfo.gamePath) gamePath = gameInfo.gamePath;

  const vfsFiles = new Map();
  const existingInisMap = new Map();
  const skypatcherHazards = [];
  const mods = [];
  let pluginsOrderRaw = [];

  // 1. Base Game Data first (lowest VFS priority)
  if (isDir(dataDir)) {
    collectDataFolderIntoVfs(
      dataDir,
      manager === 'Vortex' ? 'Vortex / Skyrim Data' : 'Skyrim Data (Base)',
      vfsFiles,
      existingInisMap,
      skypatcherHazards,
    );
  }

  if (manager === 'MO2' && activeProfile && isDir(profilesDir)) {
    const profilePath = path.join(profilesDir, activeProfile);
    const modlistPath = path.join(profilePath, 'modlist.txt');
    const loadorderPath = path.join(profilePath, 'loadorder.txt');
    const pluginsPath = path.join(profilePath, 'plugins.txt');

    if (fileExists(modlistPath)) {
      const parsedMods = parseModlistTxt(readTextSafe(modlistPath));
      // Ascending priority: 0 first -> highest priority last (wins VFS)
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
          collectDataFolderIntoVfs(modFolder, m.name, vfsFiles, existingInisMap, skypatcherHazards);
          for (const [relLower, info] of vfsFiles.entries()) {
            if (info.modName === m.name && !relLower.includes('/') && (relLower.endsWith('.esp') || relLower.endsWith('.esm'))) {
              const base = path.basename(info.relPath);
              if (!modEntry.plugins.includes(base)) modEntry.plugins.push(base);
            }
          }
        }
        mods.push(modEntry);
      }
      mods.sort((a, b) => b.priority - a.priority);
    }

    // Overwrite folder has highest VFS priority in MO2
    if (isDir(overwriteDir)) {
      const overwritePlugins = [];
      collectDataFolderIntoVfs(overwriteDir, 'Overwrite (MO2)', vfsFiles, existingInisMap, skypatcherHazards);
      for (const [relLower, info] of vfsFiles.entries()) {
        if (
          info.modName === 'Overwrite (MO2)' &&
          !relLower.includes('/') &&
          (relLower.endsWith('.esp') || relLower.endsWith('.esm'))
        ) {
          overwritePlugins.push(path.basename(info.relPath));
        }
      }
      mods.unshift({
        id: 'Overwrite (MO2)',
        name: 'Overwrite (MO2)',
        enabled: true,
        priority: mods.length + 1,
        hasSpidIni: false,
        hasKidIni: false,
        hasOnlyPatchIni: false,
        iniFiles: [],
        plugins: overwritePlugins,
      });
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
    const vortexDep = dataDir ? resolveVortexDeployment(dataDir) : new Map();
    const modGroups = new Map();

    // If user pointed directly to Vortex staging root (e.g. AppData\Roaming\Vortex\skyrim\mods)
    if (
      normalizedRoot &&
      normalizedRoot !== dataDir &&
      isDir(path.join(normalizedRoot, 'mods'))
    ) {
      try {
        const stagingSubs = fs.readdirSync(path.join(normalizedRoot, 'mods'), {withFileTypes: true});
        for (const sub of stagingSubs) {
          if (sub.isDirectory()) {
            collectDataFolderIntoVfs(
              path.join(normalizedRoot, 'mods', sub.name),
              sub.name,
              vfsFiles,
              existingInisMap,
              skypatcherHazards,
            );
          }
        }
      } catch {
        // ignore
      }
    }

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

  // Detect SKSE plugins and OnlyPatch.ini across VFS (Game Data + MO2 Mods + Overwrite)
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
    rootPath: normalizedRoot || gamePath,
    gamePath,
    dataDir,
    modsDir,
    profilesDir,
    overwriteDir,
    activeProfile,
    availableProfiles,
    gameInfo,
    preferredLanguage: getPreferredGameLanguage(gamePath),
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
          mergedRecordMap.set(key, {
            ...prev,
            loadedFromPlugin: rec.loadedFromPlugin,
            isOverride: true,
            editorId:
              rec.editorId && !rec.editorId.startsWith(`${rec.recordType}_`)
                ? rec.editorId
                : prev.editorId,
            fullName:
              rec.fullName && !rec.fullName.startsWith(`${rec.recordType}_`)
                ? rec.fullName
                : prev.fullName,
            keywords: rec.keywords.length > 0 ? rec.keywords : prev.keywords,
            magicEffects: rec.magicEffects.length > 0 ? rec.magicEffects : prev.magicEffects,
            referencedForms:
              rec.referencedForms.length > 0 ? rec.referencedForms : prev.referencedForms,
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
  fs.writeFileSync(filePath, rawContent.replace(/\r?\n/g, '\r\n'), {encoding: 'utf-8'});
  return {ok: true, filePath};
}

function applyPatchFilesToDisk({
  manager,
  targetRootPath,
  modsDir,
  overwriteDir,
  writeToOverwrite,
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

  if (manager === 'MO2') {
    if (writeToOverwrite && overwriteDir) {
      destRoot = overwriteDir;
    } else if (modsDir) {
      destRoot = path.join(modsDir, safeName);
    }
  }

  fs.mkdirSync(destRoot, {recursive: true});

  const written = [];
  for (const file of files) {
    const rel = file.path.replace(/^Data[\\/]/i, '').replace(/\\/g, path.sep);
    const fullTarget = path.join(destRoot, rel);
    fs.mkdirSync(path.dirname(fullTarget), {recursive: true});
    // Strict UTF-8 WITHOUT BOM + CRLF
    fs.writeFileSync(fullTarget, file.content.replace(/\r?\n/g, '\r\n'), {encoding: 'utf-8'});
    written.push(fullTarget);
  }

  if (manager === 'MO2' && !writeToOverwrite && includeMetaIni) {
    const metaContent = [
      '[General]',
      'modid=0',
      `version=${packVersion || '1.0.0'}`,
      `newestVersion=${packVersion || '1.0.0'}`,
      'category="24,"',
      'nexusFileStatus=1',
      `comments=Skyrim LE PatchForge (${files.length} INI)`,
      `notes=Author: ${packAuthor || 'PatchForge'}`,
      'nexusDescription=Automated SPID / KID / OnlyPatch rules for Skyrim LE.',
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
  if (manager === 'MO2' && !writeToOverwrite && activateInMo2 && profilesDir && activeProfile) {
    const modlistPath = path.join(profilesDir, activeProfile, 'modlist.txt');
    if (fileExists(modlistPath)) {
      const current = readTextSafe(modlistPath);
      const lines = current.split(/\r?\n/);
      const existsIdx = lines.findIndex(
        (l) => l.trim().slice(1).toLowerCase() === safeName.toLowerCase(),
      );
      if (existsIdx === -1) {
        fs.writeFileSync(`${modlistPath}.patchforge-backup`, current, {encoding: 'utf-8'});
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
