import type {ExistingPatchFile, ModEntry, PluginInfo, SkyPatcherHazard} from '../types/skyrim';

export function parseModlistTxt(content: string): {name: string; enabled: boolean; priority: number}[] {
  const lines = content
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0 && !l.startsWith('#'));

  const modLines = lines.filter((l) => l.startsWith('+') || l.startsWith('-') || l.startsWith('*'));
  const total = modLines.length;

  return modLines
    .filter((l) => !l.endsWith('_separator'))
    .map((line, idx) => ({
      name: line.slice(1).trim(),
      enabled: line.startsWith('+') || line.startsWith('*'),
      priority: total - idx - 1,
    }));
}

export function parsePluginsTxt(content: string): {filename: string; enabled: boolean; index: number}[] {
  const lines = content
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0 && !l.startsWith('#'));

  return lines.map((line, idx) => {
    const hasPrefix = line.startsWith('*');
    const filename = hasPrefix ? line.slice(1).trim() : line;
    return {
      filename,
      enabled: true,
      index: idx,
    };
  });
}

export function detectIniFramework(relativePath: string): 'SPID' | 'KID' | 'OnlyPatch' | null {
  const normalized = relativePath.replace(/\\/g, '/').toLowerCase();
  if (normalized.includes('skse/plugins/skypatcher/')) {
    return normalized.includes('.ini') ? 'OnlyPatch' : null;
  }
  if (!normalized.endsWith('.ini')) return null;
  if (normalized.endsWith('_distr.ini')) return 'SPID';
  if (normalized.endsWith('_kid.ini')) return 'KID';
  return null;
}

export interface ImportedDirectoryResult {
  mods: ModEntry[];
  plugins: PluginInfo[];
  existingPatches: ExistingPatchFile[];
  espFilesToParse: {file: File; modName?: string}[];
  bsaFiles: File[];
  stringFiles: {relPath: string; file: File}[];
  skypatcherHazards: SkyPatcherHazard[];
  detectedManager: 'MO2' | 'Vortex' | 'Data';
}

export async function analyzeFileList(files: File[]): Promise<ImportedDirectoryResult> {
  let modlistContent: string | null = null;
  let pluginsContent: string | null = null;
  let loadOrderContent: string | null = null;

  const modsMap = new Map<string, ModEntry>();
  const existingPatches: ExistingPatchFile[] = [];
  const espFilesToParse: {file: File; modName?: string}[] = [];
  const bsaFiles: File[] = [];
  const stringFiles: {relPath: string; file: File}[] = [];
  const skypatcherHazards: SkyPatcherHazard[] = [];

  let detectedManager: 'MO2' | 'Vortex' | 'Data' = 'Data';

  const getRelPath = (f: File): string => {
    const withRel = f as File & {webkitRelativePath?: string; customRelativePath?: string};
    return (withRel.customRelativePath || withRel.webkitRelativePath || f.name).replace(/\\/g, '/');
  };

  for (const file of files) {
    const rel = getRelPath(file);
    const lower = rel.toLowerCase();

    if (lower.includes('/mods/') || lower.endsWith('/modlist.txt') || lower === 'modlist.txt') {
      detectedManager = 'MO2';
    } else if (lower.includes('vortex') || lower.includes('__folder_managed_by_vortex') || lower.includes('vortex.deployment.json')) {
      detectedManager = 'Vortex';
    }

    if (lower.endsWith('/modlist.txt') || lower === 'modlist.txt') {
      if (!modlistContent) modlistContent = await file.text();
    } else if (lower.endsWith('/plugins.txt') || lower === 'plugins.txt') {
      if (!pluginsContent) pluginsContent = await file.text();
    } else if (lower.endsWith('/loadorder.txt') || lower === 'loadorder.txt') {
      if (!loadOrderContent) loadOrderContent = await file.text();
    }
  }

  if (modlistContent) {
    for (const m of parseModlistTxt(modlistContent)) {
      modsMap.set(m.name.toLowerCase(), {
        id: m.name,
        name: m.name,
        enabled: m.enabled,
        priority: m.priority,
        hasSpidIni: false,
        hasKidIni: false,
        hasOnlyPatchIni: false,
        iniFiles: [],
        plugins: [],
      });
    }
  }

  for (const file of files) {
    const rel = getRelPath(file);
    const parts = rel.split('/').filter(Boolean);
    const lower = rel.toLowerCase();

    let modName = 'Data';
    const modsIdx = parts.findIndex((p) => p.toLowerCase() === 'mods');
    if (modsIdx >= 0 && parts[modsIdx + 1]) {
      modName = parts[modsIdx + 1];
    } else if (parts.length >= 2 && detectedManager !== 'Data') {
      modName = parts[1];
    } else if (parts.length >= 2 && !['data', 'skse', 'plugins', 'skypatcher', 'strings'].includes(parts[0].toLowerCase())) {
      modName = parts[0];
    }

    const ensureMod = (): ModEntry => {
      const key = modName.toLowerCase();
      let entry = modsMap.get(key);
      if (!entry) {
        entry = {
          id: modName,
          name: modName,
          enabled: true,
          priority: modsMap.size,
          hasSpidIni: false,
          hasKidIni: false,
          hasOnlyPatchIni: false,
          iniFiles: [],
          plugins: [],
        };
        modsMap.set(key, entry);
      }
      return entry;
    };

    if (lower.endsWith('.esp') || lower.endsWith('.esm')) {
      const entry = ensureMod();
      if (!entry.plugins.includes(file.name)) {
        entry.plugins.push(file.name);
      }
      espFilesToParse.push({file, modName: entry.name});
    } else if (lower.endsWith('.bsa')) {
      bsaFiles.push(file);
    } else if (lower.endsWith('.strings') || lower.endsWith('.dlstrings') || lower.endsWith('.ilstrings')) {
      const idx = lower.indexOf('strings/');
      stringFiles.push({relPath: idx >= 0 ? lower.slice(idx) : `strings/${file.name.toLowerCase()}`, file});
    } else {
      if (lower.includes('skse/plugins/skypatcher/') && lower.includes('.ini') && !lower.endsWith('.ini')) {
        skypatcherHazards.push({
          modName,
          relativePath: rel,
          reason: 'backup_ini_read',
        });
      }

      const framework = detectIniFramework(rel);
      if (framework) {
        const rawContent = await file.text();
        const lines = rawContent
          .split(/\r?\n/)
          .map((l) => l.trim())
          .filter((l) => l.length > 0 && !l.startsWith(';') && !l.startsWith('#'));

        const entry = ensureMod();
        if (framework === 'SPID') entry.hasSpidIni = true;
        if (framework === 'KID') entry.hasKidIni = true;
        if (framework === 'OnlyPatch') entry.hasOnlyPatchIni = true;

        const patchFile: ExistingPatchFile = {
          id: `${entry.name}:${rel}`,
          modName: entry.name,
          relativePath: rel,
          framework,
          lineCount: lines.length,
          rawContent,
          lines,
        };
        entry.iniFiles.push(patchFile);
        existingPatches.push(patchFile);
      }
    }
  }

  const plugins: PluginInfo[] = [];
  const loadSource = loadOrderContent || pluginsContent;
  if (loadSource) {
    for (const p of parsePluginsTxt(loadSource)) {
      plugins.push({
        filename: p.filename,
        enabled: p.enabled,
        loadOrderIndex: p.index,
        isMaster: p.filename.toLowerCase().endsWith('.esm'),
        masters: [],
        recordCount: 0,
      });
    }
  }

  const mods = Array.from(modsMap.values()).sort((a, b) => a.priority - b.priority);
  return {
    mods,
    plugins,
    existingPatches,
    espFilesToParse,
    bsaFiles,
    stringFiles,
    skypatcherHazards,
    detectedManager,
  };
}
