import {AlertTriangle, Crosshair} from 'lucide-react';
import type {RuleSimulationResult} from '../core/ruleSimulator';
import {getTranslator} from '../i18n/translations';
import type {I18nLocale} from '../types/skyrim';

interface RuleSimulationPreviewProps {
  locale: I18nLocale;
  result: RuleSimulationResult;
}

export function RuleSimulationPreview({locale, result}: RuleSimulationPreviewProps) {
  const t = getTranslator(locale);
  const sample = result.matchedRecords.slice(0, 8);
  const remaining = result.matchedRecords.length - sample.length;

  return (
    <div className="mt-4 rounded border border-[#252A34] bg-[#0F1216] p-3.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-xs font-medium text-[#DFBE7F]">
          <Crosshair className="h-3.5 w-3.5" />
          <span>{t.simulator.title}</span>
        </div>
        {result.totalCategoryRecords > 0 && (
          <span className="font-mono text-xs text-[#E6E3DC] tabular-nums">
            {result.matchedRecords.length.toLocaleString()} {t.simulator.matchedOf}{' '}
            {result.totalCategoryRecords.toLocaleString()}
          </span>
        )}
      </div>

      {result.totalCategoryRecords === 0 ? (
        <div className="mt-2 text-xs text-[#8E95A2]">{t.simulator.noRecordsLoaded}</div>
      ) : (
        <>
          {result.noOpWithoutFilter && (
            <div className="mt-2 flex items-start gap-2 rounded border border-[#DC2626]/40 bg-[#DC2626]/10 px-2.5 py-2 text-xs text-[#FCA5A5]">
              <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              <span>{t.simulator.noOpWarning}</span>
            </div>
          )}

          {result.unfilteredGlobalMatch && (
            <div className="mt-2 flex items-start gap-2 rounded border border-[#D97706]/40 bg-[#D97706]/10 px-2.5 py-2 text-xs text-[#FCD34D]">
              <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              <span>{t.simulator.unfilteredWarning}</span>
            </div>
          )}

          {sample.length > 0 && (
            <div className="mt-2.5 divide-y divide-[#1C212A] rounded border border-[#222731] bg-[#12151B]">
              {sample.map((rec) => (
                <div
                  key={rec.id}
                  className="flex flex-wrap items-center justify-between gap-2 px-3 py-1.5 text-xs"
                >
                  <div className="min-w-0 truncate">
                    <span className="font-medium text-[#E6E3DC]">{rec.fullName}</span>
                    {rec.editorId && rec.editorId !== rec.fullName && (
                      <span className="ml-2 font-mono text-[11px] text-[#8E95A2]">
                        ({rec.editorId})
                      </span>
                    )}
                  </div>
                  <span className="shrink-0 font-mono text-[11px] text-[#C9A86A]">
                    {rec.sourcePlugin}|{rec.localFormIdHex}
                  </span>
                </div>
              ))}
              {remaining > 0 && (
                <div className="px-3 py-1.5 text-[11px] text-[#8E95A2] tabular-nums">
                  +{remaining.toLocaleString()} {t.simulator.moreMatches}
                </div>
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
}
