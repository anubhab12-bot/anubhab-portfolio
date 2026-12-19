import type { PublicationStatus } from '@portfolio/shared-types';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  Globe,
  Pencil,
  Plus,
  Save,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { useState } from 'react';
import { apiRequest } from '../../shared/api/http-client';
import { RichTextEditor } from '../../shared/components/RichTextEditor';
import {
  AssetPicker,
  ChipListInput,
  DynamicListInput,
  MetricsEditor,
  type AssetOptionItem,
  type MetricItem,
} from '../../shared/components/StructuredInputs';
import { ConfirmDialog, StatusBadge } from '../../shared/components/ui-primitives';
import { useUnsavedChangesWarning } from '../../shared/hooks/use-environment';

type FieldKind =
  | 'text'
  | 'slug'
  | 'url'
  | 'textarea'
  | 'richtext'
  | 'chips'
  | 'bullets'
  | 'metrics'
  | 'checkbox'
  | 'number'
  | 'select-asset';

interface FieldSpec {
  name: string;
  label: string;
  type: FieldKind;
  section: 'main' | 'sidebar';
  placeholder?: string;
  helperText?: string;
  maxLength?: number;
  required?: boolean;
  compact?: boolean;
}

interface BaseRecord {
  id: string;
  status: PublicationStatus;
  sortOrder: number;
  [key: string]: unknown;
}

function toSlug(raw: string): string {
  return raw
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
}

function ResourceManager({
  title,
  description,
  endpoint,
  queryKey,
  fields,
  titleField,
  subtitleField,
  emptyDefaults,
}: {
  title: string;
  description: string;
  endpoint: string;
  queryKey: string;
  fields: FieldSpec[];
  titleField: string;
  subtitleField: string;
  emptyDefaults: Record<string, unknown>;
}) {
  const qc = useQueryClient();
  const [filterStatus, setFilterStatus] = useState<'all' | PublicationStatus>('all');
  const [editing, setEditing] = useState<Record<string, unknown> | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingStatus, setEditingStatus] = useState<PublicationStatus>('draft');
  const [dirty, setDirty] = useState(false);
  const [feedback, setFeedback] = useState<{ text: string; isError?: boolean } | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<BaseRecord | null>(null);
  const [publishTarget, setPublishTarget] = useState<BaseRecord | null>(null);

  useUnsavedChangesWarning(Boolean(editing && dirty));

  const listQuery = useQuery({
    queryKey: [queryKey],
    queryFn: () => apiRequest<{ data: BaseRecord[] }>(endpoint),
  });

  const assetsQuery = useQuery({
    queryKey: ['admin-assets'],
    queryFn: () => apiRequest<{ data: AssetOptionItem[] }>('/admin/assets'),
    enabled: fields.some((f) => f.type === 'select-asset'),
  });

  const invalidate = () => {
    void qc.invalidateQueries({ queryKey: [queryKey] });
    void qc.invalidateQueries({ queryKey: ['admin-overview'] });
    void qc.invalidateQueries({ queryKey: ['public-portfolio'] });
  };

  const buildPayload = () => {
    if (!editing) return {};
    const payload: Record<string, unknown> = { ...editing };
    delete payload.id;
    delete payload.status;
    delete payload.publishedAt;
    delete payload.createdAt;
    delete payload.updatedAt;
    delete payload.coverImage;
    delete payload.gallery;
    delete payload.asset;

    for (const f of fields) {
      if (f.type === 'chips' || f.type === 'bullets') {
        const val = payload[f.name];
        payload[f.name] = Array.isArray(val)
          ? val.map((item) => String(item).trim()).filter(Boolean)
          : [];
      }
      if (f.type === 'metrics') {
        const val = payload[f.name];
        payload[f.name] = Array.isArray(val)
          ? (val as MetricItem[])
              .map((m) => ({ label: m.label.trim(), value: m.value.trim() }))
              .filter((m) => m.label && m.value)
          : [];
      }
      if (f.type === 'number') {
        const val = payload[f.name];
        payload[f.name] = val === '' || val === null || val === undefined ? null : Number(val);
      }
      if (f.type === 'select-asset' && !payload[f.name]) {
        payload[f.name] = null;
      }
    }
    return payload;
  };

  const saveMutation = useMutation({
    mutationFn: async () => {
      const payload = buildPayload();
      if (editingId) {
        return apiRequest<{ data: BaseRecord }>(`${endpoint}/${editingId}`, {
          method: 'PATCH',
          body: payload,
        });
      }
      return apiRequest<{ data: BaseRecord }>(endpoint, { method: 'POST', body: payload });
    },
    onSuccess: (res) => {
      setEditingId(res.data.id);
      setEditingStatus(res.data.status);
      setDirty(false);
      setFeedback({ text: 'Saved successfully.' });
      invalidate();
    },
    onError: (err) =>
      setFeedback({
        text: err instanceof Error ? err.message : 'Unable to save entry.',
        isError: true,
      }),
  });

  const statusMutation = useMutation({
    mutationFn: ({ id, action }: { id: string; action: 'publish' | 'unpublish' | 'archive' }) =>
      apiRequest<{ data: BaseRecord }>(`${endpoint}/${id}/${action}`, { method: 'PATCH' }),
    onSuccess: (res) => {
      setPublishTarget(null);
      if (editingId === res.data.id) {
        setEditingStatus(res.data.status);
      }
      setFeedback({ text: `Status updated to ${res.data.status}.` });
      invalidate();
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => apiRequest(`${endpoint}/${id}`, { method: 'DELETE' }),
    onSuccess: () => {
      setDeleteTarget(null);
      setEditing(null);
      setEditingId(null);
      setDirty(false);
      invalidate();
    },
  });

  const reorderMutation = useMutation({
    mutationFn: (ids: string[]) =>
      apiRequest(`${endpoint}/reorder`, { method: 'PATCH', body: { ids } }),
    onSuccess: () => invalidate(),
  });

  const allItems = listQuery.data?.data ?? [];
  const items =
    filterStatus === 'all' ? allItems : allItems.filter((i) => i.status === filterStatus);

  const openNew = () => {
    setEditingId(null);
    setEditingStatus('draft');
    setEditing({ ...emptyDefaults });
    setDirty(false);
    setFeedback(null);
  };

  const openEdit = (item: BaseRecord) => {
    setEditingId(item.id);
    setEditingStatus(item.status);
    setEditing({ ...emptyDefaults, ...item });
    setDirty(false);
    setFeedback(null);
  };

  const closeEditor = () => {
    if (dirty && !window.confirm('You have unsaved changes. Discard them?')) {
      return;
    }
    setEditing(null);
    setEditingId(null);
    setDirty(false);
    setFeedback(null);
  };

  const updateField = (name: string, value: unknown) => {
    setEditing((prev) => (prev ? { ...prev, [name]: value } : prev));
    setDirty(true);
    setFeedback(null);
  };

  const move = (idx: number, delta: number) => {
    const target = idx + delta;
    if (target < 0 || target >= allItems.length) return;
    const copy = [...allItems];
    const [moved] = copy.splice(idx, 1);
    copy.splice(target, 0, moved);
    reorderMutation.mutate(copy.map((i) => i.id));
  };

  const renderField = (f: FieldSpec) => {
    if (!editing) return null;

    if (f.type === 'richtext') {
      return (
        <RichTextEditor
          key={f.name}
          label={f.label}
          value={String(editing[f.name] ?? '')}
          onChange={(val) => updateField(f.name, val)}
          placeholder={f.placeholder}
          maxLength={f.maxLength}
          helperText={f.helperText}
          compact={f.compact}
          minHeightClass={f.compact ? 'min-h-[140px]' : 'min-h-[260px]'}
        />
      );
    }

    if (f.type === 'chips') {
      const current = Array.isArray(editing[f.name]) ? (editing[f.name] as string[]) : [];
      return (
        <ChipListInput
          key={f.name}
          label={f.label}
          values={current}
          onChange={(next) => updateField(f.name, next)}
          placeholder={f.placeholder}
          helperText={f.helperText}
        />
      );
    }

    if (f.type === 'bullets') {
      const current = Array.isArray(editing[f.name]) ? (editing[f.name] as string[]) : [];
      return (
        <DynamicListInput
          key={f.name}
          label={f.label}
          values={current}
          onChange={(next) => updateField(f.name, next)}
          placeholder={f.placeholder}
        />
      );
    }

    if (f.type === 'metrics') {
      const current = Array.isArray(editing[f.name]) ? (editing[f.name] as MetricItem[]) : [];
      return (
        <MetricsEditor
          key={f.name}
          values={current}
          onChange={(next) => updateField(f.name, next)}
        />
      );
    }

    if (f.type === 'checkbox') {
      return (
        <label
          key={f.name}
          className="flex cursor-pointer items-center justify-between rounded-xl border border-white/10 bg-[#07090d] px-3.5 py-2.5 text-sm text-slate-200 transition hover:border-white/20"
        >
          <span>{f.label}</span>
          <input
            type="checkbox"
            checked={Boolean(editing[f.name])}
            onChange={(e) => updateField(f.name, e.target.checked)}
            className="h-4 w-4 rounded accent-cyan-400"
          />
        </label>
      );
    }

    if (f.type === 'select-asset') {
      return (
        <AssetPicker
          key={f.name}
          label={f.label}
          value={(editing[f.name] as string | null) ?? null}
          onChange={(next) => updateField(f.name, next)}
          assets={assetsQuery.data?.data ?? []}
        />
      );
    }

    if (f.type === 'textarea') {
      const val = String(editing[f.name] ?? '');
      return (
        <div key={f.name} className="space-y-1.5">
          <div className="flex items-center justify-between">
            <label className="text-xs font-semibold tracking-wide text-slate-200">{f.label}</label>
            {f.maxLength && (
              <span className="font-mono text-[11px] text-slate-500">
                {val.length} / {f.maxLength}
              </span>
            )}
          </div>
          <textarea
            rows={3}
            value={val}
            placeholder={f.placeholder}
            onChange={(e) => updateField(f.name, e.target.value)}
            className="w-full resize-y rounded-xl border border-white/10 bg-[#07090d] px-3.5 py-2.5 text-sm leading-relaxed text-white placeholder:text-slate-600 focus:border-accent/60 focus:outline-none focus:ring-1 focus:ring-accent/30"
          />
          {f.helperText && <p className="text-[11px] text-slate-500">{f.helperText}</p>}
        </div>
      );
    }

    if (f.type === 'slug') {
      return (
        <div key={f.name} className="space-y-1.5">
          <div className="flex items-center justify-between">
            <label className="text-xs font-semibold tracking-wide text-slate-200">{f.label}</label>
            <button
              type="button"
              onClick={() => updateField(f.name, toSlug(String(editing[titleField] ?? '')))}
              className="inline-flex items-center gap-1 text-[11px] text-accent hover:underline"
            >
              <Sparkles className="h-3 w-3" /> Auto from title
            </button>
          </div>
          <div className="flex items-center rounded-xl border border-white/10 bg-[#07090d] px-3 focus-within:border-accent/60 focus-within:ring-1 focus-within:ring-accent/30">
            <span className="font-mono text-xs text-slate-500">/projects/</span>
            <input
              type="text"
              value={String(editing[f.name] ?? '')}
              placeholder={f.placeholder}
              onChange={(e) => updateField(f.name, toSlug(e.target.value))}
              className="min-w-0 flex-1 bg-transparent py-2.5 pl-1 font-mono text-sm text-white placeholder:text-slate-600 focus:outline-none"
            />
          </div>
        </div>
      );
    }

    return (
      <div key={f.name} className="space-y-1.5">
        <label className="text-xs font-semibold tracking-wide text-slate-200">
          {f.label}
          {f.required && <span className="ml-1 text-accent">*</span>}
        </label>
        <input
          type={f.type === 'url' ? 'url' : f.type}
          value={String(editing[f.name] ?? '')}
          placeholder={f.placeholder}
          onChange={(e) => updateField(f.name, e.target.value)}
          className="w-full rounded-xl border border-white/10 bg-[#07090d] px-3.5 py-2.5 text-sm text-white placeholder:text-slate-600 focus:border-accent/60 focus:outline-none focus:ring-1 focus:ring-accent/30"
        />
        {f.helperText && <p className="text-[11px] text-slate-500">{f.helperText}</p>}
      </div>
    );
  };

  // Dedicated full-page 2-column CMS editor workspace (replaces cramped modal!).
  if (editing) {
    const mainFields = fields.filter((f) => f.section === 'main');
    const sidebarFields = fields.filter((f) => f.section === 'sidebar');

    return (
      <div className="space-y-6 pb-20">
        {/* Sticky editor header bar */}
        <div className="glass-panel sticky top-0 z-30 -mx-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl px-4 py-3 sm:mx-0 sm:px-5">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={closeEditor}
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 px-2.5 py-1.5 text-xs font-medium text-slate-300 transition hover:bg-white/5 hover:text-white"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Back to {title}
            </button>
            <StatusBadge status={editingStatus} />
            {dirty && <span className="text-xs font-medium text-amber-300">● Unsaved</span>}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {editingId && editingStatus !== 'published' && (
              <button
                type="button"
                disabled={dirty}
                title={dirty ? 'Save changes first before publishing' : undefined}
                onClick={() =>
                  setPublishTarget({
                    id: editingId,
                    status: editingStatus,
                    sortOrder: 0,
                  })
                }
                className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-500/20 px-3.5 py-2 text-xs font-semibold text-emerald-200 transition hover:bg-emerald-500/30 disabled:opacity-40"
              >
                <Globe className="h-3.5 w-3.5" />
                Publish
              </button>
            )}
            {editingId && editingStatus === 'published' && (
              <button
                type="button"
                onClick={() => statusMutation.mutate({ id: editingId, action: 'unpublish' })}
                className="rounded-lg border border-amber-500/30 bg-amber-500/10 px-3.5 py-2 text-xs font-medium text-amber-200 hover:bg-amber-500/20"
              >
                Unpublish
              </button>
            )}
            <button
              type="button"
              disabled={saveMutation.isPending}
              onClick={() => saveMutation.mutate()}
              className="inline-flex items-center gap-1.5 rounded-lg bg-accent px-4 py-2 text-xs font-semibold text-slate-950 transition hover:opacity-90 disabled:opacity-60"
            >
              <Save className="h-3.5 w-3.5" />
              {saveMutation.isPending ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        </div>

        {feedback && (
          <div
            role="status"
            className={`rounded-xl border px-4 py-2.5 text-sm ${
              feedback.isError
                ? 'border-red-500/30 bg-red-500/10 text-red-200'
                : 'border-emerald-500/30 bg-emerald-500/10 text-emerald-200'
            }`}
          >
            {feedback.text}
          </div>
        )}

        {/* 2-Column Editorial Workspace */}
        <div className="grid gap-6 xl:grid-cols-[1fr_340px]">
          <div className="space-y-6 rounded-2xl border border-white/8 bg-surface p-6">
            {mainFields.map(renderField)}
          </div>

          {sidebarFields.length > 0 && (
            <aside className="space-y-5 rounded-2xl border border-white/8 bg-surface p-5 h-fit xl:sticky xl:top-20">
              <p className="border-b border-white/8 pb-2.5 font-mono text-[11px] uppercase tracking-[0.18em] text-slate-400">
                Details & Media
              </p>
              {sidebarFields.map(renderField)}
            </aside>
          )}
        </div>

        <ConfirmDialog
          open={Boolean(publishTarget)}
          title="Publish Entry?"
          message="This entry will immediately become visible on your live public portfolio."
          confirmLabel="Publish Now"
          onConfirm={() =>
            publishTarget && statusMutation.mutate({ id: publishTarget.id, action: 'publish' })
          }
          onCancel={() => setPublishTarget(null)}
        />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-white">{title}</h1>
          <p className="mt-1 text-sm text-slate-400">{description}</p>
        </div>
        <button
          type="button"
          onClick={openNew}
          className="inline-flex items-center gap-2 rounded-xl bg-accent px-4 py-2.5 text-sm font-semibold text-slate-950 transition hover:opacity-90"
        >
          <Plus className="h-4 w-4" /> New Entry
        </button>
      </div>

      {feedback && (
        <div
          className={`rounded-xl border px-4 py-2.5 text-xs ${
            feedback.isError
              ? 'border-red-500/30 bg-red-500/10 text-red-200'
              : 'border-accent/30 bg-accent-soft text-accent'
          }`}
        >
          {feedback.text}
        </div>
      )}

      <div className="flex flex-wrap gap-2">
        {(['all', 'draft', 'published', 'archived'] as const).map((tab) => (
          <button
            key={tab}
            type="button"
            onClick={() => setFilterStatus(tab)}
            className={`rounded-lg border px-3 py-1.5 text-xs font-medium capitalize transition ${
              filterStatus === tab
                ? 'border-accent/40 bg-accent-soft text-accent'
                : 'border-white/10 text-slate-300 hover:bg-white/5'
            }`}
          >
            {tab}
            {tab === 'all' ? ` (${allItems.length})` : ''}
          </button>
        ))}
      </div>

      <div className="space-y-3">
        {items.map((item, idx) => (
          <div
            key={item.id}
            className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-white/8 bg-surface p-5 transition hover:border-white/15"
          >
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2.5">
                <p className="truncate font-display text-base font-semibold text-white">
                  {String(item[titleField] || 'Untitled')}
                </p>
                <StatusBadge status={item.status} />
              </div>
              <p className="mt-1 truncate text-xs text-slate-400">
                {String(item[subtitleField] || '')}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {filterStatus === 'all' && (
                <>
                  <button
                    type="button"
                    onClick={() => move(idx, -1)}
                    disabled={idx === 0}
                    className="rounded-lg p-1.5 text-slate-400 hover:bg-white/5 hover:text-white disabled:opacity-30"
                    aria-label="Move up"
                  >
                    <ArrowUp className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => move(idx, 1)}
                    disabled={idx === allItems.length - 1}
                    className="rounded-lg p-1.5 text-slate-400 hover:bg-white/5 hover:text-white disabled:opacity-30"
                    aria-label="Move down"
                  >
                    <ArrowDown className="h-3.5 w-3.5" />
                  </button>
                </>
              )}
              <button
                type="button"
                onClick={() => openEdit(item)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-white/[0.03] px-3 py-1.5 text-xs font-medium text-white transition hover:bg-white/10"
              >
                <Pencil className="h-3 w-3" /> Edit
              </button>
              {item.status === 'published' ? (
                <button
                  type="button"
                  onClick={() => statusMutation.mutate({ id: item.id, action: 'unpublish' })}
                  className="rounded-lg border border-amber-500/30 bg-amber-500/10 px-2.5 py-1.5 text-xs text-amber-200 hover:bg-amber-500/20"
                >
                  Unpublish
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setPublishTarget(item)}
                  className="rounded-lg bg-emerald-500/20 px-2.5 py-1.5 text-xs font-medium text-emerald-200 hover:bg-emerald-500/30"
                >
                  Publish
                </button>
              )}
              {item.status !== 'archived' && (
                <button
                  type="button"
                  onClick={() => statusMutation.mutate({ id: item.id, action: 'archive' })}
                  className="rounded-lg border border-white/10 px-2.5 py-1.5 text-xs text-slate-400 hover:bg-white/5"
                >
                  Archive
                </button>
              )}
              <button
                type="button"
                onClick={() => setDeleteTarget(item)}
                className="rounded-lg p-1.5 text-red-300 hover:bg-red-500/10"
                aria-label="Delete"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        ))}
        {items.length === 0 && (
          <p className="rounded-2xl border border-dashed border-white/10 p-10 text-center text-sm text-slate-400">
            No entries in this view yet.
          </p>
        )}
      </div>

      <ConfirmDialog
        open={Boolean(publishTarget)}
        title="Publish Entry?"
        message="This entry will immediately become visible on the public portfolio."
        confirmLabel="Publish"
        onConfirm={() =>
          publishTarget && statusMutation.mutate({ id: publishTarget.id, action: 'publish' })
        }
        onCancel={() => setPublishTarget(null)}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Entry?"
        message="This permanently removes the record from MongoDB. Consider archiving instead if you may need it later."
        confirmLabel="Delete"
        danger
        onConfirm={() => deleteTarget && deleteMutation.mutate(deleteTarget.id)}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}

export function ExperienceManagerPage() {
  return (
    <ResourceManager
      title="Experience"
      description="Manage roles, employment dates, responsibilities, and stacks. New entries start as draft."
      endpoint="/admin/experiences"
      queryKey="admin-experiences"
      titleField="jobTitle"
      subtitleField="companyName"
      emptyDefaults={{
        companyName: '',
        jobTitle: '',
        employmentType: '',
        location: '',
        startDate: '',
        endDate: '',
        isCurrent: false,
        summary: '',
        responsibilities: [],
        technologies: [],
      }}
      fields={[
        { name: 'jobTitle', label: 'Job Title', type: 'text', section: 'main', required: true },
        {
          name: 'summary',
          label: 'Role Summary',
          type: 'richtext',
          section: 'main',
          compact: true,
          maxLength: 2000,
          helperText: 'Supports bold, lists, and inline code — rendered cleanly on the portfolio.',
        },
        {
          name: 'responsibilities',
          label: 'Key Responsibilities',
          type: 'bullets',
          section: 'main',
          placeholder: 'Add a responsibility and press Enter...',
        },
        {
          name: 'technologies',
          label: 'Technologies Used',
          type: 'chips',
          section: 'main',
          placeholder: 'Type e.g. NestJS, Angular, PostgreSQL...',
        },
        { name: 'companyName', label: 'Company Name', type: 'text', section: 'sidebar' },
        {
          name: 'employmentType',
          label: 'Employment Type',
          type: 'text',
          section: 'sidebar',
          placeholder: 'Full-time / Trainee',
        },
        { name: 'location', label: 'Location', type: 'text', section: 'sidebar' },
        {
          name: 'startDate',
          label: 'Start Date',
          type: 'text',
          section: 'sidebar',
          placeholder: 'e.g. Jan 2024',
        },
        {
          name: 'endDate',
          label: 'End Date',
          type: 'text',
          section: 'sidebar',
          placeholder: 'Leave blank if current',
        },
        { name: 'isCurrent', label: 'Current Role', type: 'checkbox', section: 'sidebar' },
      ]}
    />
  );
}

export function SkillsManagerPage() {
  return (
    <ResourceManager
      title="Skills"
      description="Classify skills with your own proficiency labels (e.g. Hands-on, Working knowledge, Learning)."
      endpoint="/admin/skills"
      queryKey="admin-skills"
      titleField="name"
      subtitleField="category"
      emptyDefaults={{
        name: '',
        category: 'Backend',
        proficiencyLabel: '',
        yearsExperience: null,
        description: '',
        icon: '',
      }}
      fields={[
        { name: 'name', label: 'Skill Name', type: 'text', section: 'main', required: true },
        {
          name: 'description',
          label: 'Short Note (Optional)',
          type: 'textarea',
          section: 'main',
          maxLength: 300,
        },
        { name: 'category', label: 'Category', type: 'text', section: 'sidebar', required: true },
        {
          name: 'proficiencyLabel',
          label: 'Proficiency Label (Optional)',
          type: 'text',
          section: 'sidebar',
          placeholder: 'Hands-on / Working knowledge',
        },
        {
          name: 'yearsExperience',
          label: 'Years Experience (Optional)',
          type: 'number',
          section: 'sidebar',
        },
      ]}
    />
  );
}

export function ProjectsManagerPage() {
  return (
    <ResourceManager
      title="Projects"
      description="Write rich case studies with live Markdown preview, interactive tech chips, and verified metrics."
      endpoint="/admin/projects"
      queryKey="admin-projects"
      titleField="title"
      subtitleField="slug"
      emptyDefaults={{
        title: '',
        slug: '',
        shortDescription: '',
        fullDescription: '',
        role: '',
        technologies: [],
        liveUrl: '',
        sourceCodeUrl: '',
        coverImageAssetId: null,
        highlights: [],
        metrics: [],
        featured: false,
      }}
      fields={[
        {
          name: 'title',
          label: 'Project Title',
          type: 'text',
          section: 'main',
          required: true,
          placeholder: 'e.g. SelfAiSeven',
        },
        {
          name: 'shortDescription',
          label: 'Card Summary (Short Description)',
          type: 'richtext',
          section: 'main',
          compact: true,
          maxLength: 400,
          placeholder: '1–2 crisp sentences shown on the homepage project card.',
          helperText: 'Keep concise for clean project cards on the homepage.',
        },
        {
          name: 'fullDescription',
          label: 'Full Case Study',
          type: 'richtext',
          section: 'main',
          maxLength: 8000,
          placeholder:
            '### Overview\nExplain what you built, the architecture, and engineering decisions...',
          helperText:
            'Use the toolbar or Markdown (**bold**, - bullets, `code`). Preview updates live!',
        },
        {
          name: 'technologies',
          label: 'Tech Stack',
          type: 'chips',
          section: 'main',
          placeholder: 'Type or paste e.g. Angular, NestJS, FastAPI, PostgreSQL...',
        },
        {
          name: 'highlights',
          label: 'Key Highlights',
          type: 'bullets',
          section: 'main',
          placeholder: 'Add a technical highlight and press Enter...',
        },
        { name: 'metrics', label: 'Verified Metrics', type: 'metrics', section: 'main' },
        {
          name: 'slug',
          label: 'URL Slug',
          type: 'slug',
          section: 'sidebar',
          required: true,
          placeholder: 'selfaiseven',
        },
        {
          name: 'role',
          label: 'Your Role',
          type: 'text',
          section: 'sidebar',
          placeholder: 'Creator / Full Stack Engineer',
        },
        {
          name: 'liveUrl',
          label: 'Live URL',
          type: 'url',
          section: 'sidebar',
          placeholder: 'https://...',
        },
        {
          name: 'sourceCodeUrl',
          label: 'Source Code URL',
          type: 'url',
          section: 'sidebar',
          placeholder: 'https://github.com/...',
        },
        {
          name: 'startDate',
          label: 'Start Date',
          type: 'text',
          section: 'sidebar',
          placeholder: 'e.g. Jan 2026',
        },
        {
          name: 'endDate',
          label: 'End Date',
          type: 'text',
          section: 'sidebar',
          placeholder: 'Ongoing / Dec 2026',
        },
        { name: 'featured', label: 'Featured on Homepage', type: 'checkbox', section: 'sidebar' },
        {
          name: 'coverImageAssetId',
          label: 'Cover Image',
          type: 'select-asset',
          section: 'sidebar',
        },
      ]}
    />
  );
}

export function EducationManagerPage() {
  return (
    <ResourceManager
      title="Education"
      description="Hidden publicly until at least one entry is published."
      endpoint="/admin/education"
      queryKey="admin-education"
      titleField="qualification"
      subtitleField="institution"
      emptyDefaults={{
        institution: '',
        qualification: '',
        fieldOfStudy: '',
        startDate: '',
        endDate: '',
        details: '',
      }}
      fields={[
        {
          name: 'qualification',
          label: 'Degree / Qualification',
          type: 'text',
          section: 'main',
          required: true,
        },
        {
          name: 'institution',
          label: 'Institution',
          type: 'text',
          section: 'main',
          required: true,
        },
        {
          name: 'details',
          label: 'Additional Details',
          type: 'richtext',
          section: 'main',
          compact: true,
          maxLength: 1500,
        },
        { name: 'fieldOfStudy', label: 'Field of Study', type: 'text', section: 'sidebar' },
        { name: 'startDate', label: 'Start Date', type: 'text', section: 'sidebar' },
        { name: 'endDate', label: 'End Date', type: 'text', section: 'sidebar' },
      ]}
    />
  );
}

export function CertificationsManagerPage() {
  return (
    <ResourceManager
      title="Certifications"
      description="Hidden publicly until at least one entry is published."
      endpoint="/admin/certifications"
      queryKey="admin-certifications"
      titleField="name"
      subtitleField="issuer"
      emptyDefaults={{
        name: '',
        issuer: '',
        issueDate: '',
        expiryDate: '',
        credentialId: '',
        credentialIdPublic: false,
        credentialUrl: '',
        assetId: null,
      }}
      fields={[
        {
          name: 'name',
          label: 'Certification Name',
          type: 'text',
          section: 'main',
          required: true,
        },
        { name: 'issuer', label: 'Issuer', type: 'text', section: 'main', required: true },
        {
          name: 'credentialUrl',
          label: 'Verification URL',
          type: 'url',
          section: 'main',
          placeholder: 'https://...',
        },
        { name: 'issueDate', label: 'Issue Date', type: 'text', section: 'sidebar' },
        { name: 'expiryDate', label: 'Expiry Date (Optional)', type: 'text', section: 'sidebar' },
        { name: 'credentialId', label: 'Credential ID', type: 'text', section: 'sidebar' },
        {
          name: 'credentialIdPublic',
          label: 'Show Credential ID Publicly',
          type: 'checkbox',
          section: 'sidebar',
        },
        { name: 'assetId', label: 'Certificate File', type: 'select-asset', section: 'sidebar' },
      ]}
    />
  );
}
