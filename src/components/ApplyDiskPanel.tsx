import {Archive, CheckCircle2, ExternalLink, FolderOutput, Save} from 'lucide-react';
import {useState} from 'react';
import {
  buildPackageZip,
  triggerBlobDownload,
  writePackageToDirectoryHandle,
  type GeneratedIniFile,
} from '../core/modExporter';
import {getTranslator} from '../i18n/translations';
import type {EnvironmentScanResult, I18nLocale, ModManagerTarget} from '../types/skyrim';

interface ApplyDiskPanelProps {
  locale: I18nLocale;
  isDesktop: boolean;
  scannedEnv: EnvironmentScanResult | null;
  packName: string;
  packVersion: string;
  packAuthor: string;
  modManager: ModManagerTarget;
  files: GeneratedIniFile[];
  directoryHandle: FileSystemDirectoryHandle | null;
  onUpdatePackMeta: (patch: {packName?: string}) => void;
  onRequestDirectoryHandle: () => Promise<FileSystemDirectoryHandle | null>;
  onDesktopWritten?: () => void;
  onOpenFolderPath?: (targetPath: string) => void;
}

export function ApplyDiskPanel({
  locale,
  isDesktop,
  scannedEnv,
  packName,
  packVersion,
  packAuthor,
  modManager,
  files,
  directoryHandle,
  onUpdatePackMeta,
  onRequestDirectoryHandle,
  onDesktopWritten,
  onOpenFolderPath,
}: ApplyDiskPanelProps) {
  const t = getTranslator(locale);
  const [destMode, setDestMode] = useState<'mo2Mod' | 'mo2Overwrite' | 'data'>(() =>
    scannedEnv?.manager === 'MO2' ? 'mo2Mod' : 'data',
  );
  const [includeMetaIni, setIncludeMetaIni] = useState(true);
  const [activateInMo2, setActivateInMo2] = useState(true);
  const [writeState, setWriteState] = useState<{
    status: 'idle' | 'writing' | 'done' | 'error';
    message: string;
    destRoot?: string;
  }>({status: 'idle', message: ''});

  const canUseMo2 = !scannedEnv || scannedEnv.manager === 'MO2';
  const effectiveMode =
    destMode === 'mo2Overwrite' && !scannedEnv?.overwriteDir
      ? 'mo2Mod'
      : !canUseMo2 && destMode !== 'data'
        ? 'data'
        : destMode;

  const opts = {
    packName: packName.trim() || 'PatchForge_SkyrimLE',
    packVersion: packVersion.trim() || '1.0.0',
    packAuthor: packAuthor.trim() || 'PatchForge',
    modManager: effectiveMode === 'data' ? ('Vortex' as const) : modManager,
    files,
    includeMetaIni: effectiveMode === 'mo2Mod' && includeMetaIni,
  };

  const handleSaveDesktop = async () => {
    const bridge = window.patchForgeDesktop;
    if (!bridge) return;
    setWriteState({status: 'writing', message: t.diskBar.savingText});

    try {
      let targetRootPath = scannedEnv?.rootPath || scannedEnv?.dataDir || '';
      if (!targetRootPath) {
        const picked = await bridge.pickFolder(t.loadorder.browseManagerFolder);
        if (!picked) {
          setWriteState({status: 'idle', message: ''});
          return;
        }
        targetRootPath = picked;
      }

      const targetManager =
        effectiveMode === 'data'
          ? 'Data'
          : scannedEnv?.manager || (modManager === 'Vortex' ? 'Vortex' : 'MO2');

      const res = await bridge.applyPatchToDisk({
        manager: targetManager,
        targetRootPath:
          effectiveMode === 'data' ? scannedEnv?.dataDir || targetRootPath : targetRootPath,
        modsDir: effectiveMode === 'mo2Mod' ? scannedEnv?.modsDir : undefined,
        overwriteDir: effectiveMode === 'mo2Overwrite' ? scannedEnv?.overwriteDir : undefined,
        writeToOverwrite: effectiveMode === 'mo2Overwrite',
        profilesDir: scannedEnv?.profilesDir,
        activeProfile: scannedEnv?.activeProfile,
        packName: opts.packName,
        packVersion: opts.packVersion,
        packAuthor: opts.packAuthor,
        files: opts.files.map((f) => ({path: f.path, content: f.content})),
        includeMetaIni: opts.includeMetaIni,
        activateInMo2: effectiveMode === 'mo2Mod' && activateInMo2,
      });

      setWriteState({
        status: 'done',
        message: `${t.diskBar.savedSuccess} ${res.destRoot} (${res.writtenCount})`,
        destRoot: res.destRoot,
      });
      onDesktopWritten?.();
    } catch (err) {
      setWriteState({
        status: 'error',
        message: err instanceof Error ? err.message : 'Write failed',
      });
    }
  };

  const handleSaveBrowserFolder = async () => {
    setWriteState({status: 'writing', message: t.diskBar.savingText});
    try {
      let handle = directoryHandle;
      if (!handle) {
        handle = await onRequestDirectoryHandle();
      }
      if (!handle) {
        setWriteState({status: 'error', message: t.toasts.noBrowserWriteSupport});
        return;
      }
      const res = await writePackageToDirectoryHandle(handle, opts);
      setWriteState({
        status: 'done',
        message: `${t.diskBar.savedSuccess} ${res.baseLabel} (${res.writtenPaths.length})`,
      });
    } catch (err) {
      setWriteState({
        status: 'error',
        message: err instanceof Error ? err.message : t.toasts.directAccessBlocked,
      });
    }
  };

  const handleDownloadZipFallback = () => {
    const zipBytes = buildPackageZip(opts);
    const safeFile = opts.packName.replace(/[^a-zA-Z0-9_\-. ]/g, '_') + '.zip';
    triggerBlobDownload(zipBytes, safeFile, 'application/zip');
    setWriteState({
      status: 'done',
      message: `${safeFile} (${files.length})`,
    });
  };

  return (
    <section className="rounded-lg border border-[#2A303B] bg-[#12151A] p-4">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#222731] pb-3">
        <div className="flex items-center gap-2 text-xs font-semibold text-[#F3EFE6]">
          <Save className="h-4 w-4 text-[#C9A86A]" />
          <span>{t.diskBar.title}</span>
        </div>
        <span className="font-mono text-[11px] text-[#8E95A2]">{t.diskBar.utf8Reminder}</span>
      </div>

      {files.length === 0 ? (
        <div className="mt-3 text-xs text-[#8E95A2]">{t.diskBar.noActiveForTool}</div>
      ) : (
        <div className="mt-3 space-y-3">
          <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
            <div>
              <label className="block text-[11px] font-medium text-[#9CA3AF]">
                {t.diskBar.destLabel}
              </label>
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                {canUseMo2 && (
                  <button
                    type="button"
                    onClick={() => setDestMode('mo2Mod')}
                    className={`rounded border px-2.5 py-1.5 text-xs font-medium transition-colors ${
                      effectiveMode === 'mo2Mod'
                        ? 'border-[#C9A86A] bg-[#241F14] text-[#DFBE7F]'
                        : 'border-[#2A303B] bg-[#0D0F12] text-[#9CA3AF] hover:text-[#E6E3DC]'
                    }`}
                  >
                    {t.diskBar.destMo2Mod}
                  </button>
                )}

                {scannedEnv?.overwriteDir && (
                  <button
                    type="button"
                    onClick={() => setDestMode('mo2Overwrite')}
                    className={`rounded border px-2.5 py-1.5 text-xs font-medium transition-colors ${
                      effectiveMode === 'mo2Overwrite'
                        ? 'border-[#C9A86A] bg-[#241F14] text-[#DFBE7F]'
                        : 'border-[#2A303B] bg-[#0D0F12] text-[#9CA3AF] hover:text-[#E6E3DC]'
                    }`}
                  >
                    {t.diskBar.destMo2Overwrite}
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => setDestMode('data')}
                  className={`rounded border px-2.5 py-1.5 text-xs font-medium transition-colors ${
                    effectiveMode === 'data'
                      ? 'border-[#C9A86A] bg-[#241F14] text-[#DFBE7F]'
                      : 'border-[#2A303B] bg-[#0D0F12] text-[#9CA3AF] hover:text-[#E6E3DC]'
                  }`}
                >
                  {t.diskBar.destData}
                </button>
              </div>
            </div>

            {effectiveMode === 'mo2Mod' && (
              <div>
                <label className="block text-[11px] font-medium text-[#9CA3AF]">
                  {t.diskBar.modFolderNameLabel}
                </label>
                <input
                  type="text"
                  value={packName}
                  onChange={(e) => onUpdatePackMeta({packName: e.target.value})}
                  className="mt-1.5 w-full rounded border border-[#2A303B] bg-[#0D0F12] px-3 py-1.5 text-xs text-[#E6E3DC] focus:border-[#C9A86A] focus:outline-none"
                />
              </div>
            )}

            <div className="flex flex-col justify-end gap-1.5">
              {effectiveMode === 'mo2Mod' && (
                <>
                  <label className="flex items-center gap-2 text-xs text-[#D1D5DB]">
                    <input
                      type="checkbox"
                      checked={includeMetaIni}
                      onChange={(e) => setIncludeMetaIni(e.target.checked)}
                      className="h-3.5 w-3.5 accent-[#C9A86A]"
                    />
                    {t.diskBar.includeMetaIni}
                  </label>
                  {isDesktop && scannedEnv?.manager === 'MO2' && (
                    <label className="flex items-center gap-2 text-xs text-[#D1D5DB]">
                      <input
                        type="checkbox"
                        checked={activateInMo2}
                        onChange={(e) => setActivateInMo2(e.target.checked)}
                        className="h-3.5 w-3.5 accent-[#C9A86A]"
                      />
                      {t.diskBar.activateInMo2}
                    </label>
                  )}
                </>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 rounded border border-[#222731] bg-[#0D0F12] px-3 py-2">
            <div className="flex flex-wrap gap-2 font-mono text-[11px] text-[#9CA3AF]">
              {files.map((f) => (
                <span key={f.path} className="rounded bg-[#181C22] px-2 py-0.5 text-[#DFBE7F]">
                  {f.path}
                </span>
              ))}
            </div>

            {isDesktop ? (
              <button
                type="button"
                disabled={writeState.status === 'writing'}
                onClick={handleSaveDesktop}
                className="inline-flex items-center gap-2 rounded border border-[#C9A86A] bg-[#C9A86A] px-4 py-2 text-xs font-semibold text-[#111317] transition-colors hover:bg-[#DFBE7F] disabled:opacity-40 whitespace-nowrap shrink-0"
              >
                <FolderOutput className="h-4 w-4" />
                {t.diskBar.saveToDiskBtn}
              </button>
            ) : (
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleSaveBrowserFolder}
                  className="inline-flex items-center gap-2 rounded border border-[#C9A86A] bg-[#C9A86A] px-3.5 py-2 text-xs font-semibold text-[#111317] hover:bg-[#DFBE7F] whitespace-nowrap"
                >
                  <FolderOutput className="h-4 w-4" />
                  {t.diskBar.saveToBrowserFolderBtn}
                </button>
                <button
                  type="button"
                  onClick={handleDownloadZipFallback}
                  className="inline-flex items-center gap-2 rounded border border-[#323946] bg-[#1A1E25] px-3.5 py-2 text-xs font-medium text-[#E6E3DC] hover:border-[#C9A86A]/50 whitespace-nowrap"
                >
                  <Archive className="h-4 w-4 text-[#C9A86A]" />
                  {t.diskBar.downloadIniFilesBtn}
                </button>
              </div>
            )}
          </div>

          {writeState.status !== 'idle' && (
            <div
              className={`flex flex-wrap items-center justify-between gap-2 rounded border px-3 py-2 text-xs ${
                writeState.status === 'error'
                  ? 'border-[#DC2626]/40 bg-[#DC2626]/10 text-[#FCA5A5]'
                  : writeState.status === 'done'
                    ? 'border-[#22C55E]/30 bg-[#22C55E]/10 text-[#86EFAC]'
                    : 'border-[#C9A86A]/40 bg-[#C9A86A]/10 text-[#DFBE7F]'
              }`}
            >
              <div className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 shrink-0" />
                <span className="font-mono text-[11px]">{writeState.message}</span>
              </div>
              {isDesktop && writeState.destRoot && onOpenFolderPath && (
                <button
                  type="button"
                  onClick={() => onOpenFolderPath(writeState.destRoot!)}
                  className="inline-flex items-center gap-1 text-[11px] text-[#DFBE7F] hover:underline"
                >
                  <ExternalLink className="h-3 w-3" />
                  {t.common.openFolder}
                </button>
              )}
            </div>
          )}
        </div>
      )}
    </section>
  );
}
