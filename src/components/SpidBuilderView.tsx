import {AlertTriangle, CheckCircle2, Copy, Plus, Trash2, XCircle} from 'lucide-react';
import {useMemo, useState} from 'react';
import {serializeSpidRule, validateSpidRule} from '../core/patchEngine';
import type {ExistingPatchFile, PluginInfo, SpidFormType, SpidRule} from '../types/skyrim';

interface SpidBuilderViewProps {
  rules: SpidRule[];
  loadedPlugins: PluginInfo[];
  existingPatches: ExistingPatchFile[];
  selectedRuleId: string | null;
  onSelectRule: (id: string) => void;
  onAddRule: () => void;
  onDuplicateRule: (id: string) => void;
  onUpdateRule: (id: string, patch: Partial<SpidRule>) => void;
  onDeleteRule: (id: string) => void;
}

const SPID_FORM_TYPES: SpidFormType[] = [
  'Spell',
  'Perk',
  'Item',
  'Shout',
  'Outfit',
  'Package',
  'Keyword',
  'Faction',
  'Skin',
  'LevSpell',
  'FormList',
  'DeathItem',
  'ExclusiveGroup',
];

const QUICK_FORM_FILTERS = [
  'ActorTypeNPC',
  'BanditFaction',
  '-VampireFaction',
  'GuardFaction',
  'JobBlacksmith',
  'NordRace',
];

const QUICK_STRING_FILTERS = ['Bandit*', 'Guard*', 'Vampire*', 'Warlock*', 'Draugr*'];

export function SpidBuilderView({
  rules,
  loadedPlugins,
  existingPatches,
  selectedRuleId,
  onSelectRule,
  onAddRule,
  onDuplicateRule,
  onUpdateRule,
  onDeleteRule,
}: SpidBuilderViewProps) {
  const [showAdvancedHelp, setShowAdvancedHelp] = useState(false);

  const activeRule = useMemo(
    () => rules.find((r) => r.id === selectedRuleId) || rules[0] || null,
    [rules, selectedRuleId],
  );

  const diagnosticsById = useMemo(() => {
    const map = new Map<string, ReturnType<typeof validateSpidRule>>();
    for (const r of rules) {
      map.set(r.id, validateSpidRule(r, rules, loadedPlugins, existingPatches));
    }
    return map;
  }, [rules, loadedPlugins, existingPatches]);

  const activeDiag = activeRule ? diagnosticsById.get(activeRule.id) : null;

  const appendToken = (field: 'stringFilters' | 'formFilters', token: string) => {
    if (!activeRule) return;
    const current = activeRule[field].trim();
    if (!current || current.toUpperCase() === 'NONE') {
      onUpdateRule(activeRule.id, {[field]: token});
      return;
    }
    const existing = current.split(',').map((s) => s.trim());
    if (!existing.includes(token)) {
      onUpdateRule(activeRule.id, {[field]: [...existing, token].join(',')});
    }
  };

  return (
    <div className="flex flex-1 flex-col gap-5 p-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="font-display text-xl font-bold tracking-wide text-[#F3EFE6]">
            Construtor SPID (_DISTR.ini)
          </h1>
          <p className="mt-1 text-sm text-[#9CA3AF]">
            Distribua feitiços, perks, itens, roupas e facções para NPCs no início da sessão sem editar registros no ESP.
          </p>
        </div>

        <button
          type="button"
          onClick={onAddRule}
          className="inline-flex items-center gap-2 rounded border border-[#C9A86A] bg-[#C9A86A] px-4 py-2 text-xs font-semibold text-[#111317] transition-colors hover:bg-[#DFBE7F] whitespace-nowrap shrink-0"
        >
          <Plus className="h-4 w-4" />
          Nova Regra SPID
        </button>
      </div>

      {/* Rules list */}
      <div className="rounded-lg border border-[#252A34] bg-[#14171C]">
        <div className="border-b border-[#252A34] px-4 py-2.5 text-xs font-medium text-[#9CA3AF]">
          Regras configuradas ({rules.length}) — clique para editar ou selecione itens no catálogo lateral
        </div>

        {rules.length === 0 ? (
          <div className="p-8 text-center">
            <p className="text-sm text-[#9CA3AF]">Nenhuma regra SPID criada ainda.</p>
            <button
              type="button"
              onClick={onAddRule}
              className="mt-3 inline-flex items-center gap-1.5 rounded border border-[#C9A86A]/50 bg-[#1B1812] px-4 py-2 text-xs font-medium text-[#DFBE7F] hover:bg-[#282218]"
            >
              <Plus className="h-3.5 w-3.5" />
              Criar Primeira Regra SPID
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
                        <span className="text-[#DFBE7F]">{rule.formType}</span> ={' '}
                        {rule.formOrEditorId || 'NONE'}
                      </div>
                      <div className="mt-0.5 truncate text-[11px] text-[#8E95A2]">
                        <span>{rule.targetFile}</span>
                        <span aria-hidden="true"> · </span>
                        <span>Filtros: {rule.stringFilters || 'NONE'} / {rule.formFilters || 'NONE'}</span>
                        <span aria-hidden="true"> · </span>
                        <span>Chance {rule.chance || '100'}%</span>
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
      {activeRule && (
        <section className="rounded-lg border border-[#252A34] bg-[#14171C] p-5">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#252A34] pb-3">
            <h2 className="font-display text-base font-semibold text-[#F3EFE6]">
              Editor da Regra Selecionada
            </h2>
            <button
              type="button"
              onClick={() => setShowAdvancedHelp((v) => !v)}
              className="text-xs text-[#C9A86A] hover:underline"
            >
              {showAdvancedHelp ? 'Ocultar guia de sintaxe' : 'Guia rápido de sintaxe SPID'}
            </button>
          </div>

          {showAdvancedHelp && (
            <div className="mt-3 rounded border border-[#2A303B] bg-[#0F1216] p-3 text-xs text-[#9CA3AF]">
              Formato padrão do SPID:{' '}
              <code className="text-[#DFBE7F]">
                FormType = FormID~Plugin.esp | StringFilters | FormFilters | LevelFilters | Traits | Count | Chance
              </code>
              . Use <code className="text-[#E6E3DC]">-</code> antes de filtros para excluir (ex.:{' '}
              <code className="text-[#E6E3DC]">-VampireFaction</code>) e <code className="text-[#E6E3DC]">*</code> como coringa em nomes.
            </div>
          )}

          {/* Diagnostic status */}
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
                Arquivo de Destino (_DISTR.ini)
              </label>
              <input
                type="text"
                value={activeRule.targetFile}
                onChange={(e) => onUpdateRule(activeRule.id, {targetFile: e.target.value})}
                placeholder="PatchForge_DISTR.ini"
                className="mt-1.5 w-full rounded border border-[#2A303B] bg-[#0D0F12] px-3 py-2 font-mono text-xs text-[#E6E3DC] focus:border-[#C9A86A] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#9CA3AF]">
                Comentário Descritivo (opcional)
              </label>
              <input
                type="text"
                value={activeRule.comment}
                onChange={(e) => onUpdateRule(activeRule.id, {comment: e.target.value})}
                placeholder="Ex.: Entregar armadura para bandidos chefes"
                className="mt-1.5 w-full rounded border border-[#2A303B] bg-[#0D0F12] px-3 py-2 text-xs text-[#E6E3DC] focus:border-[#C9A86A] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#9CA3AF]">
                Tipo de Registro (FormType)
              </label>
              <select
                value={activeRule.formType}
                onChange={(e) =>
                  onUpdateRule(activeRule.id, {formType: e.target.value as SpidFormType})
                }
                className="mt-1.5 w-full rounded border border-[#2A303B] bg-[#0D0F12] px-3 py-2 text-xs text-[#E6E3DC] focus:border-[#C9A86A] focus:outline-none"
              >
                {SPID_FORM_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#9CA3AF]">
                FormID~Plugin ou EditorID de Origem
              </label>
              <input
                type="text"
                value={activeRule.formOrEditorId}
                onChange={(e) => onUpdateRule(activeRule.id, {formOrEditorId: e.target.value})}
                placeholder="0x12EB7~Skyrim.esm"
                className="mt-1.5 w-full rounded border border-[#2A303B] bg-[#0D0F12] px-3 py-2 font-mono text-xs text-[#DFBE7F] focus:border-[#C9A86A] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#9CA3AF]">
                StringFilters (Nomes ou EditorIDs de NPCs)
              </label>
              <input
                type="text"
                value={activeRule.stringFilters}
                onChange={(e) => onUpdateRule(activeRule.id, {stringFilters: e.target.value})}
                placeholder="NONE ou Bandit*,Marauder*"
                className="mt-1.5 w-full rounded border border-[#2A303B] bg-[#0D0F12] px-3 py-2 font-mono text-xs text-[#E6E3DC] focus:border-[#C9A86A] focus:outline-none"
              />
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                {QUICK_STRING_FILTERS.map((tok) => (
                  <button
                    key={tok}
                    type="button"
                    onClick={() => appendToken('stringFilters', tok)}
                    className="rounded border border-[#2A303B] bg-[#181C22] px-2 py-0.5 font-mono text-[11px] text-[#9CA3AF] hover:border-[#C9A86A]/50 hover:text-[#DFBE7F]"
                  >
                    + {tok}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#9CA3AF]">
                FormFilters (Facções, Raças, Keywords)
              </label>
              <input
                type="text"
                value={activeRule.formFilters}
                onChange={(e) => onUpdateRule(activeRule.id, {formFilters: e.target.value})}
                placeholder="NONE ou ActorTypeNPC,-VampireFaction"
                className="mt-1.5 w-full rounded border border-[#2A303B] bg-[#0D0F12] px-3 py-2 font-mono text-xs text-[#E6E3DC] focus:border-[#C9A86A] focus:outline-none"
              />
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                {QUICK_FORM_FILTERS.map((tok) => (
                  <button
                    key={tok}
                    type="button"
                    onClick={() => appendToken('formFilters', tok)}
                    className="rounded border border-[#2A303B] bg-[#181C22] px-2 py-0.5 font-mono text-[11px] text-[#9CA3AF] hover:border-[#C9A86A]/50 hover:text-[#DFBE7F]"
                  >
                    + {tok}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#9CA3AF]">
                LevelFilters (Nível / Skill)
              </label>
              <input
                type="text"
                value={activeRule.levelFilters}
                onChange={(e) => onUpdateRule(activeRule.id, {levelFilters: e.target.value})}
                placeholder="NONE ou 10/999,Destruction(30/100)"
                className="mt-1.5 w-full rounded border border-[#2A303B] bg-[#0D0F12] px-3 py-2 font-mono text-xs text-[#E6E3DC] focus:border-[#C9A86A] focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-[#9CA3AF]">Quantidade (Count)</label>
                <input
                  type="text"
                  value={activeRule.count}
                  onChange={(e) => onUpdateRule(activeRule.id, {count: e.target.value})}
                  placeholder="1"
                  className="mt-1.5 w-full rounded border border-[#2A303B] bg-[#0D0F12] px-3 py-2 font-mono text-xs text-[#E6E3DC] focus:border-[#C9A86A] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#9CA3AF]">
                  Chance (%)
                </label>
                <input
                  type="number"
                  min={1}
                  max={100}
                  value={activeRule.chance}
                  onChange={(e) => onUpdateRule(activeRule.id, {chance: e.target.value})}
                  placeholder="100"
                  className="mt-1.5 w-full rounded border border-[#2A303B] bg-[#0D0F12] px-3 py-2 font-mono text-xs text-[#E6E3DC] focus:border-[#C9A86A] focus:outline-none"
                />
              </div>
            </div>
          </div>

          {/* Traits */}
          <div className="mt-4 border-t border-[#20252E] pt-4">
            <div className="text-xs font-medium text-[#9CA3AF]">Traits de NPC</div>
            <div className="mt-2 grid grid-cols-2 gap-3 sm:grid-cols-4">
              <select
                value={activeRule.traits.gender}
                onChange={(e) =>
                  onUpdateRule(activeRule.id, {
                    traits: {...activeRule.traits, gender: e.target.value as '' | 'M' | 'F'},
                  })
                }
                aria-label="Gênero"
                className="rounded border border-[#2A303B] bg-[#0D0F12] px-2.5 py-1.5 text-xs text-[#E6E3DC] focus:border-[#C9A86A] focus:outline-none"
              >
                <option value="">Gênero: Qualquer</option>
                <option value="M">M (Masculino)</option>
                <option value="F">F (Feminino)</option>
              </select>

              <select
                value={activeRule.traits.unique}
                onChange={(e) =>
                  onUpdateRule(activeRule.id, {
                    traits: {...activeRule.traits, unique: e.target.value as '' | 'U' | '-U'},
                  })
                }
                aria-label="Único"
                className="rounded border border-[#2A303B] bg-[#0D0F12] px-2.5 py-1.5 text-xs text-[#E6E3DC] focus:border-[#C9A86A] focus:outline-none"
              >
                <option value="">Único: Qualquer</option>
                <option value="U">U (Apenas Únicos)</option>
                <option value="-U">-U (Sem Únicos)</option>
              </select>

              <select
                value={activeRule.traits.summonable}
                onChange={(e) =>
                  onUpdateRule(activeRule.id, {
                    traits: {
                      ...activeRule.traits,
                      summonable: e.target.value as '' | 'Summonable' | '-Summonable',
                    },
                  })
                }
                aria-label="Invocável"
                className="rounded border border-[#2A303B] bg-[#0D0F12] px-2.5 py-1.5 text-xs text-[#E6E3DC] focus:border-[#C9A86A] focus:outline-none"
              >
                <option value="">Invocável: Qualquer</option>
                <option value="Summonable">Summonable</option>
                <option value="-Summonable">-Summonable</option>
              </select>

              <select
                value={activeRule.traits.child}
                onChange={(e) =>
                  onUpdateRule(activeRule.id, {
                    traits: {
                      ...activeRule.traits,
                      child: e.target.value as '' | 'Child' | '-Child',
                    },
                  })
                }
                aria-label="Criança"
                className="rounded border border-[#2A303B] bg-[#0D0F12] px-2.5 py-1.5 text-xs text-[#E6E3DC] focus:border-[#C9A86A] focus:outline-none"
              >
                <option value="">Idade: Qualquer</option>
                <option value="-Child">-Child (Excluir Crianças)</option>
                <option value="Child">Child (Apenas Crianças)</option>
              </select>
            </div>
          </div>

          {/* Single-line preview */}
          <div className="mt-4 rounded border border-[#262B35] bg-[#0D0F12] p-3">
            <div className="text-[11px] text-[#8E95A2]">Linha gerada no _DISTR.ini</div>
            <pre className="mt-1 overflow-x-auto font-mono text-xs text-[#DFBE7F]">
              {serializeSpidRule(activeRule)}
            </pre>
          </div>
        </section>
      )}
    </div>
  );
}
