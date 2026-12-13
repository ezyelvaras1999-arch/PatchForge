import {Archive} from 'lucide-react';
import {useEffect, useMemo, useState} from 'react';
import {ExportModal} from './components/ExportModal';
import {IniPreviewPanel} from './components/IniPreviewPanel';
import {KidBuilderView} from './components/KidBuilderView';
import {LoadOrderView} from './components/LoadOrderView';
import {OnlyPatchBuilderView} from './components/OnlyPatchBuilderView';
import {PasteIdentifiersModal} from './components/PasteIdentifiersModal';
import {RecordCatalogSidebar} from './components/RecordCatalogSidebar';
import {SpidBuilderView} from './components/SpidBuilderView';
import {analyzeFileList} from './core/modlistLoader';
import {
  formatRecordForOnlyPatch,
  formatRecordForSpidOrKid,
  groupIniFiles,
  ONLYPATCH_CATEGORY_META,
  validateKidRule,
  validateOnlyPatchRule,
  validateSpidRule,
} from './core/patchEngine';
import {parseTes4Plugin} from './core/tes4Parser';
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
import type {
  ExistingPatchFile,
  KidRule,
  KidTargetType,
  ModEntry,
  ModManagerTarget,
  OnlyPatchCategory,
  OnlyPatchRule,
  PatchWorkspace,
  PluginInfo,
  SpidFormType,
  SpidRule,
  TesRecord,
  WorkspaceTab,
} from './types/skyrim';

const STORAGE_KEY = 'skyrim_le_patchforge_workspace_v1';

function createId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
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
    case 'RACE':
      return 'Race';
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
      return 'alchemy';
    case 'OTFT':
      return 'outfit';
    case 'SPEL':
      return 'spell';
    case 'LVLI':
    case 'LVSP':
      return 'leveledList';
    case 'MOVT':
      return 'movementType';
    case 'PROJ':
      return 'projectile';
    case 'RACE':
      return 'race';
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
        lower.endsWith('.ini') ||
        lower === 'modlist.txt' ||
        lower === 'plugins.txt' ||
        lower === 'loadorder.txt'
      ) {
        const file = await (entry as FileSystemFileHandle).getFile();
        (file as File & {customRelativePath?: string}).customRelativePath = rel;
        collected.push(file);
      }
    } else if (entry.kind === 'directory') {
      const lowerDir = entry.name.toLowerCase();
      if (['textures', 'meshes', 'sound', 'music', 'video', 'interface'].includes(lowerDir)) {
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
  const [activeTab, setActiveTab] = useState<WorkspaceTab>('loadorder');
  const [workspace, setWorkspace] = useState<PatchWorkspace>(() => loadSavedWorkspace());

  const [mods, setMods] = useState<ModEntry[]>(SAMPLE_MODS);
  const [plugins, setPlugins] = useState<PluginInfo[]>(SAMPLE_PLUGINS);
  const [existingPatches, setExistingPatches] = useState<ExistingPatchFile[]>(SAMPLE_EXISTING_PATCHES);
  const [records, setRecords] = useState<TesRecord[]>(SAMPLE_RECORDS);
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

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => {
      setToast((current) => (current === msg ? null : current));
    }, 4000);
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
      const d = validateSpidRule(r, workspace.spidRules, plugins, existingPatches);
      if (d.severity === 'error') errors++;
      if (d.severity === 'warning') warnings++;
    }
    for (const r of workspace.kidRules) {
      if (!r.enabled) continue;
      const d = validateKidRule(r, workspace.kidRules, plugins, existingPatches);
      if (d.severity === 'error') errors++;
      if (d.severity === 'warning') warnings++;
    }
    for (const r of workspace.onlyPatchRules) {
      if (!r.enabled) continue;
      const d = validateOnlyPatchRule(r, workspace.onlyPatchRules, plugins, existingPatches);
      if (d.severity === 'error') errors++;
      if (d.severity === 'warning') warnings++;
    }
    return {errorCount: errors, warningCount: warnings};
  }, [workspace, plugins, existingPatches]);

  const handleImportFiles = async (files: File[]) => {
    try {
      const analyzed = await analyzeFileList(files);
      setDetectedManager(analyzed.detectedManager);

      if (analyzed.mods.length > 0) {
        setMods(analyzed.mods);
      }
      if (analyzed.existingPatches.length > 0) {
        setExistingPatches(analyzed.existingPatches);
      } else if (analyzed.mods.length > 0) {
        setExistingPatches([]);
      }

      const mergedPlugins = [...analyzed.plugins];
      const parsedRecords: TesRecord[] = [];

      for (const item of analyzed.espFilesToParse) {
        setParsingStatus({active: true, fileName: item.file.name, progress: 0});
        try {
          const buffer = await item.file.arrayBuffer();
          const res = await parseTes4Plugin(
            item.file.name,
            buffer,
            mergedPlugins.length,
            item.modName,
            (pct) => setParsingStatus({active: true, fileName: item.file.name, progress: pct}),
          );
          parsedRecords.push(...res.records);

          const existingIdx = mergedPlugins.findIndex(
            (p) => p.filename.toLowerCase() === res.plugin.filename.toLowerCase(),
          );
          if (existingIdx >= 0) {
            mergedPlugins[existingIdx] = {
              ...mergedPlugins[existingIdx],
              isMaster: res.plugin.isMaster,
              masters: res.plugin.masters,
              recordCount: res.plugin.recordCount,
              modFolder: item.modName || mergedPlugins[existingIdx].modFolder,
            };
          } else {
            mergedPlugins.push(res.plugin);
          }
        } catch (err) {
          showToast(
            err instanceof Error
              ? err.message
              : `Falha ao ler o plugin ${item.file.name}.`,
          );
        }
      }

      setParsingStatus(null);
      if (mergedPlugins.length > 0) {
        setPlugins(mergedPlugins);
      }
      if (parsedRecords.length > 0) {
        setRecords(parsedRecords);
      }

      showToast(
        `Importação concluída: ${mergedPlugins.length} plugins, ${parsedRecords.length.toLocaleString('pt-BR')} registros e ${analyzed.existingPatches.length} INIs existentes.`,
      );
    } catch (err) {
      setParsingStatus(null);
      showToast(err instanceof Error ? err.message : 'Erro ao processar arquivos importados.');
    }
  };

  const handleConnectWritableFolder = async (): Promise<FileSystemDirectoryHandle | null> => {
    const picker = (
      window as unknown as {
        showDirectoryPicker?: (opts?: {mode?: 'read' | 'readwrite'}) => Promise<FileSystemDirectoryHandle>;
      }
    ).showDirectoryPicker;

    if (!picker) {
      showToast(
        'Seu navegador não suporta escrita direta de pastas aqui. Use "Selecionar Pasta" e exporte em .ZIP.',
      );
      return null;
    }

    try {
      const handle = await picker({mode: 'readwrite'});
      setDirectoryHandle(handle);
      const files = await collectFilesFromDirectoryHandle(handle);
      if (files.length > 0) {
        await handleImportFiles(files);
      } else {
        showToast(`Pasta "${handle.name}" conectada para gravação direta.`);
      }
      return handle;
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        return null;
      }
      showToast(
        'Acesso direto bloqueado neste contexto. Use "Selecionar Pasta (MO2/Vortex)" e exporte o .ZIP.',
      );
      return null;
    }
  };

  const handleRestoreSample = () => {
    setMods(SAMPLE_MODS);
    setPlugins(SAMPLE_PLUGINS);
    setExistingPatches(SAMPLE_EXISTING_PATCHES);
    setRecords(SAMPLE_RECORDS);
    setDetectedManager('MO2');
    showToast('Conjunto de exemplo de Skyrim LE restaurado.');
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
  const addOnlyPatchRule = (preset?: (typeof ONLYPATCH_PRESETS)[number], initial?: Partial<OnlyPatchRule>) => {
    const category = preset?.category || initial?.category || 'weapon';
    const newRule: OnlyPatchRule = {
      id: createId('op'),
      enabled: true,
      comment: preset?.title || '',
      category,
      targetFile: `PatchForge_${category}.ini`,
      filterType: preset?.filterType || ONLYPATCH_CATEGORY_META[category].defaultFilter,
      targets: preset?.targets || '',
      extraFilters: '',
      operations: preset?.operations
        ? preset.operations.map((o) => ({...o}))
        : [{key: ONLYPATCH_CATEGORY_META[category].commonOps[0]?.key || 'attackDamage', value: ''}],
      ...initial,
    };
    setWorkspace((prev) => ({...prev, onlyPatchRules: [...prev.onlyPatchRules, newRule]}));
    setSelectedOpId(newRule.id);
    setActiveTab('onlypatch');
  };

  const handleSendSingleToBuilder = (record: TesRecord) => {
    if (activeTab === 'spid') {
      const formType = mapRecordToSpidType(record.recordType);
      addSpidRule({
        comment: `Distribuir ${record.fullName}`,
        formType,
        formOrEditorId: formatRecordForSpidOrKid(record),
      });
    } else if (activeTab === 'kid') {
      addKidRule({
        comment: `Keyword para ${record.fullName}`,
        targetType: mapRecordToKidType(record.recordType),
        targets: formatRecordForSpidOrKid(record),
      });
    } else if (activeTab === 'onlypatch') {
      const cat = mapRecordToOnlyPatchCategory(record.recordType);
      addOnlyPatchRule(undefined, {
        comment: `Ajustar ${record.fullName}`,
        category: cat,
        targetFile: `PatchForge_${cat}.ini`,
        filterType: ONLYPATCH_CATEGORY_META[cat].defaultFilter,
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
        comment: `Lote: ${rec.fullName}`,
        targetFile: 'PatchForge_Lote_DISTR.ini',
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
      showToast(`${newRules.length} regras adicionadas ao SPID.`);
    } else if (target === 'kid') {
      const firstType = mapRecordToKidType(batch[0].recordType);
      const targetsJoined = batch.map(formatRecordForSpidOrKid).join(', ');
      addKidRule({
        comment: `Lote KID (${batch.length} registros)`,
        targetType: firstType,
        targets: targetsJoined,
      });
      showToast(`Regra KID criada com ${batch.length} registros.`);
    } else {
      const cat = mapRecordToOnlyPatchCategory(batch[0].recordType);
      const targetsJoined = batch.map(formatRecordForOnlyPatch).join(',');
      addOnlyPatchRule(undefined, {
        comment: `Lote OnlyPatch (${batch.length} registros)`,
        category: cat,
        targetFile: `PatchForge_${cat}.ini`,
        filterType: ONLYPATCH_CATEGORY_META[cat].defaultFilter,
        targets: targetsJoined,
      });
      showToast(`Regra OnlyPatch criada com ${batch.length} alvos.`);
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
        comment: `Colado: ${item.label}`,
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
        comment: `Colado (${identifiers.length} itens)`,
        targets: identifiers.map((i) => i.spidOrKid).join(', '),
      });
    } else {
      addOnlyPatchRule(undefined, {
        comment: `Colado (${identifiers.length} alvos)`,
        targets: identifiers.map((i) => i.onlyPatch).join(','),
      });
    }
    showToast(`${identifiers.length} identificador(es) aplicado(s).`);
  };

  return (
    <div className="flex min-h-screen flex-col bg-[#0D0F12] text-[#E6E3DC]">
      {/* Top Bar Contract: Single row, 3 zones separated by gap-8 */}
      <header className="sticky top-0 z-30 flex items-center justify-between gap-8 border-b border-[#252A34] bg-[#111419]/95 px-6 py-3.5 backdrop-blur">
        {/* Zone 1: Single text element wordmark */}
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

        {/* Zone 2: 4 concise single-line navigation links */}
        <nav className="flex items-center gap-6 overflow-x-auto text-sm font-medium">
          {[
            {id: 'loadorder', label: 'Ordem de Carga'},
            {id: 'spid', label: 'SPID'},
            {id: 'kid', label: 'KID'},
            {id: 'onlypatch', label: 'OnlyPatch'},
          ].map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id as WorkspaceTab)}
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

        {/* Zone 3: 1 primary CTA */}
        <div className="shrink-0">
          <button
            type="button"
            onClick={() => setIsExportOpen(true)}
            className="inline-flex items-center gap-2 rounded border border-[#C9A86A] bg-[#C9A86A] px-4 py-2 text-xs font-semibold text-[#111317] transition-colors hover:bg-[#DFBE7F] whitespace-nowrap shrink-0"
          >
            <Archive className="h-3.5 w-3.5" />
            Exportar Pacote
          </button>
        </div>
      </header>

      {/* Main Workspace */}
      <div className="flex flex-1 flex-col lg:flex-row">
        <RecordCatalogSidebar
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
              mods={mods}
              plugins={plugins}
              existingPatches={existingPatches}
              detectedManager={detectedManager}
              parsingStatus={parsingStatus}
              hasDirectoryWriteHandle={Boolean(directoryHandle)}
              directoryHandleName={directoryHandle?.name || null}
              onImportFiles={handleImportFiles}
              onConnectWritableFolder={handleConnectWritableFolder}
              onTogglePluginEnabled={(filename) =>
                setPlugins((prev) =>
                  prev.map((p) =>
                    p.filename === filename ? {...p, enabled: !p.enabled} : p,
                  ),
                )
              }
              onRestoreSample={handleRestoreSample}
            />
          )}

          {activeTab === 'spid' && (
            <SpidBuilderView
              rules={workspace.spidRules}
              loadedPlugins={plugins}
              existingPatches={existingPatches}
              selectedRuleId={selectedSpidId}
              onSelectRule={setSelectedSpidId}
              onAddRule={() => addSpidRule()}
              onDuplicateRule={(id) => {
                const src = workspace.spidRules.find((r) => r.id === id);
                if (src) addSpidRule({...src, id: undefined, comment: `${src.comment} (cópia)`.trim()});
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
              rules={workspace.kidRules}
              loadedPlugins={plugins}
              existingPatches={existingPatches}
              selectedRuleId={selectedKidId}
              onSelectRule={setSelectedKidId}
              onAddRule={() => addKidRule()}
              onDuplicateRule={(id) => {
                const src = workspace.kidRules.find((r) => r.id === id);
                if (src) addKidRule({...src, id: undefined, comment: `${src.comment} (cópia)`.trim()});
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

          {activeTab === 'onlypatch' && (
            <OnlyPatchBuilderView
              rules={workspace.onlyPatchRules}
              loadedPlugins={plugins}
              existingPatches={existingPatches}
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
                    comment: `${src.comment} (cópia)`.trim(),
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
        </main>

        <IniPreviewPanel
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
        isOpen={isPasteOpen}
        loadedPlugins={plugins}
        onClose={() => setIsPasteOpen(false)}
        onApplyParsed={handleApplyPasted}
      />

      <ExportModal
        isOpen={isExportOpen}
        packName={workspace.packName}
        packVersion={workspace.packVersion}
        packAuthor={workspace.packAuthor}
        modManager={workspace.modManager}
        files={generatedFiles}
        directoryHandle={directoryHandle}
        onUpdatePackMeta={(patch) => setWorkspace((prev) => ({...prev, ...patch}))}
        onRequestDirectoryHandle={handleConnectWritableFolder}
        onClose={() => setIsExportOpen(false)}
      />
    </div>
  );
}
