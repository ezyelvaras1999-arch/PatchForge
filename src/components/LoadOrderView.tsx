import {
  AlertTriangle,
  ArrowUpRight,
  CheckCircle2,
  Code2,
  Cpu,
  Database,
  ExternalLink,
  FileCode2,
  FolderOpen,
  HardDrive,
  HardDriveUpload,
  RefreshCw,
  Search,
  ShieldAlert,
  XCircle,
} from 'lucide-react';
import {useRef, useState, type DragEvent} from 'react';
import {buildSourceRepoZip, triggerBlobDownload} from '../core/modExporter';
import {getTranslator} from '../i18n/translations';
import type {
  DetectedEnvironmentCandidate,
  DetectedGameCandidate,
  EnvironmentScanResult,
  ExistingPatchFile,
  I18nLocale,
  ModEntry,
  PluginInfo,
  SkyPatcherHazard,
} from '../types/skyrim';

interface LoadOrderViewProps {
  locale: I18nLocale;
  isDesktop: boolean;
  detectedCandidates: DetectedEnvironmentCandidate[];
  detectedGames: DetectedGameCandidate[];
  selectedManagerRoot: string;
  selectedGameRoot: string;
  scannedEnv: EnvironmentScanResult | null;
  mods: ModEntry[];
  plugins: PluginInfo[];
  existingPatches: ExistingPatchFile[];
  skypatcherHazards: SkyPatcherHazard[];
  indexedRecordCount: number;
  detectedManager: 'MO2' | 'Vortex' | 'Data';
  parsingStatus: {active: boolean; fileName: string; progress: number} | null;
  hasDirectoryWriteHandle: boolean;
  directoryHandleName: string | null;
  onSelectManagerRoot: (rootPath: string) => void;
  onSelectGameRoot: (gamePath: string) => void;
  onPickManagerFolder: () => void;
  onPickGameFolder: () => void;
  onOpenFolderPath: (targetPath: string) => void;
  onChangeDesktopProfile: (profileName: string) => void;
  onRescanDesktop: () => void;
  onIndexDesktop: () => void;
  onImportFiles: (files: File[]) => void;
  onConnectWritableFolder: () => void;
  onTogglePluginEnabled: (filename: string) => void;
  onOpenIniInEditor: (patch: ExistingPatchFile) => void;
}

export function LoadOrderView({
  locale,
  isDesktop,
  detectedCandidates,
  detectedGames,
  selectedManagerRoot,
  selectedGameRoot,
  scannedEnv,
  mods,
  plugins,
  existingPatches,
  skypatcherHazards,
  indexedRecordCount,
  detectedManager,
  parsingStatus,
  hasDirectoryWriteHandle,
  directoryHandleName,
  onSelectManagerRoot,
  onSelectGameRoot,
  onPickManagerFolder,
  onPickGameFolder,
  onOpenFolderPath,
  onChangeDesktopProfile,
  onRescanDesktop,
  onIndexDesktop,
  onImportFiles,
  onConnectWritableFolder,
  onTogglePluginEnabled,
  onOpenIniInEditor,
}: LoadOrderViewProps) {
  const t = getTranslator(locale);
  const folderInputRef = useRef<HTMLInputElement>(null);
  const filesInputRef = useRef<HTMLInputElement>(null);
  const [subTab, setSubTab] = useState<'mods' | 'plugins' | 'inis'>('mods');
  const [query, setQuery] = useState('');
  const [onlyActiveMods, setOnlyActiveMods] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [inspectedPatch, setInspectedPatch] = useState<ExistingPatchFile | null>(null);

  const handleDrop = async (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    const items = Array.from(e.dataTransfer.files);
    if (items.length > 0) {
      onImportFiles(items);
    }
  };

  const handleDownloadSourceZip = () => {
    const {bytes} = buildSourceRepoZip();
    triggerBlobDownload(bytes, 'SkyrimLE-PatchForge-GitHub-Source.zip', 'application/zip');
  };

  const q = query.trim().toLowerCase();
  const filteredPlugins = plugins.filter((p) => !q || p.filename.toLowerCase().includes(q));
  const filteredMods = mods.filter(
    (m) => (!onlyActiveMods || m.enabled) && (!q || m.name.toLowerCase().includes(q)),
  );
  const filteredPatches = existingPatches.filter(
    (p) =>
      !q ||
      p.modName.toLowerCase().includes(q) ||
      p.relativePath.toLowerCase().includes(q) ||
      p.framework.toLowerCase().includes(q),
  );

  const activePluginsCount = plugins.filter((p) => p.enabled).length;
  const gameInfo = scannedEnv?.gameInfo;
  const isLeVersion = Boolean(gameInfo?.tesvVersion && gameInfo.tesvVersion.startsWith('1.9.32'));

  return (
    <div className="mx-auto flex w-full max-w-[1440px] flex-1 flex-col gap-5 p-6">
      {/* Header */}
      <section className="rounded-lg border border-[#282E38] bg-[#14171C] p-5">
        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
          <div>
            <h1 className="font-display text-xl font-bold tracking-wide text-[#F3EFE6]">
              {t.loadorder.title}
            </h1>
            <p className="mt-1 text-sm text-[#9CA3AF]">
              {isDesktop ? t.loadorder.subtitleDesktop : t.loadorder.subtitleBrowser}
            </p>
          </div>

          {isDesktop ? (
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={onRescanDesktop}
                disabled={!selectedManagerRoot && !selectedGameRoot}
                className="inline-flex items-center gap-2 rounded border border-[#323946] bg-[#1A1E25] px-4 py-2 text-xs font-medium text-[#E6E3DC] transition-colors hover:border-[#C9A86A]/50 disabled:opacity-40 whitespace-nowrap shrink-0"
              >
                <RefreshCw className="h-3.5 w-3.5 text-[#C9A86A]" />
                {t.loadorder.scanNow}
              </button>

              <button
                type="button"
                disabled={Boolean(parsingStatus?.active) || !scannedEnv}
                onClick={onIndexDesktop}
                className="inline-flex items-center gap-2 rounded border border-[#C9A86A] bg-[#C9A86A] px-4 py-2 text-xs font-semibold text-[#111317] transition-colors hover:bg-[#DFBE7F] disabled:opacity-40 whitespace-nowrap shrink-0"
              >
                <Database className="h-4 w-4" />
                {t.loadorder.indexPlugins}
              </button>
            </div>
          ) : (
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={onConnectWritableFolder}
                className="inline-flex items-center gap-2 rounded border border-[#C9A86A] bg-[#C9A86A] px-4 py-2 text-xs font-semibold text-[#111317] transition-colors hover:bg-[#DFBE7F] whitespace-nowrap shrink-0"
              >
                <FolderOpen className="h-4 w-4" />
                {t.loadorder.browserConnect}
              </button>

              <button
                type="button"
                onClick={() => folderInputRef.current?.click()}
                className="inline-flex items-center gap-2 rounded border border-[#323946] bg-[#1A1E25] px-4 py-2 text-xs font-medium text-[#E6E3DC] transition-colors hover:border-[#C9A86A]/50 hover:bg-[#222730] whitespace-nowrap shrink-0"
              >
                <FolderOpen className="h-4 w-4 text-[#C9A86A]" />
                {t.loadorder.browserSelectFolder}
              </button>

              <button
                type="button"
                onClick={() => filesInputRef.current?.click()}
                className="inline-flex items-center gap-2 rounded border border-[#323946] bg-[#1A1E25] px-4 py-2 text-xs font-medium text-[#E6E3DC] transition-colors hover:border-[#C9A86A]/50 hover:bg-[#222730] whitespace-nowrap shrink-0"
              >
                <HardDriveUpload className="h-4 w-4 text-[#C9A86A]" />
                {t.loadorder.browserLoadEsp}
              </button>

              <button
                type="button"
                onClick={handleDownloadSourceZip}
                className="inline-flex items-center gap-1.5 rounded border border-[#2D3440] bg-[#0F1216] px-3 py-2 text-xs font-medium text-[#DFBE7F] transition-colors hover:border-[#C9A86A]/50 whitespace-nowrap shrink-0"
              >
                <Code2 className="h-3.5 w-3.5" />
                {t.loadorder.downloadSourceZipBtn}
              </button>
            </div>
          )}
        </div>

        {/* Desktop: Two Side-by-Side Target Cards (A: Original Game Folder | B: Mod Manager) */}
        {isDesktop && (
          <div className="mt-5 grid grid-cols-1 gap-4 lg:grid-cols-2">
            {/* Card A: Original Game Folder */}
            <div className="flex flex-col justify-between rounded-lg border border-[#252A34] bg-[#0F1216] p-4">
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="text-sm font-semibold text-[#F3EFE6]">
                      {t.loadorder.gameCardTitle}
                    </h2>
                    <p className="mt-0.5 text-xs text-[#9CA3AF]">{t.loadorder.gameCardDesc}</p>
                  </div>
                  <button
                    type="button"
                    onClick={onPickGameFolder}
                    className="inline-flex items-center gap-1.5 rounded border border-[#323946] bg-[#1A1E25] px-3 py-1.5 text-xs font-medium text-[#E6E3DC] hover:border-[#C9A86A]/50 whitespace-nowrap shrink-0"
                  >
                    <FolderOpen className="h-3.5 w-3.5 text-[#C9A86A]" />
                    {t.loadorder.browseGameFolder}
                  </button>
                </div>

                {/* Active Game Path */}
                {(selectedGameRoot || gameInfo?.gamePath) && (
                  <div className="mt-3 flex items-center justify-between gap-2 rounded border border-[#252A34] bg-[#14171C] px-3 py-2">
                    <span className="truncate font-mono text-xs text-[#DFBE7F]">
                      {selectedGameRoot || gameInfo?.gamePath}
                    </span>
                    <button
                      type="button"
                      onClick={() => onOpenFolderPath(selectedGameRoot || gameInfo?.gamePath || '')}
                      title={t.common.openFolder}
                      className="inline-flex items-center gap-1 text-[11px] text-[#9CA3AF] hover:text-[#DFBE7F] whitespace-nowrap shrink-0"
                    >
                      <ExternalLink className="h-3 w-3" />
                      {t.common.openFolder}
                    </button>
                  </div>
                )}

                {/* Detected Game Candidates */}
                {detectedGames.length > 0 && (
                  <div className="mt-3">
                    <div className="text-[11px] font-medium text-[#8E95A2]">
                      {t.loadorder.detectedGamesLabel}
                    </div>
                    <div className="mt-1.5 space-y-1.5">
                      {detectedGames.map((g) => {
                        const activePath = (selectedGameRoot || gameInfo?.gamePath || '').toLowerCase();
                        const isActive = activePath === g.gamePath.toLowerCase();
                        return (
                          <button
                            key={g.gamePath}
                            type="button"
                            onClick={() => onSelectGameRoot(g.gamePath)}
                            className={`flex w-full items-center justify-between gap-2 rounded border px-3 py-2 text-left text-xs transition-colors ${
                              isActive
                                ? 'border-[#C9A86A] bg-[#1E1C16]'
                                : 'border-[#252A34] bg-[#14171C] hover:border-[#3A4150]'
                            }`}
                          >
                            <div className="min-w-0">
                              <div className="truncate font-medium text-[#E6E3DC]">{g.label}</div>
                              <div className="truncate font-mono text-[11px] text-[#8E95A2]">
                                {g.gamePath}
                              </div>
                            </div>
                            {g.tesvVersion && (
                              <span className="shrink-0 font-mono text-[11px] text-[#86EFAC]">
                                v{g.tesvVersion}
                              </span>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>

              {/* Real Game Diagnostics */}
              {gameInfo && (
                <div className="mt-3.5 space-y-2 border-t border-[#1E232C] pt-3 text-xs">
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5">
                    {gameInfo.tesvExeExists ? (
                      <span
                        className={`inline-flex items-center gap-1.5 font-mono text-[11px] ${
                          isLeVersion ? 'text-[#86EFAC]' : 'text-[#FCD34D]'
                        }`}
                      >
                        {isLeVersion ? (
                          <CheckCircle2 className="h-3.5 w-3.5 text-[#22C55E]" />
                        ) : (
                          <AlertTriangle className="h-3.5 w-3.5 text-[#D97706]" />
                        )}
                        {t.loadorder.tesvVersionLabel}: {gameInfo.tesvVersion || '?'} (
                        {isLeVersion ? t.loadorder.tesvLeOk : t.loadorder.tesvVersionWarn})
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1.5 text-[11px] text-[#FCA5A5]">
                        <XCircle className="h-3.5 w-3.5" />
                        {t.loadorder.tesvMissing}
                      </span>
                    )}

                    <span
                      className={`inline-flex items-center gap-1.5 font-mono text-[11px] ${
                        gameInfo.skseLoaderExists && gameInfo.skseRuntimeDllExists
                          ? 'text-[#86EFAC]'
                          : 'text-[#8E95A2]'
                      }`}
                    >
                      {gameInfo.skseLoaderExists && gameInfo.skseRuntimeDllExists ? (
                        <CheckCircle2 className="h-3.5 w-3.5 text-[#22C55E]" />
                      ) : (
                        <XCircle className="h-3.5 w-3.5 text-[#6B7280]" />
                      )}
                      {t.loadorder.skseLoaderLabel}
                    </span>
                  </div>

                  <div className="flex flex-wrap gap-x-4 gap-y-1 font-mono text-[11px] text-[#9CA3AF]">
                    <span>
                      {t.loadorder.baseEsmsLabel}:{' '}
                      <strong className="text-[#E6E3DC]">
                        {gameInfo.baseEsms.length > 0 ? gameInfo.baseEsms.join(', ') : '—'}
                      </strong>
                    </span>
                    <span>
                      {t.loadorder.bsaCountLabel}:{' '}
                      <strong className="text-[#E6E3DC]">{gameInfo.bsaFiles.length}</strong>
                    </span>
                    <span>
                      {t.loadorder.sksePluginsDirCount}:{' '}
                      <strong className="text-[#E6E3DC]">{gameInfo.sksePluginsCount}</strong>
                    </span>
                  </div>
                </div>
              )}
            </div>

            {/* Card B: Mod Manager & Real Modlist */}
            <div className="flex flex-col justify-between rounded-lg border border-[#252A34] bg-[#0F1216] p-4">
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="text-sm font-semibold text-[#F3EFE6]">
                      {t.loadorder.managerCardTitle}
                    </h2>
                    <p className="mt-0.5 text-xs text-[#9CA3AF]">{t.loadorder.managerCardDesc}</p>
                  </div>
                  <button
                    type="button"
                    onClick={onPickManagerFolder}
                    className="inline-flex items-center gap-1.5 rounded border border-[#323946] bg-[#1A1E25] px-3 py-1.5 text-xs font-medium text-[#E6E3DC] hover:border-[#C9A86A]/50 whitespace-nowrap shrink-0"
                  >
                    <FolderOpen className="h-3.5 w-3.5 text-[#C9A86A]" />
                    {t.loadorder.browseManagerFolder}
                  </button>
                </div>

                {(selectedManagerRoot || scannedEnv?.rootPath) && (
                  <div className="mt-3 flex items-center justify-between gap-2 rounded border border-[#252A34] bg-[#14171C] px-3 py-2">
                    <span className="truncate font-mono text-xs text-[#DFBE7F]">
                      [{scannedEnv?.manager || detectedManager}]{' '}
                      {selectedManagerRoot || scannedEnv?.rootPath}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        onOpenFolderPath(selectedManagerRoot || scannedEnv?.rootPath || '')
                      }
                      title={t.common.openFolder}
                      className="inline-flex items-center gap-1 text-[11px] text-[#9CA3AF] hover:text-[#DFBE7F] whitespace-nowrap shrink-0"
                    >
                      <ExternalLink className="h-3 w-3" />
                      {t.common.openFolder}
                    </button>
                  </div>
                )}

                <div className="mt-3">
                  <div className="text-[11px] font-medium text-[#8E95A2]">
                    {t.loadorder.detectedManagersLabel}
                  </div>
                  {detectedCandidates.length === 0 ? (
                    <div className="mt-1 text-xs text-[#8E95A2]">{t.loadorder.noDetected}</div>
                  ) : (
                    <div className="mt-1.5 space-y-1.5">
                      {detectedCandidates.map((cand) => {
                        const activeRoot = (
                          selectedManagerRoot ||
                          scannedEnv?.rootPath ||
                          ''
                        ).toLowerCase();
                        const isActive = activeRoot === cand.rootPath.toLowerCase();
                        return (
                          <button
                            key={cand.rootPath}
                            type="button"
                            onClick={() => onSelectManagerRoot(cand.rootPath)}
                            className={`flex w-full items-center gap-2.5 rounded border px-3 py-2 text-left text-xs transition-colors ${
                              isActive
                                ? 'border-[#C9A86A] bg-[#1E1C16]'
                                : 'border-[#252A34] bg-[#14171C] hover:border-[#3A4150]'
                            }`}
                          >
                            <HardDrive className="h-3.5 w-3.5 shrink-0 text-[#C9A86A]" />
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center gap-2 font-medium text-[#E6E3DC]">
                                <span className="font-mono text-[#DFBE7F]">[{cand.manager}]</span>
                                <span className="truncate">{cand.label}</span>
                              </div>
                              <div className="truncate font-mono text-[11px] text-[#8E95A2]">
                                {cand.rootPath}
                              </div>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>

              {scannedEnv && (
                <div className="mt-3.5 flex flex-wrap items-center justify-between gap-2 border-t border-[#1E232C] pt-3 text-xs">
                  {scannedEnv.availableProfiles.length > 0 ? (
                    <div className="flex items-center gap-2">
                      <span className="text-[#9CA3AF]">{t.loadorder.profileLabel}:</span>
                      <select
                        value={scannedEnv.activeProfile}
                        onChange={(e) => onChangeDesktopProfile(e.target.value)}
                        className="rounded border border-[#2A303B] bg-[#14171C] px-2.5 py-1 text-xs text-[#DFBE7F] focus:border-[#C9A86A] focus:outline-none"
                      >
                        {scannedEnv.availableProfiles.map((prof) => (
                          <option key={prof} value={prof}>
                            {prof}
                          </option>
                        ))}
                      </select>
                    </div>
                  ) : (
                    <span className="font-mono text-[11px] text-[#8E95A2]">
                      {scannedEnv.manager}
                    </span>
                  )}

                  {scannedEnv.overwriteDir && (
                    <button
                      type="button"
                      onClick={() => onOpenFolderPath(scannedEnv.overwriteDir || '')}
                      className="inline-flex items-center gap-1 font-mono text-[11px] text-[#86EFAC] hover:underline"
                    >
                      <CheckCircle2 className="h-3 w-3" />
                      {t.loadorder.overwriteBadge}
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>
        )}

        {/* SKSE DLL Status */}
        {isDesktop && scannedEnv && (
          <div className="mt-4 rounded border border-[#252A34] bg-[#0F1216] p-3.5">
            <div className="flex items-center gap-2 text-xs font-medium text-[#9CA3AF]">
              <Cpu className="h-3.5 w-3.5 text-[#C9A86A]" />
              {t.loadorder.skseDllStatusTitle}
            </div>
            <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1.5 font-mono text-[11px]">
              {[
                {label: 'OnlyPatch.dll', ok: scannedEnv.skseDlls.onlyPatchDll},
                {label: 'po3_SpellPerkItemDistributor.dll', ok: scannedEnv.skseDlls.spidDll},
                {label: 'po3_KeywordItemDistributor.dll', ok: scannedEnv.skseDlls.kidDll},
                {label: 'po3_Tweaks.dll', ok: scannedEnv.skseDlls.tweaksDll},
                {label: 'po3_PapyrusExtender.dll', ok: scannedEnv.skseDlls.papyrusExtenderDll},
              ].map((dll) => (
                <span
                  key={dll.label}
                  className={`inline-flex items-center gap-1 ${
                    dll.ok ? 'text-[#86EFAC]' : 'text-[#8E95A2]'
                  }`}
                >
                  {dll.ok ? (
                    <CheckCircle2 className="h-3.5 w-3.5 text-[#22C55E]" />
                  ) : (
                    <XCircle className="h-3.5 w-3.5 text-[#6B7280]" />
                  )}
                  {dll.label}
                </span>
              ))}
            </div>

            {scannedEnv.skseDlls.skyPatcherConflictDll && (
              <div className="mt-3 flex items-start gap-2.5 rounded border border-[#DC2626]/40 bg-[#DC2626]/10 px-3 py-2 text-xs text-[#FCA5A5]">
                <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" />
                <div>
                  <div className="font-semibold">{t.loadorder.conflictSkyPatcherTitle}</div>
                  <div className="mt-0.5 text-[11px]">{t.loadorder.conflictSkyPatcherBody}</div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Browser File Inputs & Dropzone */}
        {!isDesktop && (
          <>
            <input
              ref={folderInputRef}
              type="file"
              className="hidden"
              webkitdirectory=""
              multiple
              onChange={(e) => {
                const list = e.target.files ? Array.from(e.target.files) : [];
                if (list.length > 0) onImportFiles(list);
                e.target.value = '';
              }}
            />

            <input
              ref={filesInputRef}
              type="file"
              className="hidden"
              accept=".esp,.esm,.bsa,.strings,.dlstrings,.ilstrings,.ini,.txt"
              multiple
              onChange={(e) => {
                const list = e.target.files ? Array.from(e.target.files) : [];
                if (list.length > 0) onImportFiles(list);
                e.target.value = '';
              }}
            />

            <div
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={handleDrop}
              className={`mt-4 flex flex-col items-center justify-between gap-3 rounded border border-dashed px-4 py-3 text-xs transition-colors sm:flex-row ${
                isDragging
                  ? 'border-[#C9A86A] bg-[#C9A86A]/10 text-[#F3EFE6]'
                  : 'border-[#2E3440] bg-[#0F1216] text-[#9CA3AF]'
              }`}
            >
              <span>{t.loadorder.browserDropHint}</span>
              <div className="flex items-center gap-3 text-xs tabular-nums">
                <span>
                  {t.loadorder.managerLabel}: {detectedManager}
                </span>
                <span aria-hidden="true">·</span>
                {hasDirectoryWriteHandle ? (
                  <span className="inline-flex items-center gap-1 text-[#22C55E]">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    {t.loadorder.directWriteActive} ({directoryHandleName})
                  </span>
                ) : (
                  <span className="text-[#8E95A2]">{t.loadorder.zipFallbackMode}</span>
                )}
              </div>
            </div>
          </>
        )}

        {/* SkyPatcher Backup .ini Hazard Warning */}
        {skypatcherHazards.length > 0 && (
          <div className="mt-4 rounded border border-[#D97706]/40 bg-[#D97706]/10 p-3 text-xs text-[#FCD34D]">
            <div className="flex items-center gap-2 font-semibold">
              <AlertTriangle className="h-4 w-4 shrink-0" />
              {t.loadorder.hazardTitle}
            </div>
            <p className="mt-1 text-[11px]">{t.loadorder.hazardBody}</p>
            <ul className="mt-1.5 list-disc pl-5 font-mono text-[11px]">
              {skypatcherHazards.map((h, i) => (
                <li key={i}>
                  {h.modName}: {h.relativePath}
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* Indexing Progress Bar */}
        {parsingStatus?.active && (
          <div className="mt-4 rounded border border-[#C9A86A]/30 bg-[#1A1812] p-3">
            <div className="flex items-center justify-between text-xs text-[#DFBE7F]">
              <span>
                {t.loadorder.indexingLabel}: {parsingStatus.fileName}
              </span>
              <span className="font-mono tabular-nums">{parsingStatus.progress}%</span>
            </div>
            <div className="mt-2 h-1.5 w-full overflow-hidden rounded bg-[#0D0F12]">
              <div
                className="h-full bg-[#C9A86A] transition-all duration-150"
                style={{width: `${parsingStatus.progress}%`}}
              />
            </div>
          </div>
        )}
      </section>

      {/* Summary metrics strip */}
      <div className="grid grid-cols-2 gap-4 rounded-lg border border-[#252A34] bg-[#14171C] px-5 py-3.5 sm:grid-cols-5">
        <div>
          <div className="text-xs text-[#9CA3AF]">{t.loadorder.metricMods}</div>
          <div className="mt-0.5 font-mono text-lg font-semibold text-[#F3EFE6] tabular-nums">
            {mods.filter((m) => m.enabled).length} / {mods.length}
          </div>
        </div>
        <div>
          <div className="text-xs text-[#9CA3AF]">{t.loadorder.metricPlugins}</div>
          <div className="mt-0.5 font-mono text-lg font-semibold text-[#F3EFE6] tabular-nums">
            {activePluginsCount} / {plugins.length}
          </div>
        </div>
        <div>
          <div className="text-xs text-[#9CA3AF]">{t.loadorder.metricRecords}</div>
          <div className="mt-0.5 font-mono text-lg font-semibold text-[#DFBE7F] tabular-nums">
            {indexedRecordCount.toLocaleString()}
          </div>
        </div>
        <div>
          <div className="text-xs text-[#9CA3AF]">{t.loadorder.metricInis}</div>
          <div className="mt-0.5 font-mono text-lg font-semibold text-[#F3EFE6] tabular-nums">
            {existingPatches.length}
          </div>
        </div>
        <div>
          <div className="text-xs text-[#9CA3AF]">{t.loadorder.metricLimitLe}</div>
          <div className="mt-0.5 flex items-center gap-1.5 font-mono text-lg font-semibold tabular-nums">
            {activePluginsCount >= 245 ? (
              <span className="inline-flex items-center gap-1 text-[#D97706]">
                <AlertTriangle className="h-4 w-4" />
                {activePluginsCount}/255
              </span>
            ) : (
              <span className="text-[#22C55E]">{activePluginsCount}/255</span>
            )}
          </div>
        </div>
      </div>

      {/* Sub-navigation + Search */}
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div className="inline-flex items-center gap-1 rounded border border-[#252A34] bg-[#14171C] p-1">
          <button
            type="button"
            onClick={() => setSubTab('mods')}
            className={`rounded px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
              subTab === 'mods'
                ? 'bg-[#222730] text-[#DFBE7F]'
                : 'text-[#9CA3AF] hover:text-[#E6E3DC]'
            }`}
          >
            {t.loadorder.tabMods} ({mods.length})
          </button>
          <button
            type="button"
            onClick={() => setSubTab('plugins')}
            className={`rounded px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
              subTab === 'plugins'
                ? 'bg-[#222730] text-[#DFBE7F]'
                : 'text-[#9CA3AF] hover:text-[#E6E3DC]'
            }`}
          >
            {t.loadorder.tabPlugins} ({plugins.length})
          </button>
          <button
            type="button"
            onClick={() => setSubTab('inis')}
            className={`rounded px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
              subTab === 'inis'
                ? 'bg-[#222730] text-[#DFBE7F]'
                : 'text-[#9CA3AF] hover:text-[#E6E3DC]'
            }`}
          >
            {t.loadorder.tabInis} ({existingPatches.length})
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {subTab === 'mods' && (
            <label className="flex items-center gap-2 text-xs text-[#9CA3AF]">
              <input
                type="checkbox"
                checked={onlyActiveMods}
                onChange={(e) => setOnlyActiveMods(e.target.checked)}
                className="h-3.5 w-3.5 accent-[#C9A86A]"
              />
              {t.loadorder.onlyActiveMods}
            </label>
          )}

          <div className="relative w-full sm:w-72">
            <Search className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-[#6B7280]" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t.loadorder.filterPlaceholder}
              className="w-full rounded border border-[#2A303B] bg-[#14171C] py-1.5 pr-3 pl-8 text-xs text-[#E6E3DC] placeholder-[#6B7280] focus:border-[#C9A86A] focus:outline-none"
            />
          </div>
        </div>
      </div>

      {/* Data Grid */}
      <div className="overflow-hidden rounded-lg border border-[#252A34] bg-[#14171C]">
        {subTab === 'mods' && (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-[#252A34] bg-[#181C22] text-[#9CA3AF]">
                  <th className="px-4 py-2.5 font-medium">{t.loadorder.colPriority}</th>
                  <th className="px-4 py-2.5 font-medium">{t.loadorder.colState}</th>
                  <th className="px-4 py-2.5 font-medium">{t.loadorder.colModName}</th>
                  <th className="px-4 py-2.5 font-medium">{t.loadorder.colFrameworks}</th>
                  <th className="px-4 py-2.5 text-right font-medium">
                    {t.loadorder.colPluginsCount}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#1E232B]">
                {filteredMods.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-4 py-8 text-center text-[#8E95A2]">
                      {t.loadorder.noModsEmpty}
                    </td>
                  </tr>
                ) : (
                  filteredMods.map((mod) => {
                    const frameworks = [
                      mod.hasOnlyPatchIni ? 'OnlyPatch' : null,
                      mod.hasSpidIni ? 'SPID' : null,
                      mod.hasKidIni ? 'KID' : null,
                    ].filter(Boolean);
                    return (
                      <tr key={mod.id} className="h-10 hover:bg-[#191D24]">
                        <td className="px-4 font-mono text-[#9CA3AF] tabular-nums">
                          #{mod.priority}
                        </td>
                        <td className="px-4">
                          <span className={mod.enabled ? 'text-[#22C55E]' : 'text-[#8E95A2]'}>
                            {mod.enabled ? t.common.active : t.common.inactive}
                          </span>
                        </td>
                        <td className="px-4 font-medium text-[#E6E3DC]">{mod.name}</td>
                        <td className="px-4 font-mono text-[11px] text-[#DFBE7F]">
                          {frameworks.length > 0 ? frameworks.join(' · ') : '—'}
                        </td>
                        <td className="px-4 text-right font-mono text-[#9CA3AF] tabular-nums">
                          {mod.plugins.length}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        )}

        {subTab === 'plugins' && (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-[#252A34] bg-[#181C22] text-[#9CA3AF]">
                  <th className="px-4 py-2.5 font-medium">{t.loadorder.colOrder}</th>
                  <th className="px-4 py-2.5 font-medium">{t.loadorder.colState}</th>
                  <th className="px-4 py-2.5 font-medium">{t.loadorder.colPlugin}</th>
                  <th className="px-4 py-2.5 font-medium">{t.loadorder.colModSource}</th>
                  <th className="px-4 py-2.5 text-right font-medium">{t.loadorder.colRecords}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#1E232B]">
                {filteredPlugins.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-4 py-8 text-center text-[#8E95A2]">
                      {t.loadorder.noPluginsEmpty}
                    </td>
                  </tr>
                ) : (
                  filteredPlugins.map((plugin) => (
                    <tr key={plugin.filename} className="h-10 hover:bg-[#191D24]">
                      <td className="px-4 font-mono text-[#9CA3AF] tabular-nums">
                        {plugin.loadOrderIndex.toString(16).toUpperCase().padStart(2, '0')}
                      </td>
                      <td className="px-4">
                        <button
                          type="button"
                          onClick={() => onTogglePluginEnabled(plugin.filename)}
                          className={`inline-flex items-center gap-1.5 text-xs font-medium whitespace-nowrap ${
                            plugin.enabled ? 'text-[#22C55E]' : 'text-[#8E95A2]'
                          }`}
                        >
                          <span
                            className={`inline-block h-3.5 w-3.5 rounded border text-center leading-3 ${
                              plugin.enabled
                                ? 'border-[#22C55E] bg-[#22C55E]/15 text-[#22C55E]'
                                : 'border-[#4B5563]'
                            }`}
                          >
                            {plugin.enabled ? '✓' : ''}
                          </span>
                          {plugin.enabled ? t.common.active : t.common.disabled}
                        </button>
                      </td>
                      <td className="px-4 font-mono text-[#E6E3DC]">
                        {plugin.filename}
                        {plugin.isMaster && (
                          <span className="ml-2 text-[11px] text-[#C9A86A]">· Master</span>
                        )}
                        {plugin.isLocalized && (
                          <span className="ml-2 text-[11px] text-[#8E95A2]">
                            · {t.loadorder.localizedBadge}
                          </span>
                        )}
                      </td>
                      <td className="px-4 text-[#9CA3AF]">
                        {plugin.modFolder || t.loadorder.dataFolderFallback}
                      </td>
                      <td className="px-4 text-right font-mono text-[#E6E3DC] tabular-nums">
                        {plugin.recordCount.toLocaleString()}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}

        {subTab === 'inis' && (
          <div className="divide-y divide-[#1E232B]">
            {filteredPatches.length === 0 ? (
              <div className="px-4 py-8 text-center text-xs text-[#8E95A2]">
                {t.loadorder.noInisEmpty}
              </div>
            ) : (
              filteredPatches.map((patch) => (
                <div
                  key={patch.id}
                  className="flex flex-col justify-between gap-3 px-4 py-3 hover:bg-[#191D24] sm:flex-row sm:items-center"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 text-xs font-medium text-[#E6E3DC]">
                      <FileCode2 className="h-4 w-4 shrink-0 text-[#C9A86A]" />
                      <span className="truncate font-mono">{patch.relativePath}</span>
                    </div>
                    <div className="mt-1 text-xs text-[#9CA3AF] tabular-nums">
                      <span className="font-semibold text-[#DFBE7F]">{patch.framework}</span>
                      <span aria-hidden="true"> · </span>
                      <span>{patch.modName}</span>
                      <span aria-hidden="true"> · </span>
                      <span>
                        {patch.lineCount} {t.loadorder.linesCount}
                      </span>
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        setInspectedPatch(inspectedPatch?.id === patch.id ? null : patch)
                      }
                      className="rounded border border-[#2D3440] bg-[#1A1E25] px-3 py-1.5 text-xs font-medium text-[#E6E3DC] hover:border-[#C9A86A]/50 whitespace-nowrap"
                    >
                      {inspectedPatch?.id === patch.id
                        ? t.loadorder.closeIni
                        : t.loadorder.inspectIni}
                    </button>

                    <button
                      type="button"
                      onClick={() => onOpenIniInEditor(patch)}
                      className="inline-flex items-center gap-1 rounded border border-[#C9A86A]/60 bg-[#231F16] px-3 py-1.5 text-xs font-medium text-[#DFBE7F] hover:bg-[#2E281B] whitespace-nowrap"
                    >
                      <ArrowUpRight className="h-3.5 w-3.5" />
                      {t.loadorder.openInEditor}
                    </button>
                  </div>
                </div>
              ))
            )}

            {inspectedPatch && (
              <div className="bg-[#0D0F12] p-4">
                <div className="mb-2 text-xs font-medium text-[#DFBE7F]">
                  {t.loadorder.iniContentOf} {inspectedPatch.relativePath}
                </div>
                <pre className="max-h-64 overflow-auto rounded border border-[#252A34] bg-[#12151A] p-3 font-mono text-xs leading-relaxed text-[#D1D5DB]">
                  {inspectedPatch.rawContent}
                </pre>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
