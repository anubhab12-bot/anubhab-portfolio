import type { PublicationStatus } from '@portfolio/shared-types';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowDown, ArrowUp, Pencil, Plus, Trash2, X } from 'lucide-react';
import { useState } from 'react';
import { apiRequest } from '../../shared/api/http-client';
import { ConfirmDialog, StatusBadge } from '../../shared/components/ui-primitives';

interface FieldSpec {
  name: string;
  label: string;
  type: 'text' | 'textarea' | 'list' | 'checkbox' | 'number' | 'select-asset';
  placeholder?: string;
  required?: boolean;
}

interface BaseRecord {
  id: string;
  status: PublicationStatus;
  sortOrder: number;
  [key: string]: unknown;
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
  const [feedback, setFeedback] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<BaseRecord | null>(null);
  const [publishTarget, setPublishTarget] = useState<BaseRecord | null>(null);

  const listQuery = useQuery({
    queryKey: [queryKey],
    queryFn: () => apiRequest<{ data: BaseRecord[] }>(endpoint),
  });

  const assetsQuery = useQuery({
    queryKey: ['admin-assets'],
    queryFn: () =>
      apiRequest<{ data: Array<{ id: string; displayName: string; visibility: string }> }>(
        '/admin/assets',
      ),
    enabled: fields.some((f) => f.type === 'select-asset'),
  });

  const invalidate = () => {
    void qc.invalidateQueries({ queryKey: [queryKey] });
    void qc.invalidateQueries({ queryKey: ['admin-overview'] });
    void qc.invalidateQueries({ queryKey: ['public-portfolio'] });
  };

  const saveMutation = useMutation({
    mutationFn: async () => {
      if (!editing) return;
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
        if (f.type === 'list' && typeof payload[f.name] === 'string') {
          payload[f.name] = (payload[f.name] as string)
            .split('\n')
            .map((line) => line.trim())
            .filter(Boolean);
        }
        if (f.type === 'number') {
          const val = payload[f.name];
          payload[f.name] = val === '' || val === null || val === undefined ? null : Number(val);
        }
        if (f.type === 'select-asset' && !payload[f.name]) {
          payload[f.name] = null;
        }
      }

      if (editingId) {
        return apiRequest(`${endpoint}/${editingId}`, { method: 'PATCH', body: payload });
      }
      return apiRequest(endpoint, { method: 'POST', body: payload });
    },
    onSuccess: () => {
      setEditing(null);
      setEditingId(null);
      setFeedback('Saved as draft/updated.');
      invalidate();
    },
    onError: (err) => setFeedback(err instanceof Error ? err.message : 'Save failed.'),
  });

  const statusMutation = useMutation({
    mutationFn: ({ id, action }: { id: string; action: 'publish' | 'unpublish' | 'archive' }) =>
      apiRequest(`${endpoint}/${id}/${action}`, { method: 'PATCH' }),
    onSuccess: () => {
      setPublishTarget(null);
      invalidate();
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => apiRequest(`${endpoint}/${id}`, { method: 'DELETE' }),
    onSuccess: () => {
      setDeleteTarget(null);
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
    setEditing({ ...emptyDefaults });
    setFeedback(null);
  };

  const openEdit = (item: BaseRecord) => {
    const draft: Record<string, unknown> = { ...emptyDefaults, ...item };
    for (const f of fields) {
      if (f.type === 'list' && Array.isArray(draft[f.name])) {
        draft[f.name] = (draft[f.name] as string[]).join('\n');
      }
    }
    setEditingId(item.id);
    setEditing(draft);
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
          className="inline-flex items-center gap-2 rounded-lg bg-accent px-4 py-2 text-sm font-semibold text-slate-950"
        >
          <Plus className="h-4 w-4" /> New Entry
        </button>
      </div>

      {feedback && (
        <div className="rounded-lg border border-accent/30 bg-accent-soft px-4 py-2 text-xs text-accent">
          {feedback}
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
          </button>
        ))}
      </div>

      <div className="space-y-3">
        {items.map((item, idx) => (
          <div
            key={item.id}
            className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-white/8 bg-surface p-4"
          >
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2.5">
                <p className="truncate font-medium text-white">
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
                    className="rounded p-1.5 text-slate-400 hover:bg-white/5 hover:text-white disabled:opacity-30"
                    aria-label="Move up"
                  >
                    <ArrowUp className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => move(idx, 1)}
                    disabled={idx === allItems.length - 1}
                    className="rounded p-1.5 text-slate-400 hover:bg-white/5 hover:text-white disabled:opacity-30"
                    aria-label="Move down"
                  >
                    <ArrowDown className="h-3.5 w-3.5" />
                  </button>
                </>
              )}
              <button
                type="button"
                onClick={() => openEdit(item)}
                className="inline-flex items-center gap-1 rounded-lg border border-white/10 px-2.5 py-1.5 text-xs text-slate-200 hover:bg-white/5"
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
          <p className="rounded-xl border border-dashed border-white/10 p-8 text-center text-sm text-slate-400">
            No entries in this view yet.
          </p>
        )}
      </div>

      {editing && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
        >
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-white/10 bg-surface-elevated p-6 shadow-2xl">
            <div className="mb-5 flex items-center justify-between">
              <h2 className="font-display text-lg font-semibold text-white">
                {editingId ? `Edit ${title}` : `New ${title} Entry`}
              </h2>
              <button
                type="button"
                onClick={() => {
                  setEditing(null);
                  setEditingId(null);
                }}
                className="rounded p-1 text-slate-400 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-4">
              {fields.map((f) => {
                if (f.type === 'checkbox') {
                  return (
                    <label
                      key={f.name}
                      className="flex items-center gap-2.5 text-sm text-slate-200"
                    >
                      <input
                        type="checkbox"
                        checked={Boolean(editing[f.name])}
                        onChange={(e) => setEditing({ ...editing, [f.name]: e.target.checked })}
                      />
                      {f.label}
                    </label>
                  );
                }
                if (f.type === 'textarea' || f.type === 'list') {
                  return (
                    <div key={f.name}>
                      <label className="mb-1 block text-xs font-medium text-slate-300">
                        {f.label}
                        {f.type === 'list' && (
                          <span className="ml-1.5 text-[10px] text-slate-500">(one per line)</span>
                        )}
                      </label>
                      <textarea
                        rows={f.type === 'list' ? 3 : 4}
                        value={String(editing[f.name] ?? '')}
                        placeholder={f.placeholder}
                        onChange={(e) => setEditing({ ...editing, [f.name]: e.target.value })}
                        className="w-full rounded-lg border border-white/10 bg-canvas px-3 py-2 text-sm text-white"
                      />
                    </div>
                  );
                }
                if (f.type === 'select-asset') {
                  return (
                    <div key={f.name}>
                      <label className="mb-1 block text-xs font-medium text-slate-300">
                        {f.label}
                      </label>
                      <select
                        value={String(editing[f.name] ?? '')}
                        onChange={(e) =>
                          setEditing({ ...editing, [f.name]: e.target.value || null })
                        }
                        className="w-full rounded-lg border border-white/10 bg-canvas px-3 py-2 text-sm text-white"
                      >
                        <option value="">None</option>
                        {(assetsQuery.data?.data ?? []).map((a) => (
                          <option key={a.id} value={a.id}>
                            {a.displayName} ({a.visibility})
                          </option>
                        ))}
                      </select>
                    </div>
                  );
                }
                return (
                  <div key={f.name}>
                    <label className="mb-1 block text-xs font-medium text-slate-300">
                      {f.label}
                    </label>
                    <input
                      type={f.type}
                      value={String(editing[f.name] ?? '')}
                      placeholder={f.placeholder}
                      onChange={(e) => setEditing({ ...editing, [f.name]: e.target.value })}
                      className="w-full rounded-lg border border-white/10 bg-canvas px-3 py-2 text-sm text-white"
                    />
                  </div>
                );
              })}
            </div>

            <div className="mt-6 flex justify-end gap-3 border-t border-white/10 pt-4">
              <button
                type="button"
                onClick={() => {
                  setEditing(null);
                  setEditingId(null);
                }}
                className="rounded-lg border border-white/10 px-4 py-2 text-sm text-slate-300 hover:bg-white/5"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={saveMutation.isPending}
                onClick={() => saveMutation.mutate()}
                className="rounded-lg bg-accent px-5 py-2 text-sm font-semibold text-slate-950"
              >
                {saveMutation.isPending ? 'Saving...' : 'Save'}
              </button>
            </div>
          </div>
        </div>
      )}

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
        { name: 'jobTitle', label: 'Job Title', type: 'text', required: true },
        { name: 'companyName', label: 'Company Name', type: 'text' },
        {
          name: 'employmentType',
          label: 'Employment Type',
          type: 'text',
          placeholder: 'Full-time / Trainee',
        },
        { name: 'location', label: 'Location', type: 'text' },
        { name: 'startDate', label: 'Start Date', type: 'text', placeholder: 'e.g. Jan 2024' },
        { name: 'endDate', label: 'End Date', type: 'text', placeholder: 'Leave blank if current' },
        { name: 'isCurrent', label: 'Current Role', type: 'checkbox' },
        { name: 'summary', label: 'Summary', type: 'textarea' },
        { name: 'responsibilities', label: 'Responsibilities', type: 'list' },
        { name: 'technologies', label: 'Technologies', type: 'list' },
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
        { name: 'name', label: 'Skill Name', type: 'text', required: true },
        { name: 'category', label: 'Category', type: 'text', required: true },
        {
          name: 'proficiencyLabel',
          label: 'Proficiency Label (Optional)',
          type: 'text',
          placeholder: 'Hands-on / Working knowledge / Learning',
        },
        { name: 'yearsExperience', label: 'Years Experience (Optional)', type: 'number' },
        { name: 'description', label: 'Short Note (Optional)', type: 'textarea' },
      ]}
    />
  );
}

export function ProjectsManagerPage() {
  return (
    <ResourceManager
      title="Projects"
      description="Manage featured projects, live links, source code links, and verified highlights."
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
        { name: 'title', label: 'Project Title', type: 'text', required: true },
        {
          name: 'slug',
          label: 'URL Slug (kebab-case)',
          type: 'text',
          required: true,
          placeholder: 'selfaiseven',
        },
        { name: 'role', label: 'Your Role', type: 'text' },
        { name: 'shortDescription', label: 'Short Description', type: 'textarea' },
        { name: 'fullDescription', label: 'Full Description', type: 'textarea' },
        { name: 'technologies', label: 'Technologies', type: 'list' },
        { name: 'liveUrl', label: 'Live URL', type: 'text', placeholder: 'https://...' },
        {
          name: 'sourceCodeUrl',
          label: 'Source Code URL',
          type: 'text',
          placeholder: 'https://github.com/...',
        },
        { name: 'coverImageAssetId', label: 'Cover Image (Media Library)', type: 'select-asset' },
        { name: 'highlights', label: 'Highlights', type: 'list' },
        { name: 'featured', label: 'Featured Project', type: 'checkbox' },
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
        { name: 'institution', label: 'Institution', type: 'text', required: true },
        { name: 'qualification', label: 'Degree / Qualification', type: 'text', required: true },
        { name: 'fieldOfStudy', label: 'Field of Study', type: 'text' },
        { name: 'startDate', label: 'Start Date', type: 'text' },
        { name: 'endDate', label: 'End Date', type: 'text' },
        { name: 'details', label: 'Additional Details', type: 'textarea' },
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
        { name: 'name', label: 'Certification Name', type: 'text', required: true },
        { name: 'issuer', label: 'Issuer', type: 'text', required: true },
        { name: 'issueDate', label: 'Issue Date', type: 'text' },
        { name: 'expiryDate', label: 'Expiry Date (Optional)', type: 'text' },
        { name: 'credentialId', label: 'Credential ID (Optional)', type: 'text' },
        { name: 'credentialIdPublic', label: 'Show Credential ID Publicly', type: 'checkbox' },
        { name: 'credentialUrl', label: 'Verification URL', type: 'text' },
        { name: 'assetId', label: 'Certificate File (Media Library)', type: 'select-asset' },
      ]}
    />
  );
}
