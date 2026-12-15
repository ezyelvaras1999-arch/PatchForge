import {
  CheckSquare,
  ClipboardPaste,
  CornerDownRight,
  Database,
  Plus,
  Search,
  Square,
} from 'lucide-react';
import {useMemo, useState} from 'react';
import {getTranslator} from '../i18n/translations';
import type {I18nLocale, RecordCategory, TesRecord} from '../types/skyrim';

interface RecordCatalogSidebarProps {
  locale: I18nLocale;
  records: TesRecord[];
  hasActiveRule: boolean;
  selectedIds: string[];
  onToggleSelect: (id: string) => void;
  onClearSelection: () => void;
  onSelectVisible: (ids: string[]) => void;
  onInsertIntoCurrentRule: (record: TesRecord) => void;
  onSendSingleToBuilder: (record: TesRecord) => void;
  onBatchSendToBuilder: (records: TesRecord[], target: 'spid' | 'kid' | 'onlypatch') => void;
  onOpenPasteModal: () => void;
  onGoToScanner: () => void;
}

const RECORD_CATEGORIES: RecordCategory[] = [
  'WEAP', 'ARMO', 'AMMO', 'PROJ', 'SPEL', 'ENCH', 'MGEF', 'NPC_',
  'RACE', 'OTFT', 'ALCH', 'INGR', 'BOOK', 'SCRL', 'MISC', 'SLGM',
  'COBJ', 'LVLI', 'LVLN', 'LVSP', 'CONT', 'FLST', 'FACT', 'MOVT',
  'CELL', 'LCTN', 'ECZN', 'KYWD', 'PERK', 'SHOU',
];

export function RecordCatalogSidebar({
  locale,
  records,
  hasActiveRule,
  selectedIds,
  onToggleSelect,
  onClearSelection,
  onSelectVisible,
  onInsertIntoCurrentRule,
  onSendSingleToBuilder,
  onBatchSendToBuilder,
  onOpenPasteModal,
  onGoToScanner,
}: RecordCatalogSidebarProps) {
  const t = getTranslator(locale);
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState<'ALL' | RecordCategory>('ALL');
  const [pluginFilter, setPluginFilter] = useState<string>('ALL');

  const plugins = useMemo(() => {
    const set = new Set<string>();
    for (const r of records) set.add(r.sourcePlugin);
    return Array.from(set).sort();
  }, [records]);

  const availableCategories = useMemo(() => {
    const present = new Set<RecordCategory>();
    for (const r of records) present.add(r.recordType);
    return RECORD_CATEGORIES.filter((c) => present.has(c) || c === typeFilter);
  }, [records, typeFilter]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return records
      .filter((r) => {
        if (typeFilter !== 'ALL' && r.recordType !== typeFilter) return false;
        if (pluginFilter !== 'ALL' && r.sourcePlugin !== pluginFilter) return false;
        if (!q) return true;
        return (
          r.fullName.toLowerCase().includes(q) ||
          r.editorId.toLowerCase().includes(q) ||
          r.localFormIdHex.toLowerCase().includes(q) ||
          r.sourcePlugin.toLowerCase().includes(q) ||
          r.loadedFromPlugin.toLowerCase().includes(q)
        );
      })
      .slice(0, 180);
  }, [records, search, typeFilter, pluginFilter]);

  const selectedRecords = useMemo(
    () => records.filter((r) => selectedIds.includes(r.id)),
    [records, selectedIds],
  );

  const selectedSet = useMemo(() => new Set(selectedIds), [selectedIds]);

  return (
    <aside className="flex h-full w-full flex-col border-b border-[#252A34] bg-[#12151A] lg:w-[310px] lg:shrink-0 lg:border-r lg:border-b-0">
      <div className="border-b border-[#252A34] p-4">
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-display text-sm font-semibold tracking-wide text-[#E6E3DC]">
            {t.sidebar.title}
          </h2>
          <button
            type="button"
            onClick={onOpenPasteModal}
            className="inline-flex items-center gap-1.5 rounded border border-[#C9A86A]/30 bg-[#1A1E25] px-2.5 py-1 text-xs font-medium text-[#DFBE7F] transition-colors hover:border-[#C9A86A]/60 hover:bg-[#222730] whitespace-nowrap shrink-0"
          >
            <ClipboardPaste className="h-3.5 w-3.5" />
            {t.sidebar.pasteIds}
          </button>
        </div>

        <p className="mt-1 text-xs text-[#9CA3AF] tabular-nums">
          {records.length.toLocaleString()} {t.sidebar.recordsAvailable}
        </p>

        {records.length > 0 && (
          <>
            <div className="relative mt-3">
              <Search className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-[#6B7280]" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={t.sidebar.searchPlaceholder}
                className="w-full rounded border border-[#2A303B] bg-[#0D0F12] py-1.5 pr-3 pl-8 text-xs text-[#E6E3DC] placeholder-[#6B7280] focus:border-[#C9A86A] focus:outline-none"
              />
            </div>

            <div className="mt-2 grid grid-cols-2 gap-2">
              <select
                value={typeFilter}
                onChange={(e) => setTypeFilter(e.target.value as 'ALL' | RecordCategory)}
                aria-label={t.sidebar.allTypes}
                className="w-full rounded border border-[#2A303B] bg-[#0D0F12] px-2 py-1.5 text-xs text-[#E6E3DC] focus:border-[#C9A86A] focus:outline-none"
              >
                <option value="ALL">{t.sidebar.allTypes}</option>
                {availableCategories.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>

              <select
                value={pluginFilter}
                onChange={(e) => setPluginFilter(e.target.value)}
                aria-label={t.sidebar.allPlugins}
                className="w-full rounded border border-[#2A303B] bg-[#0D0F12] px-2 py-1.5 text-xs text-[#E6E3DC] focus:border-[#C9A86A] focus:outline-none"
              >
                <option value="ALL">{t.sidebar.allPlugins}</option>
                {plugins.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </div>
          </>
        )}
      </div>

      {records.length === 0 ? (
        <div className="flex flex-1 flex-col items-center justify-center gap-3 p-6 text-center">
          <Database className="h-8 w-8 text-[#4B5563]" />
          <p className="text-xs leading-relaxed text-[#9CA3AF]">{t.sidebar.noRecordsHint}</p>
          <button
            type="button"
            onClick={onGoToScanner}
            className="rounded border border-[#C9A86A]/50 bg-[#1B1812] px-3.5 py-2 text-xs font-medium text-[#DFBE7F] hover:bg-[#282218]"
          >
            {t.sidebar.goToScanner}
          </button>
        </div>
      ) : (
        <>
          {selectedRecords.length > 0 && (
            <div className="border-b border-[#C9A86A]/30 bg-[#1B1812] px-4 py-2.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium text-[#DFBE7F] tabular-nums">
                  {selectedRecords.length} {t.sidebar.selectedCount}
                </span>
                <button
                  type="button"
                  onClick={onClearSelection}
                  className="text-[#9CA3AF] underline-offset-2 hover:text-[#E6E3DC] hover:underline whitespace-nowrap shrink-0"
                >
                  {t.sidebar.clear}
                </button>
              </div>
              <div className="mt-2 flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={() => onBatchSendToBuilder(selectedRecords, 'onlypatch')}
                  className="rounded border border-[#C9A86A]/40 bg-[#262117] px-2.5 py-1 text-xs font-medium text-[#DFBE7F] hover:bg-[#322B1D] whitespace-nowrap shrink-0"
                >
                  {t.sidebar.batchOnlyPatch}
                </button>
                <button
                  type="button"
                  onClick={() => onBatchSendToBuilder(selectedRecords, 'spid')}
                  className="rounded border border-[#C9A86A]/40 bg-[#262117] px-2.5 py-1 text-xs font-medium text-[#DFBE7F] hover:bg-[#322B1D] whitespace-nowrap shrink-0"
                >
                  {t.sidebar.batchSpid}
                </button>
                <button
                  type="button"
                  onClick={() => onBatchSendToBuilder(selectedRecords, 'kid')}
                  className="rounded border border-[#C9A86A]/40 bg-[#262117] px-2.5 py-1 text-xs font-medium text-[#DFBE7F] hover:bg-[#322B1D] whitespace-nowrap shrink-0"
                >
                  {t.sidebar.batchKid}
                </button>
              </div>
            </div>
          )}

          <div className="flex items-center justify-between border-b border-[#1E232C] px-4 py-1.5 text-[11px] text-[#8E95A2]">
            <span className="tabular-nums">
              {t.sidebar.showingCount} {filtered.length}
            </span>
            {filtered.length > 0 && (
              <button
                type="button"
                onClick={() => onSelectVisible(filtered.map((r) => r.id))}
                className="hover:text-[#DFBE7F] whitespace-nowrap shrink-0"
              >
                {t.sidebar.selectVisible}
              </button>
            )}
          </div>

          <div className="flex-1 divide-y divide-[#1C2028] overflow-y-auto">
            {filtered.length === 0 ? (
              <div className="p-6 text-center text-xs text-[#8E95A2]">{t.sidebar.noResults}</div>
            ) : (
              filtered.map((record) => {
                const isChecked = selectedSet.has(record.id);
                return (
                  <div
                    key={record.id}
                    className={`group flex items-center justify-between gap-2 px-3 py-2.5 transition-colors hover:bg-[#191D24] ${
                      isChecked ? 'bg-[#1B1914]' : ''
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => onToggleSelect(record.id)}
                      aria-label={record.fullName}
                      className="shrink-0 text-[#6B7280] hover:text-[#C9A86A]"
                    >
                      {isChecked ? (
                        <CheckSquare className="h-4 w-4 text-[#C9A86A]" />
                      ) : (
                        <Square className="h-4 w-4" />
                      )}
                    </button>

                    <div className="min-w-0 flex-1">
                      <div className="truncate text-xs font-medium text-[#E6E3DC]">
                        {record.fullName}
                      </div>
                      <div className="mt-0.5 flex items-center gap-1.5 truncate font-mono text-[11px] text-[#8E95A2]">
                        <span className="text-[#C9A86A]">0x{record.localFormIdHex}</span>
                        <span aria-hidden="true">·</span>
                        <span>{record.recordType}</span>
                        <span aria-hidden="true">·</span>
                        <span className="truncate">{record.sourcePlugin}</span>
                      </div>
                      {record.isOverride && record.loadedFromPlugin !== record.sourcePlugin && (
                        <div className="truncate text-[10px] text-[#8C7346]">
                          {t.sidebar.overrideLabel} {record.loadedFromPlugin}
                        </div>
                      )}
                    </div>

                    <div className="flex shrink-0 items-center gap-1">
                      {hasActiveRule && (
                        <button
                          type="button"
                          onClick={() => onInsertIntoCurrentRule(record)}
                          title={t.sidebar.insertIntoCurrent}
                          className="inline-flex h-7 w-7 items-center justify-center rounded border border-[#2C3340] bg-[#161A20] text-[#86EFAC] transition-colors hover:border-[#22C55E]/60 hover:bg-[#192820]"
                        >
                          <CornerDownRight className="h-3.5 w-3.5" />
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => onSendSingleToBuilder(record)}
                        title={t.sidebar.createNewRule}
                        className="inline-flex h-7 w-7 items-center justify-center rounded border border-[#2C3340] bg-[#161A20] text-[#C9A86A] transition-colors hover:border-[#C9A86A]/60 hover:bg-[#232833]"
                      >
                        <Plus className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </>
      )}
    </aside>
  );
}
