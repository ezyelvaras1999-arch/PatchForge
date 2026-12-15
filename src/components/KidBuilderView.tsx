import {AlertTriangle, CheckCircle2, Copy, FileInput, Plus, Trash2, XCircle} from 'lucide-react';
import {useMemo} from 'react';
import type {GeneratedIniFile} from '../core/modExporter';
import {serializeKidRule, validateKidRule} from '../core/patchEngine';
import {simulateKidRule} from '../core/ruleSimulator';
import {getTranslator} from '../i18n/translations';
import type {
  EnvironmentScanResult,
  ExistingPatchFile,
  I18nLocale,
  KidRule,
  KidTargetType,
  ModManagerTarget,
  PluginInfo,
  TesRecord,
} from '../types/skyrim';
import {ApplyDiskPanel} from './ApplyDiskPanel';
import {RuleSimulationPreview} from './RuleSimulationPreview';

interface KidBuilderViewProps {
  locale: I18nLocale;
  isDesktop: boolean;
  scannedEnv: EnvironmentScanResult | null;
  packName: string;
  packVersion: string;
  packAuthor: string;
  modManager: ModManagerTarget;
  directoryHandle: FileSystemDirectoryHandle | null;
  generatedFiles: GeneratedIniFile[];
  rules: KidRule[];
  loadedPlugins: PluginInfo[];
  existingPatches: ExistingPatchFile[];
  records: TesRecord[];
  selectedRuleId: string | null;
  onSelectRule: (id: string) => void;
  onAddRule: () => void;
  onDuplicateRule: (id: string) => void;
  onUpdateRule: (id: string, patch: Partial<KidRule>) => void;
  onDeleteRule: (id: string) => void;
  onImportExistingIni: (patch: ExistingPatchFile) => void;
  onUpdatePackMeta: (patch: {packName?: string}) => void;
  onRequestDirectoryHandle: () => Promise<FileSystemDirectoryHandle | null>;
  onDesktopWritten: () => void;
  onOpenFolderPath: (targetPath: string) => void;
}

const KID_TARGET_TYPES: KidTargetType[] = [
  'Armor',
  'Weapon',
  'Ammo',
  'Magic Effect',
  'Potion',
  'Scroll',
  'Ingredient',
  'Book',
  'Misc Item',
  'Key',
  'Soul Gem',
  'Spell',
  'Location',
  'Activator',
  'Flora',
  'Furniture',
  'Race',
  'Talking Activator',
  'Enchantment',
];

const QUICK_KID_TRAITS = ['Enchanted', '-Enchanted', 'Playable', '-Playable', 'Bound', 'Staves'];

export function KidBuilderView({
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
}: KidBuilderViewProps) {
  const t = getTranslator(locale);

  const importableInis = useMemo(
    () => existingPatches.filter((p) => p.framework === 'KID'),
    [existingPatches],
  );

  const activeRule = useMemo(
    () => rules.find((r) => r.id === selectedRuleId) || rules[0] || null,
    [rules, selectedRuleId],
  );

  const diagnosticsById = useMemo(() => {
    const map = new Map<string, ReturnType<typeof validateKidRule>>();
    for (const r of rules) {
      map.set(r.id, validateKidRule(r, rules, loadedPlugins, existingPatches, locale));
    }
    return map;
  }, [rules, loadedPlugins, existingPatches, locale]);

  const activeDiag = activeRule ? diagnosticsById.get(activeRule.id) : null;

  const simulation = useMemo(
    () => (activeRule ? simulateKidRule(activeRule, records) : null),
    [activeRule, records],
  );

  const appendTrait = (trait: string) => {
    if (!activeRule) return;
    const current = activeRule.traits
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    if (!current.includes(trait)) {
      onUpdateRule(activeRule.id, {traits: [...current, trait].join(',')});
    }
  };

  return (
    <div className="flex flex-1 flex-col gap-5 p-6">
      <div className="flex flex-col justify-between gap-3 xl:flex-row xl:items-center">
        <div>
          <h1 className="font-display text-xl font-bold tracking-wide text-[#F3EFE6]">
            {t.kid.title}
          </h1>
          <p className="mt-1 text-sm text-[#9CA3AF]">{t.kid.subtitle}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {importableInis.length > 0 && (
            <div className="inline-flex items-center gap-2 rounded border border-[#2A303B] bg-[#14171C] px-2.5 py-1.5">
              <FileInput className="h-3.5 w-3.5 text-[#C9A86A]" />
              <select
                defaultValue=""
                aria-label={t.kid.importIniLabel}
                onChange={(e) => {
                  const found = importableInis.find((x) => x.id === e.target.value);
                  if (found) onImportExistingIni(found);
                  e.target.value = '';
                }}
                className="max-w-[240px] bg-transparent text-xs text-[#E6E3DC] focus:outline-none"
              >
                <option value="" className="bg-[#14171C]">
                  {t.kid.importIniPlaceholder} ({importableInis.length})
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
            {t.kid.newRule}
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
        {/* Rule List */}
        <div className="rounded-lg border border-[#252A34] bg-[#14171C] xl:col-span-4">
          <div className="border-b border-[#252A34] px-4 py-2.5 text-xs font-medium text-[#9CA3AF]">
            {t.kid.rulesConfigured} ({rules.length})
          </div>

          {rules.length === 0 ? (
            <div className="p-6 text-center">
              <p className="text-xs leading-relaxed text-[#9CA3AF]">{t.kid.emptyState}</p>
              <button
                type="button"
                onClick={onAddRule}
                className="mt-3 inline-flex items-center gap-1.5 rounded border border-[#C9A86A]/50 bg-[#1B1812] px-4 py-2 text-xs font-medium text-[#DFBE7F] hover:bg-[#282218]"
              >
                <Plus className="h-3.5 w-3.5" />
                {t.kid.createFirst}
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
                          <span className="text-[#DFBE7F]">{rule.keyword || 'NONE'}</span> |{' '}
                          {rule.targetType}
                        </div>
                        <div className="mt-0.5 truncate text-[11px] text-[#8E95A2]">
                          <span>{rule.targetFile}</span>
                          <span aria-hidden="true"> · </span>
                          <span>{rule.targets || t.kid.allOfType}</span>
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
              <h2 className="border-b border-[#252A34] pb-3 font-display text-base font-semibold text-[#F3EFE6]">
                {t.kid.editorTitle}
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
                    {t.kid.targetFileLabel}
                  </label>
                  <input
                    type="text"
                    value={activeRule.targetFile}
                    onChange={(e) => onUpdateRule(activeRule.id, {targetFile: e.target.value})}
                    placeholder="PatchForge_KID.ini"
                    className="mt-1.5 w-full rounded border border-[#2A303B] bg-[#0D0F12] px-3 py-2 font-mono text-xs text-[#E6E3DC] focus:border-[#C9A86A] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#9CA3AF]">
                    {t.kid.commentLabel}
                  </label>
                  <input
                    type="text"
                    value={activeRule.comment}
                    onChange={(e) => onUpdateRule(activeRule.id, {comment: e.target.value})}
                    placeholder={t.kid.commentPlaceholder}
                    className="mt-1.5 w-full rounded border border-[#2A303B] bg-[#0D0F12] px-3 py-2 text-xs text-[#E6E3DC] focus:border-[#C9A86A] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#9CA3AF]">
                    {t.kid.keywordLabel}
                  </label>
                  <input
                    type="text"
                    value={activeRule.keyword}
                    onChange={(e) => onUpdateRule(activeRule.id, {keyword: e.target.value})}
                    placeholder="0x1E711~Skyrim.esm / Custom_Keyword"
                    className="mt-1.5 w-full rounded border border-[#2A303B] bg-[#0D0F12] px-3 py-2 font-mono text-xs text-[#DFBE7F] focus:border-[#C9A86A] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#9CA3AF]">
                    {t.kid.targetTypeLabel}
                  </label>
                  <select
                    value={activeRule.targetType}
                    onChange={(e) =>
                      onUpdateRule(activeRule.id, {targetType: e.target.value as KidTargetType})
                    }
                    className="mt-1.5 w-full rounded border border-[#2A303B] bg-[#0D0F12] px-3 py-2 text-xs text-[#E6E3DC] focus:border-[#C9A86A] focus:outline-none"
                  >
                    {KID_TARGET_TYPES.map((kt) => (
                      <option key={kt} value={kt}>
                        {kt}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="md:col-span-2">
                  <div className="flex items-center justify-between gap-2">
                    <label className="block text-xs font-medium text-[#9CA3AF]">
                      {t.kid.targetsLabel}
                    </label>
                    {loadedPlugins.length > 0 && (
                      <select
                        defaultValue=""
                        onChange={(e) => {
                          if (!e.target.value) return;
                          const current = activeRule.targets.trim();
                          const next = current ? `${current}, ${e.target.value}` : e.target.value;
                          onUpdateRule(activeRule.id, {targets: next});
                          e.target.value = '';
                        }}
                        className="rounded border border-[#2A303B] bg-[#181C22] px-2 py-1 text-[11px] text-[#DFBE7F] focus:outline-none"
                      >
                        <option value="">{t.kid.insertWholePlugin}</option>
                        {loadedPlugins.map((p) => (
                          <option key={p.filename} value={p.filename}>
                            {p.filename}
                          </option>
                        ))}
                      </select>
                    )}
                  </div>
                  <textarea
                    rows={3}
                    value={activeRule.targets}
                    onChange={(e) => onUpdateRule(activeRule.id, {targets: e.target.value})}
                    placeholder="0x12EB7~Skyrim.esm, 0x13989~Skyrim.esm"
                    className="mt-1.5 w-full rounded border border-[#2A303B] bg-[#0D0F12] p-3 font-mono text-xs text-[#E6E3DC] focus:border-[#C9A86A] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#9CA3AF]">
                    {t.kid.traitsLabel}
                  </label>
                  <input
                    type="text"
                    value={activeRule.traits}
                    onChange={(e) => onUpdateRule(activeRule.id, {traits: e.target.value})}
                    placeholder="Enchanted,Playable"
                    className="mt-1.5 w-full rounded border border-[#2A303B] bg-[#0D0F12] px-3 py-2 font-mono text-xs text-[#E6E3DC] focus:border-[#C9A86A] focus:outline-none"
                  />
                  <div className="mt-1.5 flex flex-wrap gap-1.5">
                    {QUICK_KID_TRAITS.map((tr) => (
                      <button
                        key={tr}
                        type="button"
                        onClick={() => appendTrait(tr)}
                        className="rounded border border-[#2A303B] bg-[#181C22] px-2 py-0.5 font-mono text-[11px] text-[#9CA3AF] hover:border-[#C9A86A]/50 hover:text-[#DFBE7F]"
                      >
                        + {tr}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#9CA3AF]">
                    {t.kid.chanceLabel}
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

              <div className="mt-4 rounded border border-[#262B35] bg-[#0D0F12] p-3">
                <div className="text-[11px] text-[#8E95A2]">{t.kid.generatedLine}</div>
                <pre className="mt-1 overflow-x-auto font-mono text-xs text-[#DFBE7F]">
                  {serializeKidRule(activeRule)}
                </pre>
              </div>

              {simulation && <RuleSimulationPreview locale={locale} result={simulation} />}
            </section>
          ) : (
            <div className="flex min-h-[240px] items-center justify-center rounded-lg border border-dashed border-[#252A34] bg-[#12151A] p-8 text-center text-xs text-[#8E95A2]">
              {t.kid.emptyState}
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
