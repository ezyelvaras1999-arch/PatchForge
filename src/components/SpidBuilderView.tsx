import {AlertTriangle, CheckCircle2, Copy, FileInput, Plus, Trash2, XCircle} from 'lucide-react';
import {useMemo, useState} from 'react';
import type {GeneratedIniFile} from '../core/modExporter';
import {serializeSpidRule, validateSpidRule} from '../core/patchEngine';
import {simulateSpidRule} from '../core/ruleSimulator';
import {getTranslator} from '../i18n/translations';
import type {
  EnvironmentScanResult,
  ExistingPatchFile,
  I18nLocale,
  ModManagerTarget,
  PluginInfo,
  SpidFormType,
  SpidRule,
  TesRecord,
} from '../types/skyrim';
import {ApplyDiskPanel} from './ApplyDiskPanel';
import {RuleSimulationPreview} from './RuleSimulationPreview';

interface SpidBuilderViewProps {
  locale: I18nLocale;
  isDesktop: boolean;
  scannedEnv: EnvironmentScanResult | null;
  packName: string;
  packVersion: string;
  packAuthor: string;
  modManager: ModManagerTarget;
  directoryHandle: FileSystemDirectoryHandle | null;
  generatedFiles: GeneratedIniFile[];
  rules: SpidRule[];
  loadedPlugins: PluginInfo[];
  existingPatches: ExistingPatchFile[];
  records: TesRecord[];
  selectedRuleId: string | null;
  onSelectRule: (id: string) => void;
  onAddRule: () => void;
  onDuplicateRule: (id: string) => void;
  onUpdateRule: (id: string, patch: Partial<SpidRule>) => void;
  onDeleteRule: (id: string) => void;
  onImportExistingIni: (patch: ExistingPatchFile) => void;
  onUpdatePackMeta: (patch: {packName?: string}) => void;
  onRequestDirectoryHandle: () => Promise<FileSystemDirectoryHandle | null>;
  onDesktopWritten: () => void;
  onOpenFolderPath: (targetPath: string) => void;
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
  locale,
  isDesktop,
  scannedEnv,
  packName,
  packVersion,
  packAuthor,
  modManager,
  directoryHandle,
  generatedFiles,
  rules,
  loadedPlugins,
  existingPatches,
  records,
  selectedRuleId,
  onSelectRule,
  onAddRule,
  onDuplicateRule,
  onUpdateRule,
  onDeleteRule,
  onImportExistingIni,
  onUpdatePackMeta,
  onRequestDirectoryHandle,
  onDesktopWritten,
  onOpenFolderPath,
}: SpidBuilderViewProps) {
  const t = getTranslator(locale);
  const [showAdvancedHelp, setShowAdvancedHelp] = useState(false);

  const importableInis = useMemo(
    () => existingPatches.filter((p) => p.framework === 'SPID'),
    [existingPatches],
  );

  const activeRule = useMemo(
    () => rules.find((r) => r.id === selectedRuleId) || rules[0] || null,
    [rules, selectedRuleId],
  );

  const diagnosticsById = useMemo(() => {
    const map = new Map<string, ReturnType<typeof validateSpidRule>>();
    for (const r of rules) {
      map.set(r.id, validateSpidRule(r, rules, loadedPlugins, existingPatches, locale));
    }
    return map;
  }, [rules, loadedPlugins, existingPatches, locale]);

  const activeDiag = activeRule ? diagnosticsById.get(activeRule.id) : null;

  const simulation = useMemo(
    () => (activeRule ? simulateSpidRule(activeRule, records) : null),
    [activeRule, records],
  );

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
      <div className="flex flex-col justify-between gap-3 xl:flex-row xl:items-center">
        <div>
          <h1 className="font-display text-xl font-bold tracking-wide text-[#F3EFE6]">
            {t.spid.title}
          </h1>
          <p className="mt-1 text-sm text-[#9CA3AF]">{t.spid.subtitle}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {importableInis.length > 0 && (
            <div className="inline-flex items-center gap-2 rounded border border-[#2A303B] bg-[#14171C] px-2.5 py-1.5">
              <FileInput className="h-3.5 w-3.5 text-[#C9A86A]" />
              <select
                defaultValue=""
                aria-label={t.spid.importIniLabel}
                onChange={(e) => {
                  const found = importableInis.find((x) => x.id === e.target.value);
                  if (found) onImportExistingIni(found);
                  e.target.value = '';
                }}
                className="max-w-[240px] bg-transparent text-xs text-[#E6E3DC] focus:outline-none"
              >
                <option value="" className="bg-[#14171C]">
                  {t.spid.importIniPlaceholder} ({importableInis.length})
                </option>
                {importableInis.map((p) => (
                  <option key={p.id} value={p.id} className="bg-[#14171C]">
                    [{p.modName}] {p.relativePath.replace(/^.*[\\/]/, '')}
                  </option>
                ))}
              </select>
            </div>
          )}

          <button
            type="button"
            onClick={onAddRule}
            className="inline-flex items-center gap-2 rounded border border-[#C9A86A] bg-[#C9A86A] px-4 py-2 text-xs font-semibold text-[#111317] transition-colors hover:bg-[#DFBE7F] whitespace-nowrap shrink-0"
          >
            <Plus className="h-4 w-4" />
            {t.spid.newRule}
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
        {/* Rules list */}
        <div className="rounded-lg border border-[#252A34] bg-[#14171C] xl:col-span-4">
          <div className="border-b border-[#252A34] px-4 py-2.5 text-xs font-medium text-[#9CA3AF]">
            {t.spid.rulesConfigured} ({rules.length})
          </div>

          {rules.length === 0 ? (
            <div className="p-6 text-center">
              <p className="text-xs leading-relaxed text-[#9CA3AF]">{t.spid.emptyState}</p>
              <button
                type="button"
                onClick={onAddRule}
                className="mt-3 inline-flex items-center gap-1.5 rounded border border-[#C9A86A]/50 bg-[#1B1812] px-4 py-2 text-xs font-medium text-[#DFBE7F] hover:bg-[#282218]"
              >
                <Plus className="h-3.5 w-3.5" />
                {t.spid.createFirst}
              </button>
            </div>
          ) : (
            <div className="max-h-[640px] divide-y divide-[#1D222B] overflow-y-auto">
              {rules.map((rule) => {
                const diag = diagnosticsById.get(rule.id);
                const isSelected = activeRule?.id === rule.id;
                return (
                  <div
                    key={rule.id}
                    onClick={() => onSelectRule(rule.id)}
                    className={`flex cursor-pointer items-center justify-between gap-2 px-3.5 py-2.5 transition-colors ${
                      isSelected ? 'bg-[#1D2028] border-l-2 border-l-[#C9A86A]' : 'hover:bg-[#181C22]'
                    }`}
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      <input
                        type="checkbox"
                        checked={rule.enabled}
                        onClick={(e) => e.stopPropagation()}
                        onChange={(e) => onUpdateRule(rule.id, {enabled: e.target.checked})}
                        aria-label={t.common.enableRule}
                        className="h-4 w-4 shrink-0 accent-[#C9A86A]"
                      />

                      <div className="min-w-0">
                        <div className="truncate font-mono text-xs text-[#E6E3DC]">
                          <span className="text-[#DFBE7F]">{rule.formType}</span> ={' '}
                          {rule.formOrEditorId || 'NONE'}
                        </div>
                        <div className="mt-0.5 truncate text-[11px] text-[#8E95A2]">
                          <span>{rule.targetFile}</span>
                          <span aria-hidden="true"> · </span>
                          <span>{rule.chance || '100'}%</span>
                        </div>
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-1.5">
                      {diag?.severity === 'error' && (
                        <XCircle className="h-3.5 w-3.5 text-[#DC2626]" />
                      )}
                      {diag?.severity === 'warning' && (
                        <AlertTriangle className="h-3.5 w-3.5 text-[#D97706]" />
                      )}
                      {diag?.severity === 'valid' && (
                        <CheckCircle2 className="h-3.5 w-3.5 text-[#22C55E]" />
                      )}

                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onDuplicateRule(rule.id);
                        }}
                        title={t.common.duplicate}
                        className="rounded p-1 text-[#8E95A2] hover:bg-[#252A34] hover:text-[#E6E3DC]"
                      >
                        <Copy className="h-3.5 w-3.5" />
                      </button>

                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onDeleteRule(rule.id);
                        }}
                        title={t.common.remove}
                        className="rounded p-1 text-[#8E95A2] hover:bg-[#2B181A] hover:text-[#F87171]"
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
        <div className="xl:col-span-8">
          {activeRule ? (
            <section className="rounded-lg border border-[#252A34] bg-[#14171C] p-5">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#252A34] pb-3">
                <h2 className="font-display text-base font-semibold text-[#F3EFE6]">
                  {t.spid.editorTitle}
                </h2>
                <button
                  type="button"
                  onClick={() => setShowAdvancedHelp((v) => !v)}
                  className="text-xs text-[#C9A86A] hover:underline"
                >
                  {showAdvancedHelp ? t.spid.hideHelp : t.spid.toggleHelp}
                </button>
              </div>

              {showAdvancedHelp && (
                <div className="mt-3 rounded border border-[#2A303B] bg-[#0F1216] p-3 font-mono text-xs text-[#9CA3AF]">
                  {t.spid.helpText}
                </div>
              )}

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
                    {t.spid.targetFileLabel}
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
                    {t.spid.commentLabel}
                  </label>
                  <input
                    type="text"
                    value={activeRule.comment}
                    onChange={(e) => onUpdateRule(activeRule.id, {comment: e.target.value})}
                    placeholder={t.spid.commentPlaceholder}
                    className="mt-1.5 w-full rounded border border-[#2A303B] bg-[#0D0F12] px-3 py-2 text-xs text-[#E6E3DC] focus:border-[#C9A86A] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#9CA3AF]">
                    {t.spid.formTypeLabel}
                  </label>
                  <select
                    value={activeRule.formType}
                    onChange={(e) =>
                      onUpdateRule(activeRule.id, {formType: e.target.value as SpidFormType})
                    }
                    className="mt-1.5 w-full rounded border border-[#2A303B] bg-[#0D0F12] px-3 py-2 text-xs text-[#E6E3DC] focus:border-[#C9A86A] focus:outline-none"
                  >
                    {SPID_FORM_TYPES.map((ft) => (
                      <option key={ft} value={ft}>
                        {ft}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#9CA3AF]">
                    {t.spid.formIdLabel}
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
                    {t.spid.stringFiltersLabel}
                  </label>
                  <input
                    type="text"
                    value={activeRule.stringFilters}
                    onChange={(e) => onUpdateRule(activeRule.id, {stringFilters: e.target.value})}
                    placeholder="NONE / Bandit*,Marauder*"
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
                    {t.spid.formFiltersLabel}
                  </label>
                  <input
                    type="text"
                    value={activeRule.formFilters}
                    onChange={(e) => onUpdateRule(activeRule.id, {formFilters: e.target.value})}
                    placeholder="NONE / ActorTypeNPC,-VampireFaction"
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
                    {t.spid.levelFiltersLabel}
                  </label>
                  <input
                    type="text"
                    value={activeRule.levelFilters}
                    onChange={(e) => onUpdateRule(activeRule.id, {levelFilters: e.target.value})}
                    placeholder="NONE / 10/999,Destruction(30/100)"
                    className="mt-1.5 w-full rounded border border-[#2A303B] bg-[#0D0F12] px-3 py-2 font-mono text-xs text-[#E6E3DC] focus:border-[#C9A86A] focus:outline-none"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-[#9CA3AF]">
                      {t.spid.countLabel}
                    </label>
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
                      {t.spid.chanceLabel}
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

              <div className="mt-4 border-t border-[#20252E] pt-4">
                <div className="text-xs font-medium text-[#9CA3AF]">{t.spid.traitsTitle}</div>
                <div className="mt-2 grid grid-cols-2 gap-3 sm:grid-cols-4">
                  <select
                    value={activeRule.traits.gender}
                    onChange={(e) =>
                      onUpdateRule(activeRule.id, {
                        traits: {...activeRule.traits, gender: e.target.value as '' | 'M' | 'F'},
                      })
                    }
                    aria-label={t.spid.genderAny}
                    className="rounded border border-[#2A303B] bg-[#0D0F12] px-2.5 py-1.5 text-xs text-[#E6E3DC] focus:border-[#C9A86A] focus:outline-none"
                  >
                    <option value="">{t.spid.genderAny}</option>
                    <option value="M">{t.spid.genderM}</option>
                    <option value="F">{t.spid.genderF}</option>
                  </select>

                  <select
                    value={activeRule.traits.unique}
                    onChange={(e) =>
                      onUpdateRule(activeRule.id, {
                        traits: {
                          ...activeRule.traits,
                          unique: e.target.value as '' | 'U' | '-U',
                        },
                      })
                    }
                    aria-label={t.spid.uniqueAny}
                    className="rounded border border-[#2A303B] bg-[#0D0F12] px-2.5 py-1.5 text-xs text-[#E6E3DC] focus:border-[#C9A86A] focus:outline-none"
                  >
                    <option value="">{t.spid.uniqueAny}</option>
                    <option value="U">{t.spid.uniqueU}</option>
                    <option value="-U">{t.spid.uniqueNotU}</option>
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
                    aria-label={t.spid.summonAny}
                    className="rounded border border-[#2A303B] bg-[#0D0F12] px-2.5 py-1.5 text-xs text-[#E6E3DC] focus:border-[#C9A86A] focus:outline-none"
                  >
                    <option value="">{t.spid.summonAny}</option>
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
                    aria-label={t.spid.ageAny}
                    className="rounded border border-[#2A303B] bg-[#0D0F12] px-2.5 py-1.5 text-xs text-[#E6E3DC] focus:border-[#C9A86A] focus:outline-none"
                  >
                    <option value="">{t.spid.ageAny}</option>
                    <option value="-Child">{t.spid.ageNotChild}</option>
                    <option value="Child">{t.spid.ageChild}</option>
                  </select>
                </div>
              </div>

              <div className="mt-4 rounded border border-[#262B35] bg-[#0D0F12] p-3">
                <div className="text-[11px] text-[#8E95A2]">{t.spid.generatedLine}</div>
                <pre className="mt-1 overflow-x-auto font-mono text-xs text-[#DFBE7F]">
                  {serializeSpidRule(activeRule)}
                </pre>
              </div>

              {simulation && <RuleSimulationPreview locale={locale} result={simulation} />}
            </section>
          ) : (
            <div className="flex min-h-[240px] items-center justify-center rounded-lg border border-dashed border-[#252A34] bg-[#12151A] p-8 text-center text-xs text-[#8E95A2]">
              {t.spid.emptyState}
            </div>
          )}
        </div>
      </div>

      {/* Direct Save to Disk */}
      <ApplyDiskPanel
        locale={locale}
        isDesktop={isDesktop}
        scannedEnv={scannedEnv}
        packName={packName}
        packVersion={packVersion}
        packAuthor={packAuthor}
        modManager={modManager}
        files={generatedFiles}
        directoryHandle={directoryHandle}
        onUpdatePackMeta={onUpdatePackMeta}
        onRequestDirectoryHandle={onRequestDirectoryHandle}
        onDesktopWritten={onDesktopWritten}
        onOpenFolderPath={onOpenFolderPath}
      />
    </div>
  );
}
