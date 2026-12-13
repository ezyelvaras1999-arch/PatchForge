import {Archive, CheckCircle2, Code2, FolderOutput, Terminal, X} from 'lucide-react';
import {useState} from 'react';
import {
  buildPackageZip,
  buildPowerShellInstaller,
  buildSourceRepoZip,
  triggerBlobDownload,
  writePackageToDirectoryHandle,
  type GeneratedIniFile,
} from '../core/modExporter';
import type {ModManagerTarget} from '../types/skyrim';

interface ExportModalProps {
  isOpen: boolean;
  packName: string;
  packVersion: string;
  packAuthor: string;
  modManager: ModManagerTarget;
  files: GeneratedIniFile[];
  directoryHandle: FileSystemDirectoryHandle | null;
  onUpdatePackMeta: (patch: {
    packName?: string;
    packVersion?: string;
    packAuthor?: string;
    modManager?: ModManagerTarget;
  }) => void;
  onRequestDirectoryHandle: () => Promise<FileSystemDirectoryHandle | null>;
  onClose: () => void;
}

export function ExportModal({
  isOpen,
  packName,
  packVersion,
  packAuthor,
  modManager,
  files,
  directoryHandle,
  onUpdatePackMeta,
  onRequestDirectoryHandle,
  onClose,
}: ExportModalProps) {
  const [includeMetaIni, setIncludeMetaIni] = useState(true);
  const [writeResult, setWriteResult] = useState<{
    status: 'idle' | 'writing' | 'done' | 'error';
    message: string;
  }>({status: 'idle', message: ''});

  if (!isOpen) return null;

  const opts = {
    packName: packName.trim() || 'PatchForge_SkyrimLE',
    packVersion: packVersion.trim() || '1.0.0',
    packAuthor: packAuthor.trim() || 'PatchForge',
    modManager,
    files,
    includeMetaIni,
  };

  const handleDownloadZip = () => {
    const zipBytes = buildPackageZip(opts);
    const safeFile = opts.packName.replace(/[^a-zA-Z0-9_\-. ]/g, '_') + '.zip';
    triggerBlobDownload(zipBytes, safeFile, 'application/zip');
    setWriteResult({
      status: 'done',
      message: `Pacote "${safeFile}" gerado com ${files.length} arquivos pronto para instalar no ${modManager}.`,
    });
  };

  const handleDownloadPs1 = () => {
    const script = buildPowerShellInstaller(opts);
    const safeFile = 'Instalar-' + opts.packName.replace(/[^a-zA-Z0-9_\-]/g, '_') + '.ps1';
    triggerBlobDownload(script, safeFile, 'text/plain;charset=utf-8');
    setWriteResult({
      status: 'done',
      message: `Script PowerShell "${safeFile}" baixado. Execute-o informando sua pasta MO2\\mods ou Skyrim\\Data.`,
    });
  };

  const handleDownloadSourceZip = () => {
    const {bytes, fileCount} = buildSourceRepoZip();
    triggerBlobDownload(bytes, 'SkyrimLE-PatchForge-GitHub-Source.zip', 'application/zip');
    setWriteResult({
      status: 'done',
      message: `Código-fonte completo (${fileCount} arquivos, incluindo Electron e GitHub Actions) baixado. Envie para o GitHub para gerar o .EXE na aba Actions.`,
    });
  };

  const handleWriteDirect = async () => {
    setWriteResult({status: 'writing', message: 'Gravando arquivos na pasta selecionada...'});
    try {
      let handle = directoryHandle;
      if (!handle) {
        handle = await onRequestDirectoryHandle();
      }
      if (!handle) {
        setWriteResult({
          status: 'error',
          message:
            'A escrita direta não está disponível neste navegador/iframe ou foi cancelada. Use "Baixar Pacote .ZIP" ou o script ".PS1".',
        });
        return;
      }
      const res = await writePackageToDirectoryHandle(handle, opts);
      setWriteResult({
        status: 'done',
        message: `${res.writtenPaths.length} arquivos gravados em "${res.baseLabel}". Atualize (F5) o MO2 ou faça Deploy no Vortex.`,
      });
    } catch (err) {
      setWriteResult({
        status: 'error',
        message:
          err instanceof Error
            ? `Não foi possível gravar diretamente (${err.message}). Baixe o pacote .ZIP para instalar no ${modManager}.`
            : 'Falha ao gravar na pasta selecionada.',
      });
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4">
      <div className="w-full max-w-2xl rounded-lg border border-[#323846] bg-[#14171C] shadow-2xl">
        <div className="flex items-center justify-between border-b border-[#252A34] px-5 py-4">
          <h2 className="font-display text-base font-semibold text-[#F3EFE6]">
            Exportar e Aplicar Pacote de Patch
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar exportação"
            className="rounded p-1 text-[#9CA3AF] hover:bg-[#222730] hover:text-[#E6E3DC]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-4 p-5">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-[#9CA3AF]">
                Nome do Mod / Pacote
              </label>
              <input
                type="text"
                value={packName}
                onChange={(e) => onUpdatePackMeta({packName: e.target.value})}
                className="mt-1.5 w-full rounded border border-[#2A303B] bg-[#0D0F12] px-3 py-2 text-xs text-[#E6E3DC] focus:border-[#C9A86A] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#9CA3AF]">Versão</label>
              <input
                type="text"
                value={packVersion}
                onChange={(e) => onUpdatePackMeta({packVersion: e.target.value})}
                className="mt-1.5 w-full rounded border border-[#2A303B] bg-[#0D0F12] px-3 py-2 font-mono text-xs text-[#E6E3DC] focus:border-[#C9A86A] focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-[#9CA3AF]">
                Gerenciador de Mods Alvo
              </label>
              <div className="mt-1.5 flex gap-2">
                <button
                  type="button"
                  onClick={() => onUpdatePackMeta({modManager: 'MO2'})}
                  className={`flex-1 rounded border px-3 py-2 text-xs font-medium transition-colors ${
                    modManager === 'MO2'
                      ? 'border-[#C9A86A] bg-[#241F14] text-[#DFBE7F]'
                      : 'border-[#2A303B] bg-[#0D0F12] text-[#9CA3AF] hover:text-[#E6E3DC]'
                  }`}
                >
                  Mod Organizer 2
                </button>
                <button
                  type="button"
                  onClick={() => onUpdatePackMeta({modManager: 'Vortex'})}
                  className={`flex-1 rounded border px-3 py-2 text-xs font-medium transition-colors ${
                    modManager === 'Vortex'
                      ? 'border-[#C9A86A] bg-[#241F14] text-[#DFBE7F]'
                      : 'border-[#2A303B] bg-[#0D0F12] text-[#9CA3AF] hover:text-[#E6E3DC]'
                  }`}
                >
                  Vortex
                </button>
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#9CA3AF]">Autor</label>
              <input
                type="text"
                value={packAuthor}
                onChange={(e) => onUpdatePackMeta({packAuthor: e.target.value})}
                className="mt-1.5 w-full rounded border border-[#2A303B] bg-[#0D0F12] px-3 py-2 text-xs text-[#E6E3DC] focus:border-[#C9A86A] focus:outline-none"
              />
            </div>
          </div>

          {modManager === 'MO2' && (
            <label className="flex items-center gap-2 text-xs text-[#D1D5DB]">
              <input
                type="checkbox"
                checked={includeMetaIni}
                onChange={(e) => setIncludeMetaIni(e.target.checked)}
                className="h-4 w-4 accent-[#C9A86A]"
              />
              Incluir <span className="font-mono text-[#DFBE7F]">meta.ini</span> para registro automático na lista do MO2
            </label>
          )}

          {/* File output summary */}
          <div className="rounded border border-[#252A34] bg-[#0F1216] p-3.5">
            <div className="text-xs font-medium text-[#9CA3AF] tabular-nums">
              Estrutura do pacote ({files.length} arquivo{files.length !== 1 ? 's' : ''} de patch)
            </div>
            {files.length === 0 ? (
              <div className="mt-2 text-xs text-[#DC2626]">
                Nenhuma regra ativa para exportar. Crie ou ative ao menos uma regra antes de exportar.
              </div>
            ) : (
              <ul className="mt-2 max-h-36 space-y-1 overflow-y-auto font-mono text-xs text-[#E6E3DC]">
                {files.map((f) => (
                  <li key={f.path} className="flex items-center justify-between gap-2">
                    <span className="truncate">{f.path}</span>
                    <span className="shrink-0 text-[11px] text-[#8E95A2] tabular-nums">
                      {f.framework} · {f.ruleCount} linhas
                    </span>
                  </li>
                ))}
                {modManager === 'MO2' && includeMetaIni && (
                  <li className="text-[#8E95A2]">meta.ini</li>
                )}
              </ul>
            )}
          </div>

          {writeResult.status !== 'idle' && (
            <div
              className={`flex items-start gap-2 rounded border px-3.5 py-2.5 text-xs ${
                writeResult.status === 'error'
                  ? 'border-[#DC2626]/40 bg-[#DC2626]/10 text-[#FCA5A5]'
                  : writeResult.status === 'done'
                    ? 'border-[#22C55E]/30 bg-[#22C55E]/10 text-[#86EFAC]'
                    : 'border-[#C9A86A]/40 bg-[#C9A86A]/10 text-[#DFBE7F]'
              }`}
            >
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{writeResult.message}</span>
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2.5 border-t border-[#252A34] px-5 py-4">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={files.length === 0}
              onClick={handleDownloadPs1}
              className="inline-flex items-center gap-2 rounded border border-[#2D3440] bg-[#1A1E25] px-3.5 py-2 text-xs font-medium text-[#E6E3DC] hover:border-[#C9A86A]/50 disabled:opacity-40 whitespace-nowrap"
            >
              <Terminal className="h-4 w-4 text-[#C9A86A]" />
              Script .PS1
            </button>

            <button
              type="button"
              onClick={handleDownloadSourceZip}
              className="inline-flex items-center gap-2 rounded border border-[#2D3440] bg-[#1A1E25] px-3.5 py-2 text-xs font-medium text-[#E6E3DC] hover:border-[#C9A86A]/50 whitespace-nowrap"
            >
              <Code2 className="h-4 w-4 text-[#C9A86A]" />
              Código GitHub (.ZIP para .EXE)
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              disabled={files.length === 0}
              onClick={handleWriteDirect}
              className="inline-flex items-center gap-2 rounded border border-[#C9A86A]/50 bg-[#1B1812] px-4 py-2 text-xs font-medium text-[#DFBE7F] hover:bg-[#282218] disabled:opacity-40 whitespace-nowrap"
            >
              <FolderOutput className="h-4 w-4" />
              Aplicar na Pasta Local
            </button>

            <button
              type="button"
              disabled={files.length === 0}
              onClick={handleDownloadZip}
              className="inline-flex items-center gap-2 rounded border border-[#C9A86A] bg-[#C9A86A] px-4 py-2 text-xs font-semibold text-[#111317] transition-colors hover:bg-[#DFBE7F] disabled:opacity-40 whitespace-nowrap"
            >
              <Archive className="h-4 w-4" />
              Baixar .ZIP ({modManager})
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
