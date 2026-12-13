import {AlertTriangle, CheckCircle2, FileCode2, FolderOpen, HardDriveUpload, RotateCcw, Search} from 'lucide-react';
import {useRef, useState, type DragEvent} from 'react';
import type {ExistingPatchFile, ModEntry, PluginInfo} from '../types/skyrim';

interface LoadOrderViewProps {
  mods: ModEntry[];
  plugins: PluginInfo[];
  existingPatches: ExistingPatchFile[];
  detectedManager: 'MO2' | 'Vortex' | 'Data';
  parsingStatus: {active: boolean; fileName: string; progress: number} | null;
  hasDirectoryWriteHandle: boolean;
  directoryHandleName: string | null;
  onImportFiles: (files: File[]) => void;
  onConnectWritableFolder: () => void;
  onTogglePluginEnabled: (filename: string) => void;
  onRestoreSample: () => void;
}

export function LoadOrderView({
  mods,
  plugins,
  existingPatches,
  detectedManager,
  parsingStatus,
  hasDirectoryWriteHandle,
  directoryHandleName,
  onImportFiles,
  onConnectWritableFolder,
  onTogglePluginEnabled,
  onRestoreSample,
}: LoadOrderViewProps) {
  const folderInputRef = useRef<HTMLInputElement>(null);
  const filesInputRef = useRef<HTMLInputElement>(null);
  const [subTab, setSubTab] = useState<'plugins' | 'mods' | 'inis'>('plugins');
  const [query, setQuery] = useState('');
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

  const q = query.trim().toLowerCase();
  const filteredPlugins = plugins.filter((p) => !q || p.filename.toLowerCase().includes(q));
  const filteredMods = mods.filter((m) => !q || m.name.toLowerCase().includes(q));
  const filteredPatches = existingPatches.filter(
    (p) =>
      !q ||
      p.modName.toLowerCase().includes(q) ||
      p.relativePath.toLowerCase().includes(q) ||
      p.framework.toLowerCase().includes(q),
  );

  return (
    <div className="flex flex-1 flex-col gap-5 p-6">
      {/* Header & Import Dropzone */}
      <section className="rounded-lg border border-[#282E38] bg-[#14171C] p-5">
        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
          <div>
            <h1 className="font-display text-xl font-bold tracking-wide text-[#F3EFE6]">
              Ordem de Carga e Mods Locais
            </h1>
            <p className="mt-1 text-sm text-[#9CA3AF]">
              Importe sua pasta do Mod Organizer 2, Vortex ou Skyrim Data para extrair FormIDs de arquivos{' '}
              <span className="font-mono text-xs text-[#DFBE7F]">.esp / .esm</span> e mapear patches existentes.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={onConnectWritableFolder}
              className="inline-flex items-center gap-2 rounded border border-[#C9A86A] bg-[#C9A86A] px-4 py-2 text-xs font-semibold text-[#111317] transition-colors hover:bg-[#DFBE7F] whitespace-nowrap shrink-0"
            >
              <FolderOpen className="h-4 w-4" />
              Conectar Pasta (Leitura/Escrita)
            </button>

            <button
              type="button"
              onClick={() => folderInputRef.current?.click()}
              className="inline-flex items-center gap-2 rounded border border-[#323946] bg-[#1A1E25] px-4 py-2 text-xs font-medium text-[#E6E3DC] transition-colors hover:border-[#C9A86A]/50 hover:bg-[#222730] whitespace-nowrap shrink-0"
            >
              <FolderOpen className="h-4 w-4 text-[#C9A86A]" />
              Selecionar Pasta (MO2/Vortex)
            </button>

            <button
              type="button"
              onClick={() => filesInputRef.current?.click()}
              className="inline-flex items-center gap-2 rounded border border-[#323946] bg-[#1A1E25] px-4 py-2 text-xs font-medium text-[#E6E3DC] transition-colors hover:border-[#C9A86A]/50 hover:bg-[#222730] whitespace-nowrap shrink-0"
            >
              <HardDriveUpload className="h-4 w-4 text-[#C9A86A]" />
              Carregar .ESP / .ESM
            </button>

            <button
              type="button"
              onClick={onRestoreSample}
              className="inline-flex items-center gap-1.5 rounded border border-transparent px-3 py-2 text-xs font-medium text-[#9CA3AF] transition-colors hover:text-[#DFBE7F] whitespace-nowrap shrink-0"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Exemplo LE
            </button>
          </div>
        </div>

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
          accept=".esp,.esm,.ini,.txt"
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
          <span>
            Arraste arquivos <span className="font-mono text-[#E6E3DC]">.esp</span>,{' '}
            <span className="font-mono text-[#E6E3DC]">.esm</span>,{' '}
            <span className="font-mono text-[#E6E3DC]">modlist.txt</span>,{' '}
            <span className="font-mono text-[#E6E3DC]">plugins.txt</span> ou{' '}
            <span className="font-mono text-[#E6E3DC]">*.ini</span> para importar instantaneamente.
          </span>
          <div className="flex items-center gap-3 text-xs tabular-nums">
            <span>Gerenciador: {detectedManager}</span>
            <span aria-hidden="true">·</span>
            {hasDirectoryWriteHandle ? (
              <span className="inline-flex items-center gap-1 text-[#22C55E]">
                <CheckCircle2 className="h-3.5 w-3.5" />
                Escrita direta ativa ({directoryHandleName})
              </span>
            ) : (
              <span className="text-[#8E95A2]">Exportação via ZIP / Pasta</span>
            )}
          </div>
        </div>

        {parsingStatus?.active && (
          <div className="mt-4 rounded border border-[#C9A86A]/30 bg-[#1A1812] p-3">
            <div className="flex items-center justify-between text-xs text-[#DFBE7F]">
              <span>Lendo registros TES4: {parsingStatus.fileName}</span>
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

      {/* Summary metrics strip (unboxed text separators, tabular numerals) */}
      <div className="grid grid-cols-2 gap-4 rounded-lg border border-[#252A34] bg-[#14171C] px-5 py-3.5 sm:grid-cols-4">
        <div>
          <div className="text-xs text-[#9CA3AF]">Plugins na Ordem</div>
          <div className="mt-0.5 font-mono text-lg font-semibold text-[#F3EFE6] tabular-nums">
            {plugins.filter((p) => p.enabled).length} / {plugins.length}
          </div>
        </div>
        <div>
          <div className="text-xs text-[#9CA3AF]">Mods Detectados</div>
          <div className="mt-0.5 font-mono text-lg font-semibold text-[#F3EFE6] tabular-nums">
            {mods.length}
          </div>
        </div>
        <div>
          <div className="text-xs text-[#9CA3AF]">INIs Existentes</div>
          <div className="mt-0.5 font-mono text-lg font-semibold text-[#DFBE7F] tabular-nums">
            {existingPatches.length}
          </div>
        </div>
        <div>
          <div className="text-xs text-[#9CA3AF]">Limite de Plugins LE</div>
          <div className="mt-0.5 flex items-center gap-1.5 font-mono text-lg font-semibold tabular-nums">
            {plugins.filter((p) => p.enabled).length >= 245 ? (
              <span className="inline-flex items-center gap-1 text-[#D97706]">
                <AlertTriangle className="h-4 w-4" />
                {plugins.filter((p) => p.enabled).length}/255
              </span>
            ) : (
              <span className="text-[#22C55E]">
                {plugins.filter((p) => p.enabled).length}/255
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Sub-navigation + Search */}
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div className="inline-flex items-center gap-1 rounded border border-[#252A34] bg-[#14171C] p-1">
          <button
            type="button"
            onClick={() => setSubTab('plugins')}
            className={`rounded px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
              subTab === 'plugins'
                ? 'bg-[#222730] text-[#DFBE7F]'
                : 'text-[#9CA3AF] hover:text-[#E6E3DC]'
            }`}
          >
            Plugins ({plugins.length})
          </button>
          <button
            type="button"
            onClick={() => setSubTab('mods')}
            className={`rounded px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
              subTab === 'mods'
                ? 'bg-[#222730] text-[#DFBE7F]'
                : 'text-[#9CA3AF] hover:text-[#E6E3DC]'
            }`}
          >
            Lista de Mods ({mods.length})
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
            Patches Existentes ({existingPatches.length})
          </button>
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-[#6B7280]" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filtrar lista..."
            className="w-full rounded border border-[#2A303B] bg-[#14171C] py-1.5 pr-3 pl-8 text-xs text-[#E6E3DC] placeholder-[#6B7280] focus:border-[#C9A86A] focus:outline-none"
          />
        </div>
      </div>

      {/* Data Grid */}
      <div className="overflow-hidden rounded-lg border border-[#252A34] bg-[#14171C]">
        {subTab === 'plugins' && (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-[#252A34] bg-[#181C22] text-[#9CA3AF]">
                  <th className="px-4 py-2.5 font-medium">Ordem</th>
                  <th className="px-4 py-2.5 font-medium">Estado</th>
                  <th className="px-4 py-2.5 font-medium">Arquivo Plugin</th>
                  <th className="px-4 py-2.5 font-medium">Origem / Mod</th>
                  <th className="px-4 py-2.5 text-right font-medium">Registros Lidos</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#1E232B]">
                {filteredPlugins.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-4 py-8 text-center text-[#8E95A2]">
                      Nenhum plugin carregado. Importe sua pasta do MO2/Vortex ou carregue arquivos .esp/.esm.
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
                          {plugin.enabled ? 'Ativo' : 'Desativado'}
                        </button>
                      </td>
                      <td className="px-4 font-mono text-[#E6E3DC]">
                        {plugin.filename}
                        {plugin.isMaster && (
                          <span className="ml-2 text-[11px] text-[#C9A86A]">· Master</span>
                        )}
                      </td>
                      <td className="px-4 text-[#9CA3AF]">{plugin.modFolder || 'Pasta Data'}</td>
                      <td className="px-4 text-right font-mono text-[#E6E3DC] tabular-nums">
                        {plugin.recordCount.toLocaleString('pt-BR')}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}

        {subTab === 'mods' && (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-[#252A34] bg-[#181C22] text-[#9CA3AF]">
                  <th className="px-4 py-2.5 font-medium">Prioridade</th>
                  <th className="px-4 py-2.5 font-medium">Estado</th>
                  <th className="px-4 py-2.5 font-medium">Nome do Mod</th>
                  <th className="px-4 py-2.5 font-medium">Frameworks Detectados</th>
                  <th className="px-4 py-2.5 text-right font-medium">Plugins</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#1E232B]">
                {filteredMods.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-4 py-8 text-center text-[#8E95A2]">
                      Nenhum mod carregado no momento.
                    </td>
                  </tr>
                ) : (
                  filteredMods.map((mod) => {
                    const frameworks = [
                      mod.hasSpidIni ? 'SPID' : null,
                      mod.hasKidIni ? 'KID' : null,
                      mod.hasOnlyPatchIni ? 'OnlyPatch' : null,
                    ].filter(Boolean);
                    return (
                      <tr key={mod.id} className="h-10 hover:bg-[#191D24]">
                        <td className="px-4 font-mono text-[#9CA3AF] tabular-nums">
                          #{mod.priority}
                        </td>
                        <td className="px-4">
                          <span className={mod.enabled ? 'text-[#22C55E]' : 'text-[#8E95A2]'}>
                            {mod.enabled ? 'Ativo' : 'Inativo'}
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

        {subTab === 'inis' && (
          <div className="divide-y divide-[#1E232B]">
            {filteredPatches.length === 0 ? (
              <div className="px-4 py-8 text-center text-xs text-[#8E95A2]">
                Nenhum arquivo _DISTR.ini, _KID.ini ou SkyPatcher/*.ini encontrado na pasta importada.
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
                      <span>{patch.framework}</span>
                      <span aria-hidden="true"> · </span>
                      <span>{patch.modName}</span>
                      <span aria-hidden="true"> · </span>
                      <span>{patch.lineCount} linhas de regra</span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      setInspectedPatch(inspectedPatch?.id === patch.id ? null : patch)
                    }
                    className="rounded border border-[#2D3440] bg-[#1A1E25] px-3 py-1.5 text-xs font-medium text-[#E6E3DC] hover:border-[#C9A86A]/50 whitespace-nowrap shrink-0"
                  >
                    {inspectedPatch?.id === patch.id ? 'Fechar Código' : 'Inspecionar INI'}
                  </button>
                </div>
              ))
            )}

            {inspectedPatch && (
              <div className="bg-[#0D0F12] p-4">
                <div className="mb-2 text-xs font-medium text-[#DFBE7F]">
                  Conteúdo de {inspectedPatch.relativePath}
                </div>
                <pre className="max-h-60 overflow-auto rounded border border-[#252A34] bg-[#12151A] p-3 font-mono text-xs leading-relaxed text-[#D1D5DB]">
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
