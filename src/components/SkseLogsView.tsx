import {AlertTriangle, CheckCircle2, FileWarning, FolderSearch, RefreshCw, Save, XCircle} from 'lucide-react';
import {useEffect, useState} from 'react';
import {getTranslator} from '../i18n/translations';
import type {I18nLocale, OnlyPatchIniInfo, SkseLogsResult} from '../types/skyrim';

interface SkseLogsViewProps {
  locale: I18nLocale;
  isDesktop: boolean;
  skseLogs: SkseLogsResult | null;
  onlyPatchIni: OnlyPatchIniInfo | null;
  onRefreshLogs: (customDir?: string) => void;
  onPickLogsFolder: () => void;
  onSaveOnlyPatchIni: (filePath: string, rawContent: string) => Promise<void>;
}

function updateIniKeyInRaw(raw: string, section: string, key: string, nextValue: string): string {
  const lines = raw.split(/\r?\n/);
  let currentSection = '';
  let updated = false;

  const out = lines.map((line) => {
    const trimmed = line.trim();
    if (trimmed.startsWith('[') && trimmed.endsWith(']')) {
      currentSection = trimmed.slice(1, -1).trim();
      return line;
    }
    if (currentSection.toLowerCase() === section.toLowerCase() && trimmed && !trimmed.startsWith(';')) {
      const eq = line.indexOf('=');
      if (eq > 0 && line.slice(0, eq).trim().toLowerCase() === key.toLowerCase()) {
        updated = true;
        return `${line.slice(0, eq).trim()}=${nextValue}`;
      }
    }
    return line;
  });

  if (!updated) {
    out.push(`[${section}]`, `${key}=${nextValue}`);
  }
  return out.join('\r\n');
}

export function SkseLogsView({
  locale,
  isDesktop,
  skseLogs,
  onlyPatchIni,
  onRefreshLogs,
  onPickLogsFolder,
  onSaveOnlyPatchIni,
}: SkseLogsViewProps) {
  const t = getTranslator(locale);
  const [selectedKey, setSelectedKey] = useState<'onlyPatch' | 'spid' | 'kid' | 'papyrusExtender'>('onlyPatch');
  const [iniDraft, setIniDraft] = useState<string>(onlyPatchIni?.rawContent || '');
  const [savingIni, setSavingIni] = useState(false);

  useEffect(() => {
    setIniDraft(onlyPatchIni?.rawContent || '');
  }, [onlyPatchIni]);

  const diagnostics = skseLogs?.diagnostics || [];
  const logs = skseLogs?.logs || [];
  const activeDiag = diagnostics.find((d) => d.key === selectedKey) || diagnostics[0] || null;
  const activeLog = logs.find((l) => l.key === selectedKey) || logs[0] || null;

  // Parse draft sections cleanly for boolean toggles
  const parsedSections: {section: string; entries: {key: string; value: string}[]}[] = [];
  if (iniDraft) {
    let cur: {section: string; entries: {key: string; value: string}[]} | null = null;
    for (const line of iniDraft.split(/\r?\n/)) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith(';') || trimmed.startsWith('#')) continue;
      if (trimmed.startsWith('[') && trimmed.endsWith(']')) {
        cur = {section: trimmed.slice(1, -1).trim(), entries: []};
        parsedSections.push(cur);
        continue;
      }
      const eq = trimmed.indexOf('=');
      if (eq > 0 && cur) {
        cur.entries.push({
          key: trimmed.slice(0, eq).trim(),
          value: trimmed.slice(eq + 1).trim(),
        });
      }
    }
  }

  return (
    <div className="flex flex-1 flex-col gap-5 p-6">
      <section className="rounded-lg border border-[#282E38] bg-[#14171C] p-5">
        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
          <div>
            <h1 className="font-display text-xl font-bold tracking-wide text-[#F3EFE6]">
              {t.logs.title}
            </h1>
            <p className="mt-1 text-sm text-[#9CA3AF]">{t.logs.subtitle}</p>
            {skseLogs?.directory && (
              <div className="mt-2 font-mono text-xs text-[#DFBE7F]">
                {t.logs.logsFolderLabel}: {skseLogs.directory}
              </div>
            )}
          </div>

          {isDesktop && (
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={onPickLogsFolder}
                className="inline-flex items-center gap-2 rounded border border-[#323946] bg-[#1A1E25] px-4 py-2 text-xs font-medium text-[#E6E3DC] hover:border-[#C9A86A]/50 whitespace-nowrap"
              >
                <FolderSearch className="h-4 w-4 text-[#C9A86A]" />
                {t.logs.pickLogsFolder}
              </button>
              <button
                type="button"
                onClick={() => onRefreshLogs(skseLogs?.directory)}
                className="inline-flex items-center gap-2 rounded border border-[#C9A86A] bg-[#C9A86A] px-4 py-2 text-xs font-semibold text-[#111317] hover:bg-[#DFBE7F] whitespace-nowrap"
              >
                <RefreshCw className="h-4 w-4" />
                {t.logs.refreshLogs}
              </button>
            </div>
          )}
        </div>

        {/* Summary Cards */}
        {diagnostics.length > 0 ? (
          <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
            {diagnostics.map((d) => {
              const isSelected = (activeDiag?.key || selectedKey) === d.key;
              return (
                <button
                  key={d.key}
                  type="button"
                  onClick={() => setSelectedKey(d.key)}
                  className={`rounded border p-3.5 text-left transition-colors ${
                    isSelected
                      ? 'border-[#C9A86A] bg-[#1D2028]'
                      : 'border-[#252A34] bg-[#0F1216] hover:border-[#3A4150]'
                  }`}
                >
                  <div className="truncate font-mono text-xs font-semibold text-[#E6E3DC]">
                    {d.filename}
                  </div>
                  <div className="mt-2 flex items-center gap-3 text-xs tabular-nums">
                    <span className={d.errors > 0 ? 'text-[#F87171]' : 'text-[#22C55E]'}>
                      {d.errors} {t.logs.errorsFound}
                    </span>
                    <span className={d.warnings > 0 ? 'text-[#FBBF24]' : 'text-[#8E95A2]'}>
                      {d.warnings} {t.logs.warningsFound}
                    </span>
                    {d.changesApplied > 0 && (
                      <span className="text-[#DFBE7F]">
                        {d.changesApplied} {t.logs.changesApplied}
                      </span>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        ) : (
          <div className="mt-4 rounded border border-[#252A34] bg-[#0F1216] px-4 py-6 text-center text-xs text-[#8E95A2]">
            {t.logs.noLogsFound}
          </div>
        )}
      </section>

      {/* Active Log Diagnostics & Raw Viewer */}
      {activeLog && activeDiag && (
        <section className="grid grid-cols-1 gap-5 xl:grid-cols-2">
          <div className="rounded-lg border border-[#252A34] bg-[#14171C] p-5">
            <h2 className="border-b border-[#252A34] pb-3 font-display text-sm font-semibold text-[#F3EFE6]">
              {t.logs.highlightsTitle} — {activeDiag.filename}
            </h2>
            {activeDiag.highlights.length === 0 ? (
              <div className="mt-4 flex items-center gap-2 text-xs text-[#22C55E]">
                <CheckCircle2 className="h-4 w-4" />
                <span>0 {t.logs.errorsFound} / 0 {t.logs.warningsFound}</span>
              </div>
            ) : (
              <div className="mt-3 max-h-80 space-y-2 overflow-y-auto">
                {activeDiag.highlights.map((h, i) => (
                  <div
                    key={i}
                    className={`flex items-start gap-2 rounded border px-3 py-2 text-xs ${
                      h.severity === 'error'
                        ? 'border-[#DC2626]/40 bg-[#DC2626]/10 text-[#FCA5A5]'
                        : h.severity === 'warning'
                          ? 'border-[#D97706]/40 bg-[#D97706]/10 text-[#FCD34D]'
                          : 'border-[#252A34] bg-[#0F1216] text-[#D1D5DB]'
                    }`}
                  >
                    {h.severity === 'error' && <XCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />}
                    {h.severity === 'warning' && (
                      <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                    )}
                    {h.severity === 'info' && <FileWarning className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#C9A86A]" />}
                    <div className="min-w-0 font-mono text-[11px] leading-relaxed break-all">
                      <span className="mr-2 text-[#8E95A2]">L{h.line}:</span>
                      {h.text}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="rounded-lg border border-[#252A34] bg-[#14171C] p-5">
            <div className="flex items-center justify-between border-b border-[#252A34] pb-3">
              <h2 className="font-display text-sm font-semibold text-[#F3EFE6]">
                {t.logs.rawLogTitle}
              </h2>
              <span className="font-mono text-[11px] text-[#8E95A2] tabular-nums">
                {activeLog.lineCount} lines
              </span>
            </div>
            <pre className="mt-3 max-h-80 overflow-auto rounded border border-[#252A34] bg-[#0D0F12] p-3 font-mono text-[11px] leading-relaxed text-[#D1D5DB]">
              {activeLog.rawContent.slice(-16000)}
            </pre>
          </div>
        </section>
      )}

      {/* OnlyPatch.ini Live Switches Editor */}
      <section className="rounded-lg border border-[#252A34] bg-[#14171C] p-5">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#252A34] pb-3">
          <div>
            <h2 className="font-display text-base font-semibold text-[#F3EFE6]">
              {t.logs.onlyPatchIniTitle}
            </h2>
            {onlyPatchIni && (
              <div className="mt-0.5 font-mono text-[11px] text-[#9CA3AF]">
                {onlyPatchIni.modName} · {onlyPatchIni.filePath}
              </div>
            )}
          </div>

          {onlyPatchIni && isDesktop && (
            <button
              type="button"
              disabled={savingIni}
              onClick={async () => {
                setSavingIni(true);
                try {
                  await onSaveOnlyPatchIni(onlyPatchIni.filePath, iniDraft);
                } finally {
                  setSavingIni(false);
                }
              }}
              className="inline-flex items-center gap-2 rounded border border-[#C9A86A] bg-[#C9A86A] px-4 py-2 text-xs font-semibold text-[#111317] hover:bg-[#DFBE7F] disabled:opacity-40"
            >
              <Save className="h-3.5 w-3.5" />
              {t.logs.saveOnlyPatchIni}
            </button>
          )}
        </div>

        {!onlyPatchIni ? (
          <div className="mt-4 text-xs text-[#8E95A2]">{t.logs.onlyPatchIniMissing}</div>
        ) : (
          <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {parsedSections.map((sec) => (
              <div
                key={sec.section}
                className="rounded border border-[#252A34] bg-[#0F1216] p-3.5"
              >
                <div className="font-mono text-xs font-semibold text-[#DFBE7F]">
                  [{sec.section}]
                </div>
                <div className="mt-2.5 space-y-2">
                  {sec.entries.map((entry) => {
                    const isBool = entry.value === '0' || entry.value === '1';
                    return (
                      <div
                        key={entry.key}
                        className="flex items-center justify-between gap-2 text-xs"
                      >
                        <span className="truncate font-mono text-[11px] text-[#D1D5DB]">
                          {entry.key}
                        </span>
                        {isBool ? (
                          <button
                            type="button"
                            onClick={() =>
                              setIniDraft((prev) =>
                                updateIniKeyInRaw(
                                  prev,
                                  sec.section,
                                  entry.key,
                                  entry.value === '1' ? '0' : '1',
                                ),
                              )
                            }
                            className={`rounded border px-2.5 py-0.5 font-mono text-[11px] font-semibold ${
                              entry.value === '1'
                                ? 'border-[#22C55E]/50 bg-[#22C55E]/15 text-[#86EFAC]'
                                : 'border-[#323946] bg-[#181C22] text-[#9CA3AF]'
                            }`}
                          >
                            {entry.value === '1' ? 'ON (1)' : 'OFF (0)'}
                          </button>
                        ) : (
                          <input
                            type="text"
                            value={entry.value}
                            onChange={(e) =>
                              setIniDraft((prev) =>
                                updateIniKeyInRaw(prev, sec.section, entry.key, e.target.value),
                              )
                            }
                            className="w-20 rounded border border-[#2A303B] bg-[#14171C] px-2 py-0.5 font-mono text-[11px] text-[#E6E3DC] focus:border-[#C9A86A] focus:outline-none"
                          />
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
