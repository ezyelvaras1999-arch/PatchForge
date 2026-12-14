import {Check, Copy, Download, FileText} from 'lucide-react';
import {useEffect, useState} from 'react';
import {triggerBlobDownload, type GeneratedIniFile} from '../core/modExporter';
import {getTranslator} from '../i18n/translations';
import type {I18nLocale} from '../types/skyrim';

interface IniPreviewPanelProps {
  locale: I18nLocale;
  files: GeneratedIniFile[];
  errorCount: number;
  warningCount: number;
}

export function IniPreviewPanel({locale, files, errorCount, warningCount}: IniPreviewPanelProps) {
  const t = getTranslator(locale);
  const [selectedPath, setSelectedPath] = useState<string>('');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (files.length > 0 && !files.some((f) => f.path === selectedPath)) {
      setSelectedPath(files[0].path);
    }
  }, [files, selectedPath]);

  const activeFile = files.find((f) => f.path === selectedPath) || files[0] || null;

  const handleCopy = async () => {
    if (!activeFile) return;
    try {
      await navigator.clipboard.writeText(activeFile.content);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      // Fallback ignored
    }
  };

  return (
    <aside className="flex w-full flex-col border-t border-[#252A34] bg-[#12151A] xl:w-[360px] xl:shrink-0 xl:border-t-0 xl:border-l">
      <div className="border-b border-[#252A34] p-4">
        <h2 className="font-display text-sm font-semibold tracking-wide text-[#E6E3DC]">
          {t.preview.title}
        </h2>
        <div className="mt-1 flex items-center gap-2 text-xs text-[#9CA3AF] tabular-nums">
          <span>{files.length} {t.preview.filesLabel}</span>
          <span aria-hidden="true">·</span>
          <span className={errorCount > 0 ? 'text-[#F87171]' : 'text-[#22C55E]'}>
            {errorCount} {t.preview.errorsLabel}
          </span>
          <span aria-hidden="true">·</span>
          <span className={warningCount > 0 ? 'text-[#FBBF24]' : 'text-[#9CA3AF]'}>
            {warningCount} {t.preview.warningsLabel}
          </span>
        </div>
        <div className="mt-1 text-[11px] text-[#6B7280]">{t.preview.noBomNote}</div>
      </div>

      {files.length === 0 ? (
        <div className="p-6 text-center text-xs text-[#8E95A2]">{t.preview.emptyState}</div>
      ) : (
        <>
          <div className="max-h-52 divide-y divide-[#1D222B] overflow-y-auto border-b border-[#252A34]">
            {files.map((file) => {
              const isActive = activeFile?.path === file.path;
              return (
                <button
                  key={file.path}
                  type="button"
                  onClick={() => setSelectedPath(file.path)}
                  className={`flex w-full items-center justify-between gap-2 px-4 py-2.5 text-left transition-colors ${
                    isActive ? 'bg-[#1D2028]' : 'hover:bg-[#181C22]'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 font-mono text-xs text-[#E6E3DC]">
                      <FileText className="h-3.5 w-3.5 shrink-0 text-[#C9A86A]" />
                      <span className="truncate">{file.path}</span>
                    </div>
                    <div className="mt-0.5 text-[11px] text-[#8E95A2] tabular-nums">
                      {file.framework} · {file.ruleCount} {t.preview.rulesLabel}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>

          {activeFile && (
            <div className="flex flex-1 flex-col p-4">
              <div className="flex items-center justify-between gap-2">
                <span className="truncate font-mono text-[11px] text-[#DFBE7F]">
                  {activeFile.path}
                </span>
                <div className="flex shrink-0 items-center gap-1.5">
                  <button
                    type="button"
                    onClick={handleCopy}
                    className="inline-flex items-center gap-1 rounded border border-[#2C3340] bg-[#181C22] px-2.5 py-1 text-[11px] text-[#E6E3DC] hover:border-[#C9A86A]/50 whitespace-nowrap"
                  >
                    {copied ? <Check className="h-3 w-3 text-[#22C55E]" /> : <Copy className="h-3 w-3" />}
                    {copied ? t.common.copied : t.common.copy}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const base = activeFile.path.split('/').pop() || 'patch.ini';
                      triggerBlobDownload(activeFile.content.replace(/\n/g, '\r\n'), base, 'text/plain;charset=utf-8');
                    }}
                    className="inline-flex items-center gap-1 rounded border border-[#2C3340] bg-[#181C22] px-2.5 py-1 text-[11px] text-[#E6E3DC] hover:border-[#C9A86A]/50 whitespace-nowrap"
                  >
                    <Download className="h-3 w-3" />
                    .INI
                  </button>
                </div>
              </div>

              <pre className="mt-3 flex-1 overflow-auto rounded border border-[#252A34] bg-[#0D0F12] p-3 font-mono text-xs leading-relaxed text-[#E6E3DC]">
                {activeFile.content}
              </pre>
            </div>
          )}
        </>
      )}
    </aside>
  );
}
