import { ArrowDown, ArrowUp, Check, Image as ImageIcon, Plus, Trash2, X } from 'lucide-react';
import { useState, type KeyboardEvent } from 'react';

/**
 * Interactive tag/chip input — type a skill/tech and hit Enter or comma,
 * or paste a comma/newline-separated list to add multiple chips cleanly at once.
 */
export function ChipListInput({
  label,
  values,
  onChange,
  placeholder = 'Type e.g. React, NestJS, PostgreSQL and press Enter...',
  helperText = 'Press Enter or comma to add. Paste a comma-separated list to split automatically.',
}: {
  label: string;
  values: string[];
  onChange: (next: string[]) => void;
  placeholder?: string;
  helperText?: string;
}) {
  const [draft, setDraft] = useState('');

  const addMany = (raw: string) => {
    const parts = raw
      .split(/[,\n]+/)
      .map((s) => s.trim())
      .filter(Boolean);
    if (parts.length === 0) return;
    const existingLower = new Set(values.map((v) => v.toLowerCase()));
    const merged = [...values];
    for (const part of parts) {
      if (!existingLower.has(part.toLowerCase())) {
        merged.push(part);
        existingLower.add(part.toLowerCase());
      }
    }
    onChange(merged);
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault();
      if (draft.trim()) {
        addMany(draft);
        setDraft('');
      }
    } else if (e.key === 'Backspace' && !draft && values.length > 0) {
      onChange(values.slice(0, -1));
    }
  };

  const commitDraft = () => {
    if (draft.trim()) {
      addMany(draft);
      setDraft('');
    }
  };

  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between">
        <label className="text-xs font-semibold tracking-wide text-slate-200">{label}</label>
        <span className="font-mono text-[11px] text-slate-500">{values.length} items</span>
      </div>

      <div className="rounded-xl border border-white/10 bg-[#07090d] p-2.5 transition focus-within:border-accent/60 focus-within:ring-1 focus-within:ring-accent/30">
        {values.length > 0 && (
          <div className="mb-2.5 flex flex-wrap gap-1.5">
            {values.map((item, idx) => (
              <span
                key={`${item}-${idx}`}
                className="inline-flex items-center gap-1.5 rounded-lg border border-accent/25 bg-accent-soft px-2.5 py-1 font-mono text-xs text-accent"
              >
                <span>{item}</span>
                <button
                  type="button"
                  onClick={() => onChange(values.filter((_, i) => i !== idx))}
                  className="rounded text-accent/70 transition hover:text-white"
                  aria-label={`Remove ${item}`}
                >
                  <X className="h-3 w-3" />
                </button>
              </span>
            ))}
          </div>
        )}

        <div className="flex items-center gap-2">
          <input
            type="text"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={handleKeyDown}
            onPaste={(e) => {
              const pasted = e.clipboardData.getData('text');
              if (pasted.includes(',') || pasted.includes('\n')) {
                e.preventDefault();
                addMany(pasted);
              }
            }}
            onBlur={commitDraft}
            placeholder={placeholder}
            className="min-w-0 flex-1 bg-transparent px-1.5 py-1 text-sm text-white placeholder:text-slate-600 focus:outline-none"
          />
          <button
            type="button"
            onClick={commitDraft}
            className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-white/10 bg-surface px-2.5 py-1 text-xs font-medium text-slate-200 transition hover:bg-white/10"
          >
            <Plus className="h-3 w-3" /> Add
          </button>
        </div>
      </div>

      {helperText && <p className="text-[11px] text-slate-500">{helperText}</p>}
    </div>
  );
}

/**
 * Structured bullet list editor for Highlights and Responsibilities.
 */
export function DynamicListInput({
  label,
  values,
  onChange,
  placeholder = 'Add an achievement or responsibility...',
}: {
  label: string;
  values: string[];
  onChange: (next: string[]) => void;
  placeholder?: string;
}) {
  const [newItem, setNewItem] = useState('');

  const add = () => {
    const trimmed = newItem.trim();
    if (!trimmed) return;
    onChange([...values, trimmed]);
    setNewItem('');
  };

  const move = (idx: number, delta: number) => {
    const target = idx + delta;
    if (target < 0 || target >= values.length) return;
    const copy = [...values];
    const [moved] = copy.splice(idx, 1);
    copy.splice(target, 0, moved);
    onChange(copy);
  };

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <label className="text-xs font-semibold tracking-wide text-slate-200">{label}</label>
        <span className="font-mono text-[11px] text-slate-500">{values.length}</span>
      </div>

      <div className="space-y-2">
        {values.map((item, idx) => (
          <div
            key={idx}
            className="flex items-start gap-2 rounded-xl border border-white/8 bg-[#07090d] p-2"
          >
            <span className="mt-2 pl-1 font-mono text-[11px] text-slate-500">
              {String(idx + 1).padStart(2, '0')}
            </span>
            <input
              value={item}
              onChange={(e) => {
                const next = [...values];
                next[idx] = e.target.value;
                onChange(next);
              }}
              className="min-w-0 flex-1 rounded-lg bg-transparent px-2 py-1.5 text-sm text-slate-100 focus:bg-surface focus:outline-none"
            />
            <div className="flex shrink-0 items-center gap-0.5 pt-1">
              <button
                type="button"
                onClick={() => move(idx, -1)}
                disabled={idx === 0}
                className="rounded p-1 text-slate-500 hover:bg-white/5 hover:text-white disabled:opacity-25"
                aria-label="Move item up"
              >
                <ArrowUp className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => move(idx, 1)}
                disabled={idx === values.length - 1}
                className="rounded p-1 text-slate-500 hover:bg-white/5 hover:text-white disabled:opacity-25"
                aria-label="Move item down"
              >
                <ArrowDown className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => onChange(values.filter((_, i) => i !== idx))}
                className="rounded p-1 text-red-400/80 hover:bg-red-500/10 hover:text-red-300"
                aria-label="Remove item"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        ))}

        <div className="flex gap-2">
          <input
            value={newItem}
            onChange={(e) => setNewItem(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                add();
              }
            }}
            placeholder={placeholder}
            className="min-w-0 flex-1 rounded-xl border border-dashed border-white/15 bg-[#07090d] px-3.5 py-2 text-sm text-white placeholder:text-slate-600 focus:border-accent/60 focus:outline-none"
          />
          <button
            type="button"
            onClick={add}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-white/10 bg-surface px-3.5 py-2 text-xs font-medium text-slate-200 transition hover:bg-white/10"
          >
            <Plus className="h-3.5 w-3.5" /> Add
          </button>
        </div>
      </div>
    </div>
  );
}

export interface MetricItem {
  label: string;
  value: string;
}

export function MetricsEditor({
  values,
  onChange,
}: {
  values: MetricItem[];
  onChange: (next: MetricItem[]) => void;
}) {
  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <label className="text-xs font-semibold tracking-wide text-slate-200">
          Verified Metrics <span className="font-normal text-slate-500">(optional)</span>
        </label>
        <button
          type="button"
          onClick={() => onChange([...values, { label: '', value: '' }])}
          className="inline-flex items-center gap-1 rounded-lg border border-white/10 px-2 py-1 text-[11px] font-medium text-slate-300 hover:bg-white/5"
        >
          <Plus className="h-3 w-3" /> Add Metric
        </button>
      </div>
      {values.length === 0 ? (
        <p className="text-[11px] text-slate-500">
          Only add metrics you personally verified (e.g. API latency, bundle reduction).
        </p>
      ) : (
        <div className="space-y-2">
          {values.map((m, idx) => (
            <div key={idx} className="flex items-center gap-2">
              <input
                value={m.value}
                onChange={(e) => {
                  const next = [...values];
                  next[idx] = { ...m, value: e.target.value };
                  onChange(next);
                }}
                placeholder="Value (e.g. 99.9%)"
                className="w-32 rounded-lg border border-white/10 bg-[#07090d] px-3 py-1.5 text-xs text-white focus:border-accent/60 focus:outline-none"
              />
              <input
                value={m.label}
                onChange={(e) => {
                  const next = [...values];
                  next[idx] = { ...m, label: e.target.value };
                  onChange(next);
                }}
                placeholder="Label (e.g. Uptime)"
                className="min-w-0 flex-1 rounded-lg border border-white/10 bg-[#07090d] px-3 py-1.5 text-xs text-white focus:border-accent/60 focus:outline-none"
              />
              <button
                type="button"
                onClick={() => onChange(values.filter((_, i) => i !== idx))}
                className="rounded p-1.5 text-red-400 hover:bg-red-500/10"
                aria-label="Remove metric"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export interface AssetOptionItem {
  id: string;
  displayName: string;
  mimeType?: string;
  visibility: string;
  category?: string;
}

export function AssetPicker({
  label,
  value,
  onChange,
  assets,
}: {
  label: string;
  value: string | null;
  onChange: (next: string | null) => void;
  assets: AssetOptionItem[];
}) {
  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <label className="text-xs font-semibold tracking-wide text-slate-200">{label}</label>
        {value && (
          <button
            type="button"
            onClick={() => onChange(null)}
            className="text-[11px] text-slate-400 hover:text-white"
          >
            Clear
          </button>
        )}
      </div>

      {assets.length === 0 ? (
        <p className="rounded-xl border border-dashed border-white/10 px-3 py-4 text-center text-[11px] text-slate-500">
          No assets uploaded yet. Upload in Media Library first.
        </p>
      ) : (
        <div className="grid max-h-48 grid-cols-2 gap-2 overflow-y-auto pr-1">
          {assets.map((asset) => {
            const selected = value === asset.id;
            const isImg = asset.mimeType?.startsWith('image/');
            return (
              <button
                key={asset.id}
                type="button"
                onClick={() => onChange(selected ? null : asset.id)}
                className={`group relative overflow-hidden rounded-xl border text-left transition ${
                  selected
                    ? 'border-accent bg-accent-soft ring-1 ring-accent/40'
                    : 'border-white/10 bg-[#07090d] hover:border-white/25'
                }`}
              >
                {isImg ? (
                  <img
                    src={`/api/v1/admin/assets/${asset.id}/download`}
                    alt={asset.displayName}
                    className="h-16 w-full object-cover"
                  />
                ) : (
                  <div className="flex h-16 items-center justify-center bg-surface text-slate-500">
                    <ImageIcon className="h-5 w-5" />
                  </div>
                )}
                <div className="p-2">
                  <p className="truncate text-[11px] font-medium text-slate-200">
                    {asset.displayName}
                  </p>
                  <p className="font-mono text-[9px] uppercase text-slate-500">
                    {asset.visibility}
                  </p>
                </div>
                {selected && (
                  <span className="absolute right-1.5 top-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-accent text-slate-950">
                    <Check className="h-3 w-3" />
                  </span>
                )}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
