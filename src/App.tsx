import {Archive} from 'lucide-react';
import {useCallback, useEffect, useMemo, useState} from 'react';
import {ExportModal} from './components/ExportModal';
import {IniPreviewPanel} from './components/IniPreviewPanel';
import {KidBuilderView} from './components/KidBuilderView';
import {LoadOrderView} from './components/LoadOrderView';
import {OnlyPatchBuilderView} from './components/OnlyPatchBuilderView';
import {PasteIdentifiersModal} from './components/PasteIdentifiersModal';
import {RecordCatalogSidebar} from './components/RecordCatalogSidebar';
import {SkseLogsView} from './components/SkseLogsView';
import {SpidBuilderView} from './components/SpidBuilderView';
import {parseBsaBuffer, type ParsedBsaHandle} from './core/bsaParser';
import {analyzeFileList} from './core/modlistLoader';
import {getFolderSpec} from './core/onlyPatchSchema';
import {
  formatRecordForOnlyPatch,
  formatRecordForSpidOrKid,
  groupIniFiles,
  validateKidRule,
  validateOnlyPatchRule,
  validateSpidRule,
} from './core/patchEngine';
import {buildStringTableForPlugin, parseTes4Plugin} from './core/tes4Parser';
import {
  INITIAL_KID_RULES,
  INITIAL_ONLYPATCH_RULES,
  INITIAL_SPID_RULES,
  ONLYPATCH_PRESETS,
  SAMPLE_EXISTING_PATCHES,
  SAMPLE_MODS,
  SAMPLE_PLUGINS,
  SAMPLE_RECORDS,
} from './data/skyrimPresets';
import {getTranslator, LOCALE_LABELS} from './i18n/translations';
import type {
  DetectedEnvironmentCandidate,
  EnvironmentScanResult,
  ExistingPatchFile,
  I18nLocale,
  KidRule,
  KidTargetType,
  ModEntry,
  ModManagerTarget,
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

const STORAGE_KEY = 'skyrim_le_patchforge_workspace_v2';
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
        packAuthor: parsed.packAuthor || 'Modder LE',
        modManager: parsed.modManager || 'MO2',
        spidRules: Array.isArray(parsed.spidRules) ? parsed.spidRules : INITIAL_SPID_RULES,
        kidRules: Array.isArray(parsed.kidRules) ? parsed.kidRules : INITIAL_KID_RULES,
        onlyPatchRules: Array.isArray(parsed.onlyPatchRules)
          ? parsed.onlyPatchRules
          : INITIAL_ONLYPATCH_RULES,
      };
    }
  } catch {
    // Fallback to initial workspace
  }
  return {
    packName: 'PatchForge - Skyrim LE',
    packVersion: '1.0.0',
    packAuthor: 'Modder LE',
    modManager: 'MO2',
    spidRules: INITIAL_SPID_RULES,
    kidRules: INITIAL_KID_RULES,
    onlyPatchRules: INITIAL_ONLYPATCH_RULES,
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
  const [scannedEnv, setScannedEnv] = useState<EnvironmentScanResult | null>(null);
  const [skseLogs, setSkseLogs] = useState<SkseLogsResult | null>(null);
  const [skypatcherHazards, setSkypatcherHazards] = useState<SkyPatcherHazard[]>([]);

  const [mods, setMods] = useState<ModEntry[]>(() => (isDesktop ? [] : SAMPLE_MODS));
  const [plugins, setPlugins] = useState<PluginInfo[]>(() => (isDesktop ? [] : SAMPLE_PLUGINS));
  const [existingPatches, setExistingPatches] = useState<ExistingPatchFile[]>(SAMPLE_EXISTING_PATCHES);
  const [records, setRecords] = useState<TesRecord[]>(() => (isDesktop ? [] : SAMPLE_RECORDS));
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
  const [isExportOpen, setIsExportOpen] = useState(false);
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
    async (rootPath: string, profileName?: string) => {
      const bridge = window.patchForgeDesktop;
      if (!bridge) return;
      try {
        const res = await bridge.scanEnvironment(rootPath, profileName);
        setScannedEnv(res);
        setDetectedManager(res.manager);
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
        setDetectedCandidates(detected.candidates);
        if (detected.skseLogsDir) {
          const logsRes = await bridge.readSkseLogs(detected.skseLogsDir);
          setSkseLogs(logsRes);
        }
        if (detected.candidates.length > 0) {
          await handleScanDesktopRoot(detected.candidates[0].rootPath);
        }
      } catch {
        // Ignore initial auto-detect errors
      }
    })();

    return unsub;
  }, [handleScanDesktopRoot]);

  const handlePickDesktopFolder = async () => {
    const bridge = window.patchForgeDesktop;
    if (!bridge) return;
    const picked = await bridge.pickFolder(t.loadorder.browseFolder);
    if (picked) {
      await handleScanDesktopRoot(picked);
    }
  };

  const handleIndexDesktop = async () => {
    const bridge = window.patchForgeDesktop;
    if (!bridge || !scannedEnv) return;
    setParsingStatus({active: true, fileName: '...', progress: 0});
    try {
      const res = await bridge.indexEnvironmentPlugins(
        scannedEnv.rootPath,
        scannedEnv.activeProfile,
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
      await handleScanDesktopRoot(scannedEnv.rootPath, scannedEnv.activeProfile);
    }
    showToast(t.toasts.iniSaved);
  };

  const generatedFiles = useMemo(
    () => groupIniFiles(workspace.spidRules, workspace.kidRules, workspace.onlyPatchRules),
    [workspace.spidRules, workspace.kidRules, workspace.onlyPatchRules],
  );

  const {errorCount, warningCount} = useMemo(() => {
    let errors = 0;
    let warnings = 0;
    for (const r of workspace.spidRules) {
      if (!r.enabled) continue;
      const d = validateSpidRule(r, workspace.spidRules, plugins, existingPatches, locale);
      if (d.severity === 'error') errors++;
      if (d.severity === 'warning') warnings++;
    }
    for (const r of workspace.kidRules) {
      if (!r.enabled) continue;
      const d = validateKidRule(r, workspace.kidRules, plugins, existingPatches, locale);
      if (d.severity === 'error') errors++;
      if (d.severity === 'warning') warnings++;
    }
    for (const r of workspace.onlyPatchRules) {
      if (!r.enabled) continue;
      const d = validateOnlyPatchRule(r, workspace.onlyPatchRules, plugins, existingPatches, locale);
      if (d.severity === 'error') errors++;
      if (d.severity === 'warning') warnings++;
    }
    return {errorCount: errors, warningCount: warnings};
  }, [workspace, plugins, existingPatches, locale]);

  // Browser Fallback File Importer (including BSA + STRINGS + TES4)
  const handleImportFiles = async (files: File[]) => {
    try {
      const analyzed = await analyzeFileList(files);
      setDetectedManager(analyzed.detectedManager);
      setSkypatcherHazards(analyzed.skypatcherHazards);

      if (analyzed.mods.length > 0) setMods(analyzed.mods);
      setExistingPatches(analyzed.existingPatches);

      // Parse loose strings + BSA handles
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

  const handleRestoreSample = () => {
    setMods(SAMPLE_MODS);
    setPlugins(SAMPLE_PLUGINS);
    setExistingPatches(SAMPLE_EXISTING_PATCHES);
    setSkypatcherHazards([]);
    setRecords(SAMPLE_RECORDS);
    setDetectedManager('MO2');
    showToast(t.toasts.sampleRestored);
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
  const addOnlyPatchRule = (
    preset?: (typeof ONLYPATCH_PRESETS)[number],
    initial?: Partial<OnlyPatchRule>,
  ) => {
    const category = preset?.category || initial?.category || 'weapon';
    const spec = getFolderSpec(category);
    const presetTitle = preset ? t.presets[preset.titleKey].title : '';

    const newRule: OnlyPatchRule = {
      id: createId('op'),
      enabled: true,
      comment: presetTitle,
      category,
      targetFile: `PatchForge_${category}.ini`,
      filterType: preset?.filterType || spec.primaryFilter,
      targets: preset?.targets || '',
      extraFilters: preset?.extraFilters || '',
      operations: preset?.operations
        ? preset.operations.map((o) => ({...o}))
        : [{key: spec.actions[0]?.key || '', value: ''}],
      ...initial,
    };
    setWorkspace((prev) => ({...prev, onlyPatchRules: [...prev.onlyPatchRules, newRule]}));
    setSelectedOpId(newRule.id);
    setActiveTab('onlypatch');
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
    } else if (activeTab === 'onlypatch') {
      const cat = mapRecordToOnlyPatchCategory(record.recordType);
      const spec = getFolderSpec(cat);
      addOnlyPatchRule(undefined, {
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
      addOnlyPatchRule(undefined, {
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
      addOnlyPatchRule(undefined, {
        comment: `OnlyPatch (${identifiers.length})`,
        targets: identifiers.map((i) => i.onlyPatch).join(','),
      });
    }
    showToast(`${identifiers.length} ${t.toasts.pastedApplied}`);
  };

  return (
    <div className="flex min-h-screen flex-col bg-[#0D0F12] text-[#E6E3DC]">
      {/* Top Bar: 3 zones (Wordmark | Navigation | Language + Export CTA) */}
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

        <div className="flex shrink-0 items-center gap-3">
          <div className="inline-flex items-center rounded border border-[#2A303B] bg-[#0D0F12] p-0.5 text-[11px] font-semibold">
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

          <button
            type="button"
            onClick={() => setIsExportOpen(true)}
            className="inline-flex items-center gap-2 rounded border border-[#C9A86A] bg-[#C9A86A] px-4 py-2 text-xs font-semibold text-[#111317] transition-colors hover:bg-[#DFBE7F] whitespace-nowrap shrink-0"
          >
            <Archive className="h-3.5 w-3.5" />
            {t.nav.exportCta}
          </button>
        </div>
      </header>

      {/* Main Workspace */}
      <div className="flex flex-1 flex-col lg:flex-row">
        <RecordCatalogSidebar
          locale={locale}
          records={records}
          activeTab={activeTab}
          selectedIds={selectedRecordIds}
          onToggleSelect={(id) =>
            setSelectedRecordIds((prev) =>
              prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
            )
          }
          onClearSelection={() => setSelectedRecordIds([])}
          onSelectVisible={(ids) => setSelectedRecordIds(ids)}
          onSendSingleToBuilder={handleSendSingleToBuilder}
          onBatchSendToBuilder={handleBatchSendToBuilder}
          onOpenPasteModal={() => setIsPasteOpen(true)}
        />

        <main className="flex min-w-0 flex-1 flex-col bg-[#0D0F12]">
          {activeTab === 'loadorder' && (
            <LoadOrderView
              locale={locale}
              isDesktop={isDesktop}
              detectedCandidates={detectedCandidates}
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
              onSelectDesktopCandidate={(rootPath) => handleScanDesktopRoot(rootPath)}
              onPickDesktopFolder={handlePickDesktopFolder}
              onChangeDesktopProfile={(prof) =>
                scannedEnv && handleScanDesktopRoot(scannedEnv.rootPath, prof)
              }
              onRescanDesktop={() =>
                scannedEnv && handleScanDesktopRoot(scannedEnv.rootPath, scannedEnv.activeProfile)
              }
              onIndexDesktop={handleIndexDesktop}
              onImportFiles={handleImportFiles}
              onConnectWritableFolder={handleConnectWritableFolder}
              onTogglePluginEnabled={(filename) =>
                setPlugins((prev) =>
                  prev.map((p) => (p.filename === filename ? {...p, enabled: !p.enabled} : p)),
                )
              }
              onRestoreSample={handleRestoreSample}
            />
          )}

          {activeTab === 'onlypatch' && (
            <OnlyPatchBuilderView
              locale={locale}
              rules={workspace.onlyPatchRules}
              loadedPlugins={plugins}
              existingPatches={existingPatches}
              records={records}
              selectedRuleId={selectedOpId}
              onSelectRule={setSelectedOpId}
              onAddRule={(preset) => addOnlyPatchRule(preset)}
              onDuplicateRule={(id) => {
                const src = workspace.onlyPatchRules.find((r) => r.id === id);
                if (src) {
                  addOnlyPatchRule(undefined, {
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
            />
          )}

          {activeTab === 'spid' && (
            <SpidBuilderView
              locale={locale}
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
            />
          )}

          {activeTab === 'kid' && (
            <KidBuilderView
              locale={locale}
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

        <IniPreviewPanel
          locale={locale}
          files={generatedFiles}
          errorCount={errorCount}
          warningCount={warningCount}
        />
      </div>

      {/* Toast Notification */}
      {toast && (
        <div className="fixed right-5 bottom-5 z-40 max-w-md rounded border border-[#C9A86A]/50 bg-[#1A1D24] px-4 py-3 text-xs text-[#F3EFE6] shadow-xl">
          {toast}
        </div>
      )}

      {/* Modals */}
      <PasteIdentifiersModal
        locale={locale}
        isOpen={isPasteOpen}
        loadedPlugins={plugins}
        onClose={() => setIsPasteOpen(false)}
        onApplyParsed={handleApplyPasted}
      />

      <ExportModal
        locale={locale}
        isDesktop={isDesktop}
        scannedEnv={scannedEnv}
        isOpen={isExportOpen}
        packName={workspace.packName}
        packVersion={workspace.packVersion}
        packAuthor={workspace.packAuthor}
        modManager={workspace.modManager}
        files={generatedFiles}
        directoryHandle={directoryHandle}
        onUpdatePackMeta={(patch) => setWorkspace((prev) => ({...prev, ...patch}))}
        onRequestDirectoryHandle={handleConnectWritableFolder}
        onDesktopWritten={() =>
          scannedEnv && handleScanDesktopRoot(scannedEnv.rootPath, scannedEnv.activeProfile)
        }
        onClose={() => setIsExportOpen(false)}
      />
    </div>
  );
}
