import {X} from 'lucide-react';
import {useMemo, useState} from 'react';
import {parsePastedIdentifiers} from '../core/patchEngine';
import type {PluginInfo} from '../types/skyrim';

interface PasteIdentifiersModalProps {
  isOpen: boolean;
  loadedPlugins: PluginInfo[];
  onClose: () => void;
  onApplyParsed: (
    identifiers: {spidOrKid: string; onlyPatch: string; label: string}[],
    target: 'spid' | 'kid' | 'onlypatch',
  ) => void;
}

export function PasteIdentifiersModal({
  isOpen,
  loadedPlugins,
  onClose,
  onApplyParsed,
}: PasteIdentifiersModalProps) {
  const [rawText, setRawText] = useState('');
  const [defaultPlugin, setDefaultPlugin] = useState('Skyrim.esm');
  const [target, setTarget] = useState<'spid' | 'kid' | 'onlypatch'>('spid');

  const parsed = useMemo(
    () => parsePastedIdentifiers(rawText, defaultPlugin),
    [rawText, defaultPlugin],
  );

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4">
      <div className="w-full max-w-xl rounded-lg border border-[#323846] bg-[#14171C] shadow-2xl">
        <div className="flex items-center justify-between border-b border-[#252A34] px-5 py-4">
          <h2 className="font-display text-base font-semibold text-[#F3EFE6]">
            Colar FormIDs, EditorIDs ou Linhas do xEdit
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar janela"
            className="rounded p-1 text-[#9CA3AF] hover:bg-[#222730] hover:text-[#E6E3DC]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-4 p-5">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-[#9CA3AF]">
                Plugin Padrão (para FormIDs crus)
              </label>
              <input
                type="text"
                list="loaded-plugins-datalist"
                value={defaultPlugin}
                onChange={(e) => setDefaultPlugin(e.target.value)}
                className="mt-1.5 w-full rounded border border-[#2A303B] bg-[#0D0F12] px-3 py-2 font-mono text-xs text-[#E6E3DC] focus:border-[#C9A86A] focus:outline-none"
              />
              <datalist id="loaded-plugins-datalist">
                {loadedPlugins.map((p) => (
                  <option key={p.filename} value={p.filename} />
                ))}
              </datalist>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#9CA3AF]">
                Enviar Para Construtor
              </label>
              <select
                value={target}
                onChange={(e) => setTarget(e.target.value as 'spid' | 'kid' | 'onlypatch')}
                className="mt-1.5 w-full rounded border border-[#2A303B] bg-[#0D0F12] px-3 py-2 text-xs text-[#E6E3DC] focus:border-[#C9A86A] focus:outline-none"
              >
                <option value="spid">SPID (_DISTR.ini)</option>
                <option value="kid">KID (_KID.ini)</option>
                <option value="onlypatch">OnlyPatch (SkyPatcher)</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#9CA3AF]">
              Cole um ou mais identificadores (um por linha ou separados por vírgula)
            </label>
            <textarea
              rows={5}
              value={rawText}
              onChange={(e) => setRawText(e.target.value)}
              placeholder={`Exemplos aceitos:\n0x12EB7~Skyrim.esm\n[WEAP:00013989] SteelSword\nMyMod.esp|805\n00012E49`}
              className="mt-1.5 w-full rounded border border-[#2A303B] bg-[#0D0F12] p-3 font-mono text-xs text-[#E6E3DC] placeholder-[#6B7280] focus:border-[#C9A86A] focus:outline-none"
            />
          </div>

          <div className="rounded border border-[#252A34] bg-[#0F1216] p-3">
            <div className="text-xs font-medium text-[#9CA3AF] tabular-nums">
              Prévia normalizada ({parsed.length} identificador{parsed.length !== 1 ? 'es' : ''})
            </div>
            {parsed.length === 0 ? (
              <div className="mt-1 text-xs text-[#6B7280]">Nenhum item colado ainda.</div>
            ) : (
              <div className="mt-2 max-h-28 space-y-1 overflow-y-auto font-mono text-xs text-[#DFBE7F]">
                {parsed.map((item, idx) => (
                  <div key={idx}>
                    {target === 'onlypatch' ? item.onlyPatch : item.spidOrKid}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="flex items-center justify-end gap-3 border-t border-[#252A34] px-5 py-3.5">
          <button
            type="button"
            onClick={onClose}
            className="rounded border border-[#2D3440] bg-[#1A1E25] px-4 py-2 text-xs font-medium text-[#E6E3DC] hover:bg-[#222730]"
          >
            Cancelar
          </button>
          <button
            type="button"
            disabled={parsed.length === 0}
            onClick={() => {
              onApplyParsed(parsed, target);
              setRawText('');
              onClose();
            }}
            className="rounded border border-[#C9A86A] bg-[#C9A86A] px-4 py-2 text-xs font-semibold text-[#111317] transition-colors hover:bg-[#DFBE7F] disabled:cursor-not-allowed disabled:opacity-40"
          >
            Aplicar no Construtor
          </button>
        </div>
      </div>
    </div>
  );
}
