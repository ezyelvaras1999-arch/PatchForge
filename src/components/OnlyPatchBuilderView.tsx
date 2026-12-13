import {AlertTriangle, CheckCircle2, Copy, Plus, Sparkles, Trash2, XCircle} from 'lucide-react';
import {useMemo} from 'react';
import {
  ONLYPATCH_CATEGORY_META,
  serializeOnlyPatchRule,
  validateOnlyPatchRule,
} from '../core/patchEngine';
import {ONLYPATCH_PRESETS} from '../data/skyrimPresets';
import type {
  ExistingPatchFile,
  OnlyPatchCategory,
  OnlyPatchFilterType,
  OnlyPatchRule,
  PluginInfo,
} from '../types/skyrim';

interface OnlyPatchBuilderViewProps {
  rules: OnlyPatchRule[];
  loadedPlugins: PluginInfo[];
  existingPatches: ExistingPatchFile[];
  selectedRuleId: string | null;
  onSelectRule: (id: string) => void;
  onAddRule: (preset?: (typeof ONLYPATCH_PRESETS)[number]) => void;
  onDuplicateRule: (id: string) => void;
  onUpdateRule: (id: string, patch: Partial<OnlyPatchRule>) => void;
  onDeleteRule: (id: string) => void;
}

const FILTER_TYPES: OnlyPatchFilterType[] = [
  'filterByWeapons',
  'filterByArmors',
  'filterByNpcs',
  'filterByAmmos',
  'filterByPotions',
  'filterByOutfits',
  'filterBySpells',
  'filterByKeywords',
  'filterByRaces',
  'filterByFactions',
  'filterByModNames',
  'filterByProjectiles',
  'filterByMovementTypes',
];

export function OnlyPatchBuilderView({
  rules,
  loadedPlugins,
  existingPatches,
  selectedRuleId,
  onSelectRule,
  onAddRule,
  onDuplicateRule,
  onUpdateRule,
  onDeleteRule,
}: OnlyPatchBuilderViewProps) {
  const activeRule = useMemo(
    () => rules.find((r) => r.id === selectedRuleId) || rules[0] || null,
    [rules, selectedRuleId],
  );

  const diagnosticsById = useMemo(() => {
    const map = new Map<string, ReturnType<typeof validateOnlyPatchRule>>();
    for (const r of rules) {
      map.set(r.id, validateOnlyPatchRule(r, rules, loadedPlugins, existingPatches));
    }
    return map;
  }, [rules, loadedPlugins, existingPatches]);

  const activeDiag = activeRule ? diagnosticsById.get(activeRule.id) : null;
  const categoryMeta = activeRule ? ONLYPATCH_CATEGORY_META[activeRule.category] : null;

  const handleOperationChange = (index: number, field: 'key' | 'value', val: string) => {
    if (!activeRule) return;
    const nextOps = activeRule.operations.map((op, i) =>
      i === index ? {...op, [field]: val} : op,
    );
    onUpdateRule(activeRule.id, {operations: nextOps});
  };

  const handleAddOperation = (key = '', value = '') => {
    if (!activeRule) return;
    onUpdateRule(activeRule.id, {
      operations: [...activeRule.operations, {key, value}],
    });
  };

  const handleRemoveOperation = (index: number) => {
    if (!activeRule) return;
    onUpdateRule(activeRule.id, {
      operations: activeRule.operations.filter((_, i) => i !== index),
    });
  };

  return (
    <div className="flex flex-1 flex-col gap-5 p-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="font-display text-xl font-bold tracking-wide text-[#F3EFE6]">
            Construtor OnlyPatch (SkyPatcher LE)
          </h1>
          <p className="mt-1 text-sm text-[#9CA3AF]">
            Modifique atributos de armas, armaduras, NPCs, munições e outfits em tempo de execução via{' '}
            <span className="font-mono text-xs text-[#DFBE7F]">
              Data/SKSE/Plugins/SkyPatcher/
            </span>
            .
          </p>
        </div>

        <button
          type="button"
          onClick={() => onAddRule()}
          className="inline-flex items-center gap-2 rounded border border-[#C9A86A] bg-[#C9A86A] px-4 py-2 text-xs font-semibold text-[#111317] transition-colors hover:bg-[#DFBE7F] whitespace-nowrap shrink-0"
        >
          <Plus className="h-4 w-4" />
          Nova Regra OnlyPatch
        </button>
      </div>

      {/* Presets bar */}
      <div className="rounded-lg border border-[#252A34] bg-[#14171C] p-4">
        <div className="flex items-center gap-2 text-xs font-medium text-[#DFBE7F]">
          <Sparkles className="h-3.5 w-3.5" />
          Modelos Rápidos de Skyrim LE
        </div>
        <div className="mt-2.5 grid grid-cols-1 gap-2.5 md:grid-cols-3">
          {ONLYPATCH_PRESETS.map((preset) => (
            <button
              key={preset.id}
              type="button"
              onClick={() => onAddRule(preset)}
              className="rounded border border-[#2A303B] bg-[#181C22] p-3 text-left transition-colors hover:border-[#C9A86A]/60 hover:bg-[#1F242D]"
            >
              <div className="text-xs font-semibold text-[#E6E3DC]">{preset.title}</div>
              <div className="mt-1 text-[11px] leading-relaxed text-[#9CA3AF]">
                {preset.description}
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* Rules list */}
      <div className="rounded-lg border border-[#252A34] bg-[#14171C]">
        <div className="border-b border-[#252A34] px-4 py-2.5 text-xs font-medium text-[#9CA3AF]">
          Regras OnlyPatch configuradas ({rules.length})
        </div>

        {rules.length === 0 ? (
          <div className="p-8 text-center">
            <p className="text-sm text-[#9CA3AF]">Nenhuma regra OnlyPatch criada ainda.</p>
            <button
              type="button"
              onClick={() => onAddRule()}
              className="mt-3 inline-flex items-center gap-1.5 rounded border border-[#C9A86A]/50 bg-[#1B1812] px-4 py-2 text-xs font-medium text-[#DFBE7F] hover:bg-[#282218]"
            >
              <Plus className="h-3.5 w-3.5" />
              Criar Primeira Regra OnlyPatch
            </button>
          </div>
        ) : (
          <div className="divide-y divide-[#1D222B]">
            {rules.map((rule) => {
              const diag = diagnosticsById.get(rule.id);
              const isSelected = activeRule?.id === rule.id;
              return (
                <div
                  key={rule.id}
                  onClick={() => onSelectRule(rule.id)}
                  className={`flex cursor-pointer items-center justify-between gap-3 px-4 py-2.5 transition-colors ${
                    isSelected ? 'bg-[#1D2028]' : 'hover:bg-[#181C22]'
                  }`}
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <input
                      type="checkbox"
                      checked={rule.enabled}
                      onClick={(e) => e.stopPropagation()}
                      onChange={(e) => onUpdateRule(rule.id, {enabled: e.target.checked})}
                      aria-label="Ativar regra"
                      className="h-4 w-4 accent-[#C9A86A]"
                    />

                    <div className="min-w-0">
                      <div className="truncate font-mono text-xs text-[#E6E3DC]">
                        <span className="text-[#DFBE7F]">{rule.filterType}</span>=
                        {rule.targets || '(vazio)'}
                      </div>
                      <div className="mt-0.5 truncate text-[11px] text-[#8E95A2]">
                        <span>SkyPatcher/{rule.category}/{rule.targetFile}</span>
                        <span aria-hidden="true"> · </span>
                        <span>
                          {rule.operations
                            .filter((o) => o.key)
                            .map((o) => `${o.key}=${o.value}`)
                            .join(', ') || 'Sem operações'}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-3">
                    {diag?.severity === 'error' && (
                      <span className="inline-flex items-center gap-1 text-xs text-[#DC2626]">
                        <XCircle className="h-3.5 w-3.5" />
                        Erro
                      </span>
                    )}
                    {diag?.severity === 'warning' && (
                      <span className="inline-flex items-center gap-1 text-xs text-[#D97706]">
                        <AlertTriangle className="h-3.5 w-3.5" />
                        Aviso
                      </span>
                    )}
                    {diag?.severity === 'valid' && (
                      <span className="inline-flex items-center gap-1 text-xs text-[#22C55E]">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Válido
                      </span>
                    )}

                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onDuplicateRule(rule.id);
                      }}
                      title="Duplicar regra"
                      className="rounded p-1.5 text-[#8E95A2] hover:bg-[#252A34] hover:text-[#E6E3DC]"
                    >
                      <Copy className="h-3.5 w-3.5" />
                    </button>

                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onDeleteRule(rule.id);
                      }}
                      title="Remover regra"
                      className="rounded p-1.5 text-[#8E95A2] hover:bg-[#2B181A] hover:text-[#F87171]"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Active Rule Editor */}
      {activeRule && categoryMeta && (
        <section className="rounded-lg border border-[#252A34] bg-[#14171C] p-5">
          <h2 className="border-b border-[#252A34] pb-3 font-display text-base font-semibold text-[#F3EFE6]">
            Editor da Regra OnlyPatch Selecionada
          </h2>

          {activeDiag && (
            <div
              className={`mt-4 flex items-start gap-2.5 rounded border px-3.5 py-2.5 text-xs ${
                activeDiag.severity === 'error'
                  ? 'border-[#DC2626]/40 bg-[#DC2626]/10 text-[#FCA5A5]'
                  : activeDiag.severity === 'warning'
                    ? 'border-[#D97706]/40 bg-[#D97706]/10 text-[#FCD34D]'
                    : 'border-[#22C55E]/30 bg-[#22C55E]/10 text-[#86EFAC]'
              }`}
            >
              {activeDiag.severity === 'error' && <XCircle className="mt-0.5 h-4 w-4 shrink-0" />}
              {activeDiag.severity === 'warning' && (
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
              )}
              {activeDiag.severity === 'valid' && (
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
              )}
              <div className="space-y-0.5">
                {activeDiag.messages.map((m, i) => (
                  <div key={i}>{m}</div>
                ))}
              </div>
            </div>
          )}

          <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-[#9CA3AF]">
                Subpasta de Categoria (SkyPatcher/...)
              </label>
              <select
                value={activeRule.category}
                onChange={(e) => {
                  const nextCat = e.target.value as OnlyPatchCategory;
                  onUpdateRule(activeRule.id, {
                    category: nextCat,
                    filterType: ONLYPATCH_CATEGORY_META[nextCat].defaultFilter,
                  });
                }}
                className="mt-1.5 w-full rounded border border-[#2A303B] bg-[#0D0F12] px-3 py-2 text-xs text-[#E6E3DC] focus:border-[#C9A86A] focus:outline-none"
              >
                {Object.entries(ONLYPATCH_CATEGORY_META).map(([key, meta]) => (
                  <option key={key} value={key}>
                    {meta.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#9CA3AF]">
                Nome do Arquivo (.ini)
              </label>
              <input
                type="text"
                value={activeRule.targetFile}
                onChange={(e) => onUpdateRule(activeRule.id, {targetFile: e.target.value})}
                placeholder="PatchForge_Armas.ini"
                className="mt-1.5 w-full rounded border border-[#2A303B] bg-[#0D0F12] px-3 py-2 font-mono text-xs text-[#E6E3DC] focus:border-[#C9A86A] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#9CA3AF]">
                Tipo de Filtro Primário
              </label>
              <select
                value={activeRule.filterType}
                onChange={(e) =>
                  onUpdateRule(activeRule.id, {filterType: e.target.value as OnlyPatchFilterType})
                }
                className="mt-1.5 w-full rounded border border-[#2A303B] bg-[#0D0F12] px-3 py-2 font-mono text-xs text-[#DFBE7F] focus:border-[#C9A86A] focus:outline-none"
              >
                {FILTER_TYPES.map((f) => (
                  <option key={f} value={f}>
                    {f}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#9CA3AF]">
                Comentário Descritivo (opcional)
              </label>
              <input
                type="text"
                value={activeRule.comment}
                onChange={(e) => onUpdateRule(activeRule.id, {comment: e.target.value})}
                placeholder="Ex.: Ajustar velocidade de espadas"
                className="mt-1.5 w-full rounded border border-[#2A303B] bg-[#0D0F12] px-3 py-2 text-xs text-[#E6E3DC] focus:border-[#C9A86A] focus:outline-none"
              />
            </div>

            <div className="md:col-span-2">
              <label className="block text-xs font-medium text-[#9CA3AF]">
                Alvos (formato Plugin.esp|FormID separados por vírgula)
              </label>
              <textarea
                rows={2}
                value={activeRule.targets}
                onChange={(e) => onUpdateRule(activeRule.id, {targets: e.target.value})}
                placeholder="Skyrim.esm|12EB7,Skyrim.esm|13989"
                className="mt-1.5 w-full rounded border border-[#2A303B] bg-[#0D0F12] p-3 font-mono text-xs text-[#E6E3DC] focus:border-[#C9A86A] focus:outline-none"
              />
            </div>

            <div className="md:col-span-2">
              <label className="block text-xs font-medium text-[#9CA3AF]">
                Sub-filtros / Exclusões Adicionais (opcional)
              </label>
              <input
                type="text"
                value={activeRule.extraFilters}
                onChange={(e) => onUpdateRule(activeRule.id, {extraFilters: e.target.value})}
                placeholder="Ex.: filterByWeaponsExcluded=Skyrim.esm|139B1"
                className="mt-1.5 w-full rounded border border-[#2A303B] bg-[#0D0F12] px-3 py-2 font-mono text-xs text-[#E6E3DC] focus:border-[#C9A86A] focus:outline-none"
              />
            </div>
          </div>

          {/* Operations */}
          <div className="mt-5 border-t border-[#20252E] pt-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-medium text-[#9CA3AF]">
                Operações Encadeadas (:propriedade=valor)
              </span>
              <button
                type="button"
                onClick={() => handleAddOperation('', '')}
                className="inline-flex items-center gap-1 rounded border border-[#2E3440] bg-[#1A1E25] px-2.5 py-1 text-xs text-[#DFBE7F] hover:border-[#C9A86A]/50"
              >
                <Plus className="h-3 w-3" />
                Adicionar Operação
              </button>
            </div>

            <div className="mt-2 flex flex-wrap gap-1.5">
              {categoryMeta.commonOps.map((op) => (
                <button
                  key={op.key}
                  type="button"
                  onClick={() => handleAddOperation(op.key, op.placeholder)}
                  className="rounded border border-[#2A303B] bg-[#181C22] px-2 py-0.5 text-[11px] text-[#9CA3AF] hover:border-[#C9A86A]/50 hover:text-[#DFBE7F]"
                >
                  + {op.label}
                </button>
              ))}
            </div>

            <div className="mt-3 space-y-2">
              {activeRule.operations.map((op, idx) => (
                <div key={idx} className="flex items-center gap-2">
                  <input
                    type="text"
                    value={op.key}
                    onChange={(e) => handleOperationChange(idx, 'key', e.target.value)}
                    placeholder="propriedade (ex.: attackDamage)"
                    className="w-1/2 rounded border border-[#2A303B] bg-[#0D0F12] px-3 py-1.5 font-mono text-xs text-[#DFBE7F] focus:border-[#C9A86A] focus:outline-none"
                  />
                  <span className="font-mono text-xs text-[#6B7280]">=</span>
                  <input
                    type="text"
                    value={op.value}
                    onChange={(e) => handleOperationChange(idx, 'value', e.target.value)}
                    placeholder="valor"
                    className="w-1/2 rounded border border-[#2A303B] bg-[#0D0F12] px-3 py-1.5 font-mono text-xs text-[#E6E3DC] focus:border-[#C9A86A] focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => handleRemoveOperation(idx)}
                    aria-label="Remover operação"
                    className="rounded p-1.5 text-[#8E95A2] hover:bg-[#2B181A] hover:text-[#F87171]"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div className="mt-4 rounded border border-[#262B35] bg-[#0D0F12] p-3">
            <div className="text-[11px] text-[#8E95A2]">
              Linha gerada em Data/SKSE/Plugins/SkyPatcher/{activeRule.category}/{activeRule.targetFile}
            </div>
            <pre className="mt-1 overflow-x-auto font-mono text-xs text-[#DFBE7F]">
              {serializeOnlyPatchRule(activeRule)}
            </pre>
          </div>
        </section>
      )}
    </div>
  );
}
