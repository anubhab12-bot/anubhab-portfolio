import {
  Bold,
  Code,
  Columns2,
  Eye,
  Heading2,
  Italic,
  Link2,
  List,
  ListOrdered,
  PenLine,
  Quote,
} from 'lucide-react';
import { useRef, useState } from 'react';
import { SafeMarkdown } from './SafeMarkdown';

type EditorMode = 'write' | 'split' | 'preview';

export function RichTextEditor({
  label,
  value,
  onChange,
  placeholder = 'Write with rich formatting — use the toolbar above or Markdown (**bold**, - bullets, `code`).',
  minHeightClass = 'min-h-[240px]',
  maxLength,
  helperText,
  compact = false,
}: {
  label: string;
  value: string;
  onChange: (next: string) => void;
  placeholder?: string;
  minHeightClass?: string;
  maxLength?: number;
  helperText?: string;
  compact?: boolean;
}) {
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const [mode, setMode] = useState<EditorMode>(compact ? 'write' : 'split');

  const wrapSelection = (prefix: string, suffix = '', fallback = 'text') => {
    const el = textareaRef.current;
    if (!el) return;
    const start = el.selectionStart;
    const end = el.selectionEnd;
    const selected = value.slice(start, end) || fallback;
    const next = `${value.slice(0, start)}${prefix}${selected}${suffix}${value.slice(end)}`;
    onChange(next);
    requestAnimationFrame(() => {
      el.focus();
      el.setSelectionRange(start + prefix.length, start + prefix.length + selected.length);
    });
  };

  const prefixLines = (prefix: string, fallback = 'List item') => {
    const el = textareaRef.current;
    if (!el) return;
    const start = el.selectionStart;
    const end = el.selectionEnd;
    const selected = value.slice(start, end) || fallback;
    const formatted = selected
      .split('\n')
      .map((line, i) => (prefix === '1. ' ? `${i + 1}. ${line}` : `${prefix}${line}`))
      .join('\n');
    const next = `${value.slice(0, start)}${formatted}${value.slice(end)}`;
    onChange(next);
    requestAnimationFrame(() => {
      el.focus();
      el.setSelectionRange(start, start + formatted.length);
    });
  };

  const tools = [
    {
      icon: Bold,
      title: 'Bold (**text**)',
      onClick: () => wrapSelection('**', '**', 'bold text'),
    },
    {
      icon: Italic,
      title: 'Italic (*text*)',
      onClick: () => wrapSelection('*', '*', 'italic text'),
    },
    {
      icon: Heading2,
      title: 'Section Heading',
      onClick: () => prefixLines('### ', 'Section title'),
    },
    {
      icon: List,
      title: 'Bullet List',
      onClick: () => prefixLines('- ', 'Bullet point'),
    },
    {
      icon: ListOrdered,
      title: 'Numbered List',
      onClick: () => prefixLines('1. ', 'Step item'),
    },
    {
      icon: Quote,
      title: 'Callout Quote',
      onClick: () => prefixLines('> ', 'Highlight quote'),
    },
    {
      icon: Code,
      title: 'Inline Code',
      onClick: () => wrapSelection('`', '`', 'code'),
    },
    {
      icon: Link2,
      title: 'Insert Link',
      onClick: () => wrapSelection('[', '](https://)', 'link text'),
    },
  ];

  const remaining = maxLength ? maxLength - value.length : null;

  return (
    <div className="space-y-1.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <label className="text-xs font-semibold tracking-wide text-slate-200">{label}</label>
        {maxLength && (
          <span
            className={`font-mono text-[11px] ${
              remaining !== null && remaining < 0
                ? 'text-red-400'
                : remaining !== null && remaining < maxLength * 0.1
                  ? 'text-amber-300'
                  : 'text-slate-500'
            }`}
          >
            {value.length} / {maxLength}
          </span>
        )}
      </div>

      <div className="overflow-hidden rounded-xl border border-white/10 bg-[#07090d] transition focus-within:border-accent/60 focus-within:ring-1 focus-within:ring-accent/30">
        {/* Toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 bg-surface-elevated/80 px-2.5 py-2">
          <div className="flex flex-wrap items-center gap-0.5">
            {tools.map((tool) => {
              const Icon = tool.icon;
              return (
                <button
                  key={tool.title}
                  type="button"
                  title={tool.title}
                  aria-label={tool.title}
                  onClick={tool.onClick}
                  className="rounded-lg p-1.5 text-slate-400 transition hover:bg-white/10 hover:text-white"
                >
                  <Icon className="h-3.5 w-3.5" />
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-0.5 rounded-lg border border-white/10 bg-canvas p-0.5">
            {(
              [
                { id: 'write', label: 'Write', icon: PenLine },
                { id: 'split', label: 'Split', icon: Columns2 },
                { id: 'preview', label: 'Preview', icon: Eye },
              ] as const
            ).map((tab) => {
              const Icon = tab.icon;
              const active = mode === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setMode(tab.id)}
                  className={`inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-medium transition ${
                    active ? 'bg-accent-soft text-accent' : 'text-slate-400 hover:text-white'
                  } ${tab.id === 'split' ? 'hidden md:inline-flex' : ''}`}
                >
                  <Icon className="h-3 w-3" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Editor / Live Preview Body */}
        <div
          className={mode === 'split' ? 'grid md:grid-cols-2 md:divide-x md:divide-white/10' : ''}
        >
          {(mode === 'write' || mode === 'split') && (
            <textarea
              ref={textareaRef}
              value={value}
              onChange={(e) => onChange(e.target.value)}
              placeholder={placeholder}
              spellCheck
              className={`w-full resize-y bg-transparent px-4 py-3.5 font-mono text-[13px] leading-6 text-slate-100 placeholder:text-slate-600 focus:outline-none ${minHeightClass}`}
            />
          )}
          {(mode === 'preview' || mode === 'split') && (
            <div
              className={`overflow-y-auto bg-[#0a0d13] px-4 py-3.5 ${minHeightClass} ${
                mode === 'split' ? 'hidden md:block' : ''
              }`}
            >
              {value.trim() ? (
                <SafeMarkdown content={value} compact={compact} />
              ) : (
                <p className="text-xs italic text-slate-500">
                  Live preview appears here as you type...
                </p>
              )}
            </div>
          )}
        </div>
      </div>

      {helperText && <p className="text-[11px] text-slate-500">{helperText}</p>}
    </div>
  );
}
