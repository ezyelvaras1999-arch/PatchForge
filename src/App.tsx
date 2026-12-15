import {useCallback, useEffect, useMemo, useState} from 'react';
import {KidBuilderView} from './components/KidBuilderView';
import {LoadOrderView} from './components/LoadOrderView';
import {OnlyPatchBuilderView} from './components/OnlyPatchBuilderView';
import {PasteIdentifiersModal} from './components/PasteIdentifiersModal';
import {RecordCatalogSidebar} from './components/RecordCatalogSidebar';
import {SkseLogsView} from './components/SkseLogsView';
import {SpidBuilderView} from './components/SpidBuilderView';
import {parseBsaBuffer, type ParsedBsaHandle} from './core/bsaParser';
import {parseExistingPatchToRules} from './core/iniImporter';
import {analyzeFileList} from './core/modlistLoader';
import {getFolderSpec} from './core/onlyPatchSchema';
import {
  formatRecordForOnlyPatch,
  formatRecordForSpidOrKid,
  groupIniFiles,
} from './core/patchEngine';
import {buildStringTableForPlugin, parseTes4Plugin} from './core/tes4Parser';
import {getTranslator, LOCALE_LABELS} from './i18n/translations';
import type {
  DetectedEnvironmentCandidate,
  DetectedGameCandidate,
  EnvironmentScanResult,
  ExistingPatchFile,
  I18nLocale,
  KidRule,
  KidTargetType,
  ModEntry,
  OnlyPatchCategory,
  OnlyPatchRule,
  PatchWorkspace,
  PluginInfo,
  SkyPatcherHazard,
  SkseLogsResult,
  SpidFormType,
  SpidRule,
  TesRecord,
  WorkspaceTab,
} from './types/skyrim';

const STORAGE_KEY = 'skyrim_le_patchforge_workspace_v3';
const LOCALE_STORAGE_KEY = 'skyrim_le_patchforge_locale_v1';

function createId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

function loadSavedLocale(): I18nLocale {
  try {
    const saved = localStorage.getItem(LOCALE_STORAGE_KEY);
    if (saved === 'en' || saved === 'pt-BR' || saved === 'es') return saved;
  } catch {
    // ignore
  }
  return 'pt-BR';
}

function loadSavedWorkspace(): PatchWorkspace {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<PatchWorkspace>;
      return {
        packName: parsed.packName || 'PatchForge - Skyrim LE',
        packVersion: parsed.packVersion || '1.0.0',
        packAuthor: parsed.packAuthor || 'PatchForge',
        modManager: parsed.modManager || 'MO2',
        spidRules: Array.isArray(parsed.spidRules) ? parsed.spidRules : [],
        kidRules: Array.isArray(parsed.kidRules) ? parsed.kidRules : [],
        onlyPatchRules: Array.isArray(parsed.onlyPatchRules) ? parsed.onlyPatchRules : [],
      };
    }
  } catch {
    // Fallback to clean empty workspace
  }
  return {
    packName: 'PatchForge - Skyrim LE',
    packVersion: '1.0.0',
    packAuthor: 'PatchForge',
    modManager: 'MO2',
    spidRules: [],
    kidRules: [],
    onlyPatchRules: [],
  };
}

function mapRecordToSpidType(recordType: TesRecord['recordType']): SpidFormType {
  switch (recordType) {
    case 'SPEL':
      return 'Spell';
    case 'PERK':
      return 'Perk';
    case 'SHOU':
      return 'Shout';
    case 'OTFT':
      return 'Outfit';
    case 'KYWD':
      return 'Keyword';
    case 'FACT':
      return 'Faction';
    case 'PACK':
      return 'Package';
    case 'LVSP':
      return 'LevSpell';
    case 'FLST':
      return 'FormList';
    default:
      return 'Item';
  }
}

function mapRecordToKidType(recordType: TesRecord['recordType']): KidTargetType {
  switch (recordType) {
    case 'WEAP':
      return 'Weapon';
    case 'ARMO':
      return 'Armor';
    case 'AMMO':
      return 'Ammo';
    case 'MGEF':
      return 'Magic Effect';
    case 'ALCH':
      return 'Potion';
    case 'SCRL':
      return 'Scroll';
    case 'INGR':
      return 'Ingredient';
    case 'BOOK':
      return 'Book';
    case 'SPEL':
      return 'Spell';
    case 'SLGM':
      return 'Soul Gem';
    case 'LCTN':
      return 'Location';
    case 'RACE':
      return 'Race';
    case 'ENCH':
      return 'Enchantment';
    default:
      return 'Misc Item';
  }
}

function mapRecordToOnlyPatchCategory(recordType: TesRecord['recordType']): OnlyPatchCategory {
  switch (recordType) {
    case 'ARMO':
      return 'armor';
    case 'NPC_':
      return 'npc';
    case 'AMMO':
      return 'ammo';
    case 'ALCH':
      return 'ingestible';
    case 'INGR':
      return 'ingredient';
    case 'OTFT':
      return 'outfit';
    case 'SPEL':
      return 'spell';
    case 'ENCH':
      return 'enchantment';
    case 'MGEF':
      return 'magicEffect';
    case 'LVLI':
    case 'LVLN':
      return 'leveledList';
    case 'MOVT':
      return 'movementType';
    case 'PROJ':
      return 'projectile';
    case 'RACE':
      return 'race';
    case 'BOOK':
      return 'book';
    case 'SCRL':
      return 'scroll';
    case 'MISC':
      return 'misc';
    case 'SLGM':
      return 'soulGem';
    case 'FACT':
      return 'faction';
    case 'COBJ':
      return 'constructibleObject';
    case 'CONT':
      return 'container';
    case 'FLST':
      return 'formList';
    case 'CELL':
      return 'cell';
    case 'LCTN':
      return 'location';
    case 'ECZN':
      return 'encounterzone';
    default:
      return 'weapon';
  }
}

async function collectFilesFromDirectoryHandle(
  dirHandle: FileSystemDirectoryHandle,
  prefix = '',
  depth = 0,
): Promise<File[]> {
  if (depth > 6) return [];
  const collected: File[] = [];
  const entries = (
    dirHandle as unknown as {
      values: () => AsyncIterable<FileSystemFileHandle | FileSystemDirectoryHandle>;
    }
  ).values();

  for await (const entry of entries) {
    const rel = prefix ? `${prefix}/${entry.name}` : entry.name;
    if (entry.kind === 'file') {
      const lower = entry.name.toLowerCase();
      if (
        lower.endsWith('.esp') ||
        lower.endsWith('.esm') ||
        lower.endsWith('.bsa') ||
        lower.endsWith('.strings') ||
        lower.endsWith('.dlstrings') ||
        lower.endsWith('.ilstrings') ||
        lower.includes('.ini') ||
        lower === 'modlist.txt' ||
        lower === 'plugins.txt' ||
        lower === 'loadorder.txt' ||
        lower === 'vortex.deployment.json'
      ) {
        const file = await (entry as FileSystemFileHandle).getFile();
        (file as File & {customRelativePath?: string}).customRelativePath = rel;
        collected.push(file);
      }
    } else if (entry.kind === 'directory') {
      const lowerDir = entry.name.toLowerCase();
      if (['textures', 'meshes', 'sound', 'music', 'video'].includes(lowerDir)) {
        continue;
      }
      const nested = await collectFilesFromDirectoryHandle(
        entry as FileSystemDirectoryHandle,
        rel,
        depth + 1,
      );
      collected.push(...nested);
    }
  }
  return collected;
}

export default function App() {
  const isDesktop = Boolean(typeof window !== 'undefined' && window.patchForgeDesktop?.isDesktop);

  const [locale, setLocale] = useState<I18nLocale>(() => loadSavedLocale());
  const t = getTranslator(locale);

  const [activeTab, setActiveTab] = useState<WorkspaceTab>('loadorder');
  const [workspace, setWorkspace] = useState<PatchWorkspace>(() => loadSavedWorkspace());

  const [detectedCandidates, setDetectedCandidates] = useState<DetectedEnvironmentCandidate[]>([]);
  const [detectedGames, setDetectedGames] = useState<DetectedGameCandidate[]>([]);
  const [selectedManagerRoot, setSelectedManagerRoot] = useState<string>('');
  const [selectedGameRoot, setSelectedGameRoot] = useState<string>('');
  const [scannedEnv, setScannedEnv] = useState<EnvironmentScanResult | null>(null);
  const [skseLogs, setSkseLogs] = useState<SkseLogsResult | null>(null);
  const [skypatcherHazards, setSkypatcherHazards] = useState<SkyPatcherHazard[]>([]);

  const [mods, setMods] = useState<ModEntry[]>([]);
  const [plugins, setPlugins] = useState<PluginInfo[]>([]);
  const [existingPatches, setExistingPatches] = useState<ExistingPatchFile[]>([]);
  const [records, setRecords] = useState<TesRecord[]>([]);
  const [detectedManager, setDetectedManager] = useState<'MO2' | 'Vortex' | 'Data'>('MO2');

  const [selectedRecordIds, setSelectedRecordIds] = useState<string[]>([]);
  const [selectedSpidId, setSelectedSpidId] = useState<string | null>(
    workspace.spidRules[0]?.id || null,
  );
  const [selectedKidId, setSelectedKidId] = useState<string | null>(
    workspace.kidRules[0]?.id || null,
  );
  const [selectedOpId, setSelectedOpId] = useState<string | null>(
    workspace.onlyPatchRules[0]?.id || null,
  );

  const [parsingStatus, setParsingStatus] = useState<{
    active: boolean;
    fileName: string;
    progress: number;
  } | null>(null);

  const [directoryHandle, setDirectoryHandle] = useState<FileSystemDirectoryHandle | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [isPasteOpen, setIsPasteOpen] = useState(false);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(workspace));
    } catch {
      // Ignore quota errors
    }
  }, [workspace]);

  useEffect(() => {
    try {
      localStorage.setItem(LOCALE_STORAGE_KEY, locale);
    } catch {
      // ignore
    }
  }, [locale]);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    setTimeout(() => {
      setToast((current) => (current === msg ? null : current));
    }, 4500);
  }, []);

  const handleScanDesktopRoot = useCallback(
    async (managerRootPath: string, profileName?: string, gameRootPath?: string) => {
      const bridge = window.patchForgeDesktop;
      if (!bridge || (!managerRootPath && !gameRootPath)) return;
      try {
        const res = await bridge.scanEnvironment(managerRootPath, profileName, gameRootPath);
        setScannedEnv(res);
        setDetectedManager(res.manager);
        if (res.rootPath) setSelectedManagerRoot(res.rootPath);
        if (res.gamePath) setSelectedGameRoot(res.gamePath);
        setMods(res.mods);
        setPlugins(res.plugins);
        setExistingPatches(res.existingPatches);
        setSkypatcherHazards(res.skypatcherHazards);
        setWorkspace((prev) => ({
          ...prev,
          modManager: res.manager === 'Vortex' ? 'Vortex' : 'MO2',
        }));

        if (res.skseLogsDir) {
          const logsRes = await bridge.readSkseLogs(res.skseLogsDir);
          setSkseLogs(logsRes);
        }
        showToast(
          `${t.toasts.envScanned}: ${res.plugins.length} plugins, ${res.mods.length} mods, ${res.existingPatches.length} INIs`,
        );
      } catch (err) {
        showToast(err instanceof Error ? err.message : 'Scan failed');
      }
    },
    [showToast, t.toasts.envScanned],
  );

  // Desktop IPC Bootstrap
  useEffect(() => {
    const bridge = window.patchForgeDesktop;
    if (!bridge?.isDesktop) return;

    const unsub = bridge.onIndexProgress((prog) => {
      const pct = prog.total > 0 ? Math.round((prog.current / prog.total) * 100) : 0;
      setParsingStatus({active: true, fileName: prog.filename, progress: pct});
    });

    (async () => {
      try {
        const detected = await bridge.detectEnvironments();
        setDetectedCandidates(detected.candidates || []);
        setDetectedGames(detected.gameCandidates || []);

        const firstMgr = detected.candidates?.[0]?.rootPath || '';
        const firstGame =
          detected.gameCandidates?.[0]?.gamePath || detected.candidates?.[0]?.gamePath || '';

        if (firstMgr) setSelectedManagerRoot(firstMgr);
        if (firstGame) setSelectedGameRoot(firstGame);

        if (detected.skseLogsDir) {
          const logsRes = await bridge.readSkseLogs(detected.skseLogsDir);
          setSkseLogs(logsRes);
        }
        if (firstMgr || firstGame) {
          await handleScanDesktopRoot(firstMgr || firstGame, undefined, firstGame);
        }
      } catch {
        // Ignore initial auto-detect errors
      }
    })();

    return unsub;
  }, [handleScanDesktopRoot]);

  const handlePickManagerFolder = async () => {
    const bridge = window.patchForgeDesktop;
    if (!bridge) return;
    const picked = await bridge.pickFolder(t.loadorder.browseManagerFolder);
    if (picked) {
      setSelectedManagerRoot(picked);
      await handleScanDesktopRoot(picked, undefined, selectedGameRoot);
    }
  };

  const handlePickGameFolder = async () => {
    const bridge = window.patchForgeDesktop;
    if (!bridge) return;
    const picked = await bridge.pickFolder(t.loadorder.browseGameFolder);
    if (picked) {
      setSelectedGameRoot(picked);
      await handleScanDesktopRoot(selectedManagerRoot || picked, undefined, picked);
    }
  };

  const handleSelectManagerRoot = async (rootPath: string) => {
    setSelectedManagerRoot(rootPath);
    await handleScanDesktopRoot(rootPath, undefined, selectedGameRoot);
  };

  const handleSelectGameRoot = async (gamePath: string) => {
    setSelectedGameRoot(gamePath);
    await handleScanDesktopRoot(selectedManagerRoot || gamePath, undefined, gamePath);
  };

  const handleOpenFolderPath = (targetPath: string) => {
    if (!targetPath) return;
    window.patchForgeDesktop?.openPath(targetPath);
  };

  const handleIndexDesktop = async () => {
    const bridge = window.patchForgeDesktop;
    if (!bridge || !scannedEnv) return;
    setParsingStatus({active: true, fileName: '...', progress: 0});
    try {
      const res = await bridge.indexEnvironmentPlugins(
        scannedEnv.rootPath,
        scannedEnv.activeProfile,
        selectedGameRoot || scannedEnv.gamePath,
      );
      setPlugins(res.plugins);
      setRecords(res.records);
      showToast(
        `${t.toasts.pluginsIndexed}: ${res.plugins.length} plugins, ${res.records.length.toLocaleString()} records`,
      );
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Index failed');
    } finally {
      setParsingStatus(null);
    }
  };

  const handleRefreshSkseLogs = async (customDir?: string) => {
    const bridge = window.patchForgeDesktop;
    if (!bridge) return;
    const res = await bridge.readSkseLogs(customDir);
    setSkseLogs(res);
  };

  const handlePickLogsFolder = async () => {
    const bridge = window.patchForgeDesktop;
    if (!bridge) return;
    const picked = await bridge.pickFolder(t.logs.pickLogsFolder);
    if (picked) {
      const res = await bridge.readSkseLogs(picked);
      setSkseLogs(res);
    }
  };

  const handleSaveOnlyPatchIni = async (filePath: string, rawContent: string) => {
    const bridge = window.patchForgeDesktop;
    if (!bridge) return;
    await bridge.saveOnlyPatchIni(filePath, rawContent);
    if (scannedEnv) {
      await handleScanDesktopRoot(
        scannedEnv.rootPath,
        scannedEnv.activeProfile,
        selectedGameRoot || scannedEnv.gamePath,
      );
    }
    showToast(t.toasts.iniSaved);
  };

  const allGeneratedFiles = useMemo(
    () => groupIniFiles(workspace.spidRules, workspace.kidRules, workspace.onlyPatchRules),
    [workspace.spidRules, workspace.kidRules, workspace.onlyPatchRules],
  );
  const onlyPatchFiles = useMemo(
    () => allGeneratedFiles.filter((f) => f.framework === 'OnlyPatch'),
    [allGeneratedFiles],
  );
  const spidFiles = useMemo(
    () => allGeneratedFiles.filter((f) => f.framework === 'SPID'),
    [allGeneratedFiles],
  );
  const kidFiles = useMemo(
    () => allGeneratedFiles.filter((f) => f.framework === 'KID'),
    [allGeneratedFiles],
  );

  // Browser Fallback File Importer
  const handleImportFiles = async (files: File[]) => {
    try {
      const analyzed = await analyzeFileList(files);
      setDetectedManager(analyzed.detectedManager);
      setSkypatcherHazards(analyzed.skypatcherHazards);

      if (analyzed.mods.length > 0) setMods(analyzed.mods);
      setExistingPatches(analyzed.existingPatches);

      const looseStrings = new Map<string, Uint8Array>();
      for (const sf of analyzed.stringFiles) {
        looseStrings.set(sf.relPath.toLowerCase(), new Uint8Array(await sf.file.arrayBuffer()));
      }

      const bsas: ParsedBsaHandle[] = [];
      for (const bsaFile of analyzed.bsaFiles) {
        try {
          setParsingStatus({active: true, fileName: bsaFile.name, progress: 15});
          const handle = parseBsaBuffer(bsaFile.name, await bsaFile.arrayBuffer());
          if (handle) bsas.push(handle);
        } catch {
          // Skip invalid BSA
        }
      }

      const mergedPlugins = [...analyzed.plugins];
      const recordMap = new Map<string, TesRecord>();

      for (const item of analyzed.espFilesToParse) {
        setParsingStatus({active: true, fileName: item.file.name, progress: 0});
        try {
          const buffer = await item.file.arrayBuffer();
          const strTable = buildStringTableForPlugin(item.file.name, looseStrings, bsas);
          const res = await parseTes4Plugin(
            item.file.name,
            buffer,
            mergedPlugins.length,
            item.modName,
            (pct) => setParsingStatus({active: true, fileName: item.file.name, progress: pct}),
            strTable,
          );

          for (const rec of res.records) {
            recordMap.set(rec.id.toLowerCase(), rec);
          }

          const existingIdx = mergedPlugins.findIndex(
            (p) => p.filename.toLowerCase() === res.plugin.filename.toLowerCase(),
          );
          if (existingIdx >= 0) {
            mergedPlugins[existingIdx] = {
              ...mergedPlugins[existingIdx],
              isMaster: res.plugin.isMaster,
              isLocalized: res.plugin.isLocalized,
              masters: res.plugin.masters,
              recordCount: res.plugin.recordCount,
              modFolder: item.modName || mergedPlugins[existingIdx].modFolder,
            };
          } else {
            mergedPlugins.push(res.plugin);
          }
        } catch (err) {
          showToast(err instanceof Error ? err.message : `Failed to parse ${item.file.name}`);
        }
      }

      const parsedRecords = Array.from(recordMap.values());
      setParsingStatus(null);
      if (mergedPlugins.length > 0) setPlugins(mergedPlugins);
      if (parsedRecords.length > 0) setRecords(parsedRecords);

      showToast(
        `${t.toasts.browserImported}: ${mergedPlugins.length} plugins, ${parsedRecords.length.toLocaleString()} records, ${analyzed.existingPatches.length} INIs`,
      );
    } catch (err) {
      setParsingStatus(null);
      showToast(err instanceof Error ? err.message : 'Import failed');
    }
  };

  const handleConnectWritableFolder = async (): Promise<FileSystemDirectoryHandle | null> => {
    const picker = (
      window as unknown as {
        showDirectoryPicker?: (opts?: {mode?: 'read' | 'readwrite'}) => Promise<FileSystemDirectoryHandle>;
      }
    ).showDirectoryPicker;

    if (!picker) {
      showToast(t.toasts.noBrowserWriteSupport);
      return null;
    }

    try {
      const handle = await picker({mode: 'readwrite'});
      setDirectoryHandle(handle);
      const files = await collectFilesFromDirectoryHandle(handle);
      if (files.length > 0) {
        await handleImportFiles(files);
      } else {
        showToast(`${t.toasts.folderConnected} (${handle.name})`);
      }
      return handle;
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') return null;
      showToast(t.toasts.directAccessBlocked);
      return null;
    }
  };

  // Import existing scanned mod INI into editor
  const handleImportExistingIni = (patchFile: ExistingPatchFile) => {
    const parsed = parseExistingPatchToRules(patchFile);
    if (parsed.framework === 'OnlyPatch') {
      if (parsed.onlyPatchRules.length === 0) return;
      setWorkspace((prev) => ({
        ...prev,
        onlyPatchRules: [...prev.onlyPatchRules, ...parsed.onlyPatchRules],
      }));
      setSelectedOpId(parsed.onlyPatchRules[0].id);
      setActiveTab('onlypatch');
      showToast(`${parsed.onlyPatchRules.length} ${t.toasts.importedIniRules}`);
    } else if (parsed.framework === 'SPID') {
      if (parsed.spidRules.length === 0) return;
      setWorkspace((prev) => ({
        ...prev,
        spidRules: [...prev.spidRules, ...parsed.spidRules],
      }));
      setSelectedSpidId(parsed.spidRules[0].id);
      setActiveTab('spid');
      showToast(`${parsed.spidRules.length} ${t.toasts.importedIniRules}`);
    } else {
      if (parsed.kidRules.length === 0) return;
      setWorkspace((prev) => ({
        ...prev,
        kidRules: [...prev.kidRules, ...parsed.kidRules],
      }));
      setSelectedKidId(parsed.kidRules[0].id);
      setActiveTab('kid');
      showToast(`${parsed.kidRules.length} ${t.toasts.importedIniRules}`);
    }
  };

  // SPID CRUD
  const addSpidRule = (initial?: Partial<SpidRule>) => {
    const newRule: SpidRule = {
      id: createId('spid'),
      enabled: true,
      comment: '',
      targetFile: 'PatchForge_DISTR.ini',
      formType: 'Item',
      formOrEditorId: '',
      stringFilters: 'NONE',
      formFilters: 'ActorTypeNPC',
      levelFilters: 'NONE',
      traits: {gender: '', unique: '', summonable: '', child: '-Child'},
      count: '1',
      chance: '100',
      ...initial,
    };
    setWorkspace((prev) => ({...prev, spidRules: [...prev.spidRules, newRule]}));
    setSelectedSpidId(newRule.id);
    setActiveTab('spid');
  };

  // KID CRUD
  const addKidRule = (initial?: Partial<KidRule>) => {
    const newRule: KidRule = {
      id: createId('kid'),
      enabled: true,
      comment: '',
      targetFile: 'PatchForge_KID.ini',
      keyword: 'PatchForge_CustomKeyword',
      targetType: 'Weapon',
      targets: '',
      traits: '',
      chance: '100',
      ...initial,
    };
    setWorkspace((prev) => ({...prev, kidRules: [...prev.kidRules, newRule]}));
    setSelectedKidId(newRule.id);
    setActiveTab('kid');
  };

  // OnlyPatch CRUD
  const addOnlyPatchRule = (initial?: Partial<OnlyPatchRule>) => {
    const category = initial?.category || 'weapon';
    const spec = getFolderSpec(category);

    const newRule: OnlyPatchRule = {
      id: createId('op'),
      enabled: true,
      comment: '',
      category,
      targetFile: `PatchForge_${category}.ini`,
      filterType: spec.primaryFilter,
      targets: '',
      extraFilters: '',
      operations: [{key: spec.actions[0]?.key || '', value: ''}],
      ...initial,
    };
    setWorkspace((prev) => ({...prev, onlyPatchRules: [...prev.onlyPatchRules, newRule]}));
    setSelectedOpId(newRule.id);
    setActiveTab('onlypatch');
  };

  const activeOnlyPatchRule = useMemo(
    () =>
      workspace.onlyPatchRules.find((r) => r.id === selectedOpId) ||
      workspace.onlyPatchRules[0] ||
      null,
    [workspace.onlyPatchRules, selectedOpId],
  );
  const activeSpidRule = useMemo(
    () => workspace.spidRules.find((r) => r.id === selectedSpidId) || workspace.spidRules[0] || null,
    [workspace.spidRules, selectedSpidId],
  );
  const activeKidRule = useMemo(
    () => workspace.kidRules.find((r) => r.id === selectedKidId) || workspace.kidRules[0] || null,
    [workspace.kidRules, selectedKidId],
  );

  const hasActiveRuleForTab =
    (activeTab === 'onlypatch' && Boolean(activeOnlyPatchRule)) ||
    (activeTab === 'spid' && Boolean(activeSpidRule)) ||
    (activeTab === 'kid' && Boolean(activeKidRule));

  const handleInsertIntoCurrentRule = (record: TesRecord) => {
    if (activeTab === 'onlypatch' && activeOnlyPatchRule) {
      const token = formatRecordForOnlyPatch(record);
      const existing = activeOnlyPatchRule.targets
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
      if (!existing.includes(token)) {
        const nextTargets = [...existing, token].join(',');
        setWorkspace((prev) => ({
          ...prev,
          onlyPatchRules: prev.onlyPatchRules.map((r) =>
            r.id === activeOnlyPatchRule.id ? {...r, targets: nextTargets} : r,
          ),
        }));
      }
      showToast(t.toasts.insertedIntoRule);
    } else if (activeTab === 'spid' && activeSpidRule) {
      setWorkspace((prev) => ({
        ...prev,
        spidRules: prev.spidRules.map((r) =>
          r.id === activeSpidRule.id
            ? {
                ...r,
                formType: mapRecordToSpidType(record.recordType),
                formOrEditorId: formatRecordForSpidOrKid(record),
              }
            : r,
        ),
      }));
      showToast(t.toasts.insertedIntoRule);
    } else if (activeTab === 'kid' && activeKidRule) {
      const token = formatRecordForSpidOrKid(record);
      const existing = activeKidRule.targets
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
      if (!existing.includes(token)) {
        const nextTargets = [...existing, token].join(', ');
        setWorkspace((prev) => ({
          ...prev,
          kidRules: prev.kidRules.map((r) =>
            r.id === activeKidRule.id ? {...r, targets: nextTargets} : r,
          ),
        }));
      }
      showToast(t.toasts.insertedIntoRule);
    }
  };

  const handleSendSingleToBuilder = (record: TesRecord) => {
    if (activeTab === 'spid') {
      addSpidRule({
        comment: `${record.fullName}`,
        formType: mapRecordToSpidType(record.recordType),
        formOrEditorId: formatRecordForSpidOrKid(record),
      });
    } else if (activeTab === 'kid') {
      addKidRule({
        comment: `${record.fullName}`,
        targetType: mapRecordToKidType(record.recordType),
        targets: formatRecordForSpidOrKid(record),
      });
    } else {
      const cat = mapRecordToOnlyPatchCategory(record.recordType);
      const spec = getFolderSpec(cat);
      addOnlyPatchRule({
        comment: `${record.fullName}`,
        category: cat,
        targetFile: `PatchForge_${cat}.ini`,
        filterType: spec.primaryFilter,
        targets: formatRecordForOnlyPatch(record),
      });
    }
  };

  const handleBatchSendToBuilder = (
    batch: TesRecord[],
    target: 'spid' | 'kid' | 'onlypatch',
  ) => {
    if (batch.length === 0) return;

    if (target === 'spid') {
      const newRules: SpidRule[] = batch.map((rec) => ({
        id: createId('spid'),
        enabled: true,
        comment: rec.fullName,
        targetFile: 'PatchForge_Batch_DISTR.ini',
        formType: mapRecordToSpidType(rec.recordType),
        formOrEditorId: formatRecordForSpidOrKid(rec),
        stringFilters: 'NONE',
        formFilters: 'ActorTypeNPC',
        levelFilters: 'NONE',
        traits: {gender: '', unique: '', summonable: '', child: '-Child'},
        count: '1',
        chance: '100',
      }));
      setWorkspace((prev) => ({...prev, spidRules: [...prev.spidRules, ...newRules]}));
      setSelectedSpidId(newRules[0].id);
      setActiveTab('spid');
      showToast(`${newRules.length} ${t.toasts.addedSpidBatch}`);
    } else if (target === 'kid') {
      const firstType = mapRecordToKidType(batch[0].recordType);
      addKidRule({
        comment: `KID (${batch.length})`,
        targetType: firstType,
        targets: batch.map(formatRecordForSpidOrKid).join(', '),
      });
      showToast(t.toasts.addedKidBatch);
    } else {
      const cat = mapRecordToOnlyPatchCategory(batch[0].recordType);
      const spec = getFolderSpec(cat);
      addOnlyPatchRule({
        comment: `OnlyPatch (${batch.length})`,
        category: cat,
        targetFile: `PatchForge_${cat}.ini`,
        filterType: spec.primaryFilter,
        targets: batch.map(formatRecordForOnlyPatch).join(','),
      });
      showToast(t.toasts.addedOnlyPatchBatch);
    }
    setSelectedRecordIds([]);
  };

  const handleApplyPasted = (
    identifiers: {spidOrKid: string; onlyPatch: string; label: string}[],
    target: 'spid' | 'kid' | 'onlypatch',
  ) => {
    if (identifiers.length === 0) return;
    if (target === 'spid') {
      const created: SpidRule[] = identifiers.map((item) => ({
        id: createId('spid'),
        enabled: true,
        comment: item.label,
        targetFile: 'PatchForge_DISTR.ini',
        formType: 'Item',
        formOrEditorId: item.spidOrKid,
        stringFilters: 'NONE',
        formFilters: 'ActorTypeNPC',
        levelFilters: 'NONE',
        traits: {gender: '', unique: '', summonable: '', child: '-Child'},
        count: '1',
        chance: '100',
      }));
      setWorkspace((prev) => ({...prev, spidRules: [...prev.spidRules, ...created]}));
      setSelectedSpidId(created[0].id);
      setActiveTab('spid');
    } else if (target === 'kid') {
      addKidRule({
        comment: `KID (${identifiers.length})`,
        targets: identifiers.map((i) => i.spidOrKid).join(', '),
      });
    } else {
      addOnlyPatchRule({
        comment: `OnlyPatch (${identifiers.length})`,
        targets: identifiers.map((i) => i.onlyPatch).join(','),
      });
    }
    showToast(`${identifiers.length} ${t.toasts.pastedApplied}`);
  };

  const showCatalogSidebar =
    activeTab === 'onlypatch' || activeTab === 'spid' || activeTab === 'kid';

  const handleDesktopWritten = () => {
    showToast(t.toasts.diskSaved);
    if (scannedEnv) {
      handleScanDesktopRoot(
        scannedEnv.rootPath,
        scannedEnv.activeProfile,
        selectedGameRoot || scannedEnv.gamePath,
      );
    }
  };

  return (
    <div className="flex min-h-screen flex-col bg-[#0D0F12] text-[#E6E3DC]">
      {/* Top Bar: 3 clean zones (Wordmark | Navigation | Language Switcher) */}
      <header className="sticky top-0 z-30 flex items-center justify-between gap-6 border-b border-[#252A34] bg-[#111419]/95 px-6 py-3.5 backdrop-blur">
        <a
          href="#top"
          onClick={(e) => {
            e.preventDefault();
            setActiveTab('loadorder');
          }}
          className="font-display text-lg font-bold tracking-wide text-[#DFBE7F] whitespace-nowrap shrink-0"
        >
          Skyrim LE PatchForge
        </a>

        <nav className="flex items-center gap-6 overflow-x-auto text-sm font-medium">
          {(
            [
              {id: 'loadorder', label: t.nav.loadorder},
              {id: 'onlypatch', label: t.nav.onlypatch},
              {id: 'spid', label: t.nav.spid},
              {id: 'kid', label: t.nav.kid},
              {id: 'logs', label: t.nav.logs},
            ] as const
          ).map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`border-b-2 py-1 text-sm transition-colors whitespace-nowrap shrink-0 ${
                  isActive
                    ? 'border-[#C9A86A] text-[#F3EFE6]'
                    : 'border-transparent text-[#9CA3AF] hover:text-[#E6E3DC]'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        <div className="inline-flex shrink-0 items-center rounded border border-[#2A303B] bg-[#0D0F12] p-0.5 text-[11px] font-semibold">
          {(['en', 'pt-BR', 'es'] as const).map((lang) => (
            <button
              key={lang}
              type="button"
              onClick={() => setLocale(lang)}
              className={`rounded px-2 py-1 transition-colors whitespace-nowrap ${
                locale === lang
                  ? 'bg-[#222730] text-[#DFBE7F]'
                  : 'text-[#8E95A2] hover:text-[#E6E3DC]'
              }`}
            >
              {LOCALE_LABELS[lang]}
            </button>
          ))}
        </div>
      </header>

      {/* Main Workspace */}
      <div className="flex flex-1 flex-col lg:flex-row">
        {showCatalogSidebar && (
          <RecordCatalogSidebar
            locale={locale}
            records={records}
            hasActiveRule={hasActiveRuleForTab}
            selectedIds={selectedRecordIds}
            onToggleSelect={(id) =>
              setSelectedRecordIds((prev) =>
                prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
              )
            }
            onClearSelection={() => setSelectedRecordIds([])}
            onSelectVisible={(ids) => setSelectedRecordIds(ids)}
            onInsertIntoCurrentRule={handleInsertIntoCurrentRule}
            onSendSingleToBuilder={handleSendSingleToBuilder}
            onBatchSendToBuilder={handleBatchSendToBuilder}
            onOpenPasteModal={() => setIsPasteOpen(true)}
            onGoToScanner={() => setActiveTab('loadorder')}
          />
        )}

        <main className="flex min-w-0 flex-1 flex-col bg-[#0D0F12]">
          {activeTab === 'loadorder' && (
            <LoadOrderView
              locale={locale}
              isDesktop={isDesktop}
              detectedCandidates={detectedCandidates}
              detectedGames={detectedGames}
              selectedManagerRoot={selectedManagerRoot}
              selectedGameRoot={selectedGameRoot}
              scannedEnv={scannedEnv}
              mods={mods}
              plugins={plugins}
              existingPatches={existingPatches}
              skypatcherHazards={skypatcherHazards}
              indexedRecordCount={records.length}
              detectedManager={detectedManager}
              parsingStatus={parsingStatus}
              hasDirectoryWriteHandle={Boolean(directoryHandle)}
              directoryHandleName={directoryHandle?.name || null}
              onSelectManagerRoot={handleSelectManagerRoot}
              onSelectGameRoot={handleSelectGameRoot}
              onPickManagerFolder={handlePickManagerFolder}
              onPickGameFolder={handlePickGameFolder}
              onOpenFolderPath={handleOpenFolderPath}
              onChangeDesktopProfile={(prof) =>
                scannedEnv &&
                handleScanDesktopRoot(
                  scannedEnv.rootPath,
                  prof,
                  selectedGameRoot || scannedEnv.gamePath,
                )
              }
              onRescanDesktop={() =>
                handleScanDesktopRoot(
                  selectedManagerRoot || scannedEnv?.rootPath || selectedGameRoot,
                  scannedEnv?.activeProfile,
                  selectedGameRoot || scannedEnv?.gamePath,
                )
              }
              onIndexDesktop={handleIndexDesktop}
              onImportFiles={handleImportFiles}
              onConnectWritableFolder={handleConnectWritableFolder}
              onTogglePluginEnabled={(filename) =>
                setPlugins((prev) =>
                  prev.map((p) => (p.filename === filename ? {...p, enabled: !p.enabled} : p)),
                )
              }
              onOpenIniInEditor={handleImportExistingIni}
            />
          )}

          {activeTab === 'onlypatch' && (
            <OnlyPatchBuilderView
              locale={locale}
              isDesktop={isDesktop}
              scannedEnv={scannedEnv}
              packName={workspace.packName}
              packVersion={workspace.packVersion}
              packAuthor={workspace.packAuthor}
              modManager={workspace.modManager}
              directoryHandle={directoryHandle}
              generatedFiles={onlyPatchFiles}
              rules={workspace.onlyPatchRules}
              loadedPlugins={plugins}
              existingPatches={existingPatches}
              records={records}
              selectedRuleId={selectedOpId}
              onSelectRule={setSelectedOpId}
              onAddRule={() => addOnlyPatchRule()}
              onDuplicateRule={(id) => {
                const src = workspace.onlyPatchRules.find((r) => r.id === id);
                if (src) {
                  addOnlyPatchRule({
                    ...src,
                    id: undefined,
                    operations: src.operations.map((o) => ({...o})),
                    comment: `${src.comment} (copy)`.trim(),
                  });
                }
              }}
              onUpdateRule={(id, patch) =>
                setWorkspace((prev) => ({
                  ...prev,
                  onlyPatchRules: prev.onlyPatchRules.map((r) =>
                    r.id === id ? {...r, ...patch} : r,
                  ),
                }))
              }
              onDeleteRule={(id) =>
                setWorkspace((prev) => ({
                  ...prev,
                  onlyPatchRules: prev.onlyPatchRules.filter((r) => r.id !== id),
                }))
              }
              onImportExistingIni={handleImportExistingIni}
              onUpdatePackMeta={(patch) => setWorkspace((prev) => ({...prev, ...patch}))}
              onRequestDirectoryHandle={handleConnectWritableFolder}
              onDesktopWritten={handleDesktopWritten}
              onOpenFolderPath={handleOpenFolderPath}
            />
          )}

          {activeTab === 'spid' && (
            <SpidBuilderView
              locale={locale}
              isDesktop={isDesktop}
              scannedEnv={scannedEnv}
              packName={workspace.packName}
              packVersion={workspace.packVersion}
              packAuthor={workspace.packAuthor}
              modManager={workspace.modManager}
              directoryHandle={directoryHandle}
              generatedFiles={spidFiles}
              rules={workspace.spidRules}
              loadedPlugins={plugins}
              existingPatches={existingPatches}
              records={records}
              selectedRuleId={selectedSpidId}
              onSelectRule={setSelectedSpidId}
              onAddRule={() => addSpidRule()}
              onDuplicateRule={(id) => {
                const src = workspace.spidRules.find((r) => r.id === id);
                if (src) addSpidRule({...src, id: undefined, comment: `${src.comment} (copy)`.trim()});
              }}
              onUpdateRule={(id, patch) =>
                setWorkspace((prev) => ({
                  ...prev,
                  spidRules: prev.spidRules.map((r) => (r.id === id ? {...r, ...patch} : r)),
                }))
              }
              onDeleteRule={(id) =>
                setWorkspace((prev) => ({
                  ...prev,
                  spidRules: prev.spidRules.filter((r) => r.id !== id),
                }))
              }
              onImportExistingIni={handleImportExistingIni}
              onUpdatePackMeta={(patch) => setWorkspace((prev) => ({...prev, ...patch}))}
              onRequestDirectoryHandle={handleConnectWritableFolder}
              onDesktopWritten={handleDesktopWritten}
              onOpenFolderPath={handleOpenFolderPath}
            />
          )}

          {activeTab === 'kid' && (
            <KidBuilderView
              locale={locale}
              isDesktop={isDesktop}
              scannedEnv={scannedEnv}
              packName={workspace.packName}
              packVersion={workspace.packVersion}
              packAuthor={workspace.packAuthor}
              modManager={workspace.modManager}
              directoryHandle={directoryHandle}
              generatedFiles={kidFiles}
              rules={workspace.kidRules}
              loadedPlugins={plugins}
              existingPatches={existingPatches}
              records={records}
              selectedRuleId={selectedKidId}
              onSelectRule={setSelectedKidId}
              onAddRule={() => addKidRule()}
              onDuplicateRule={(id) => {
                const src = workspace.kidRules.find((r) => r.id === id);
                if (src) addKidRule({...src, id: undefined, comment: `${src.comment} (copy)`.trim()});
              }}
              onUpdateRule={(id, patch) =>
                setWorkspace((prev) => ({
                  ...prev,
                  kidRules: prev.kidRules.map((r) => (r.id === id ? {...r, ...patch} : r)),
                }))
              }
              onDeleteRule={(id) =>
                setWorkspace((prev) => ({
                  ...prev,
                  kidRules: prev.kidRules.filter((r) => r.id !== id),
                }))
              }
              onImportExistingIni={handleImportExistingIni}
              onUpdatePackMeta={(patch) => setWorkspace((prev) => ({...prev, ...patch}))}
              onRequestDirectoryHandle={handleConnectWritableFolder}
              onDesktopWritten={handleDesktopWritten}
              onOpenFolderPath={handleOpenFolderPath}
            />
          )}

          {activeTab === 'logs' && (
            <SkseLogsView
              locale={locale}
              isDesktop={isDesktop}
              skseLogs={skseLogs}
              onlyPatchIni={scannedEnv?.onlyPatchIni || null}
              onRefreshLogs={handleRefreshSkseLogs}
              onPickLogsFolder={handlePickLogsFolder}
              onSaveOnlyPatchIni={handleSaveOnlyPatchIni}
            />
          )}
        </main>
      </div>

      {/* Toast Notification */}
      {toast && (
        <div className="fixed right-5 bottom-5 z-40 max-w-md rounded border border-[#C9A86A]/50 bg-[#1A1D24] px-4 py-3 text-xs text-[#F3EFE6] shadow-xl">
          {toast}
        </div>
      )}

      {/* Paste IDs Modal */}
      <PasteIdentifiersModal
        locale={locale}
        isOpen={isPasteOpen}
        loadedPlugins={plugins}
        onClose={() => setIsPasteOpen(false)}
        onApplyParsed={handleApplyPasted}
      />
    </div>
  );
}
