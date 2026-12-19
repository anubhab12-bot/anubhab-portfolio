import type {
  AccentTheme,
  AssetCategory,
  AssetVisibility,
  ContactMessageStatus,
  SectionConfigDto,
} from '@portfolio/shared-types';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowDown, ArrowUp, Eye, EyeOff, Save, ShieldCheck, Trash2, Upload } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { ApiClientError, apiRequest, setCsrfToken } from '../../shared/api/http-client';
import { ConfirmDialog } from '../../shared/components/ui-primitives';

interface AdminAsset {
  id: string;
  displayName: string;
  mimeType: string;
  sizeBytes: number;
  altText: string;
  visibility: AssetVisibility;
  category: AssetCategory;
  previewUrl: string;
  publicUrl: string | null;
}

export function MediaLibraryPage() {
  const qc = useQueryClient();
  const [file, setFile] = useState<File | null>(null);
  const [category, setCategory] = useState<AssetCategory>('project');
  const [visibility, setVisibility] = useState<AssetVisibility>('private');
  const [altText, setAltText] = useState('');
  const [msg, setMsg] = useState<string | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);

  const assetsQuery = useQuery({
    queryKey: ['admin-assets'],
    queryFn: () => apiRequest<{ data: AdminAsset[] }>('/admin/assets'),
  });

  const uploadMutation = useMutation({
    mutationFn: async () => {
      if (!file) throw new Error('Choose a file first.');
      const fd = new FormData();
      fd.append('file', file);
      fd.append('category', category);
      fd.append('visibility', visibility);
      fd.append('altText', altText);
      return apiRequest('/admin/assets/upload', { method: 'POST', body: fd, isFormData: true });
    },
    onSuccess: () => {
      setFile(null);
      setAltText('');
      setMsg('Asset uploaded and validated.');
      void qc.invalidateQueries({ queryKey: ['admin-assets'] });
      void qc.invalidateQueries({ queryKey: ['admin-overview'] });
    },
    onError: (err) => setMsg(err instanceof Error ? err.message : 'Upload failed.'),
  });

  const toggleVis = useMutation({
    mutationFn: (asset: AdminAsset) =>
      apiRequest(`/admin/assets/${asset.id}`, {
        method: 'PATCH',
        body: { visibility: asset.visibility === 'public' ? 'private' : 'public' },
      }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['admin-assets'] });
      void qc.invalidateQueries({ queryKey: ['public-portfolio'] });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => apiRequest(`/admin/assets/${id}`, { method: 'DELETE' }),
    onSuccess: () => {
      setDeleteId(null);
      void qc.invalidateQueries({ queryKey: ['admin-assets'] });
      void qc.invalidateQueries({ queryKey: ['admin-overview'] });
    },
  });

  const assets = assetsQuery.data?.data ?? [];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-white">Media Library</h1>
        <p className="mt-1 text-sm text-slate-400">
          Upload JPG, PNG, WebP images or PDF resumes. Files stay private until toggled public.
        </p>
      </div>

      {msg && (
        <div className="rounded-lg border border-accent/30 bg-accent-soft px-4 py-2 text-sm text-accent">
          {msg}
        </div>
      )}

      <div className="grid gap-4 rounded-2xl border border-white/8 bg-surface p-6 sm:grid-cols-2 lg:grid-cols-5">
        <input
          type="file"
          accept=".jpg,.jpeg,.png,.webp,.pdf"
          onChange={(e) => setFile(e.target.files?.[0] ?? null)}
          className="text-xs text-slate-300 lg:col-span-2"
        />
        <select
          value={category}
          onChange={(e) => setCategory(e.target.value as AssetCategory)}
          className="rounded-lg border border-white/10 bg-canvas px-3 py-2 text-xs text-white"
        >
          <option value="project">Project Image</option>
          <option value="avatar">Profile Photo</option>
          <option value="hero">Hero Image</option>
          <option value="certificate">Certificate</option>
          <option value="resume">Resume PDF</option>
          <option value="og">Social OG Image</option>
        </select>
        <select
          value={visibility}
          onChange={(e) => setVisibility(e.target.value as AssetVisibility)}
          className="rounded-lg border border-white/10 bg-canvas px-3 py-2 text-xs text-white"
        >
          <option value="private">Private</option>
          <option value="public">Public</option>
        </select>
        <button
          type="button"
          disabled={!file || uploadMutation.isPending}
          onClick={() => uploadMutation.mutate()}
          className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-accent px-4 py-2 text-xs font-semibold text-slate-950 disabled:opacity-50"
        >
          <Upload className="h-3.5 w-3.5" />
          Upload
        </button>
        <input
          value={altText}
          onChange={(e) => setAltText(e.target.value)}
          placeholder="Descriptive alt text (accessibility)"
          className="rounded-lg border border-white/10 bg-canvas px-3 py-2 text-xs text-white sm:col-span-2 lg:col-span-5"
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {assets.map((asset) => (
          <div
            key={asset.id}
            className="overflow-hidden rounded-xl border border-white/8 bg-surface"
          >
            {asset.mimeType.startsWith('image/') ? (
              <img
                src={`/api/v1/admin/assets/${asset.id}/download`}
                alt={asset.altText || asset.displayName}
                className="h-36 w-full object-cover"
              />
            ) : (
              <div className="flex h-36 items-center justify-center bg-canvas font-mono text-xs text-slate-400">
                PDF · {(asset.sizeBytes / 1024).toFixed(1)} KB
              </div>
            )}
            <div className="space-y-3 p-4">
              <div>
                <p className="truncate text-sm font-medium text-white">{asset.displayName}</p>
                <p className="font-mono text-[10px] uppercase text-slate-400">
                  {asset.category} · {(asset.sizeBytes / 1024).toFixed(1)} KB
                </p>
              </div>
              <div className="flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => toggleVis.mutate(asset)}
                  className={`inline-flex items-center gap-1 rounded-md border px-2 py-1 text-[11px] ${
                    asset.visibility === 'public'
                      ? 'border-emerald-500/30 bg-emerald-500/15 text-emerald-300'
                      : 'border-white/10 text-slate-400'
                  }`}
                >
                  {asset.visibility === 'public' ? (
                    <Eye className="h-3 w-3" />
                  ) : (
                    <EyeOff className="h-3 w-3" />
                  )}
                  {asset.visibility}
                </button>
                <button
                  type="button"
                  onClick={() => setDeleteId(asset.id)}
                  className="rounded p-1.5 text-red-300 hover:bg-red-500/10"
                  aria-label="Delete asset"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          </div>
        ))}
        {assets.length === 0 && (
          <p className="text-sm text-slate-400">No media files uploaded yet.</p>
        )}
      </div>

      <ConfirmDialog
        open={Boolean(deleteId)}
        title="Delete Asset?"
        message="This permanently removes the file from storage. Ensure it is not referenced by a published item."
        confirmLabel="Delete"
        danger
        onConfirm={() => deleteId && deleteMutation.mutate(deleteId)}
        onCancel={() => setDeleteId(null)}
      />
    </div>
  );
}

interface SiteSettingsAdmin {
  siteTitle: string;
  metaDescription: string;
  canonicalBaseUrl: string;
  ogImageAssetId: string | null;
  accentTheme: AccentTheme;
  sections: SectionConfigDto[];
  footerText: string;
  contactFormEnabled: boolean;
}

export function SiteSettingsPage() {
  const qc = useQueryClient();
  const [form, setForm] = useState<SiteSettingsAdmin | null>(null);
  const [msg, setMsg] = useState<string | null>(null);

  const query = useQuery({
    queryKey: ['admin-site-settings'],
    queryFn: () => apiRequest<{ data: SiteSettingsAdmin }>('/admin/site-settings'),
  });

  useEffect(() => {
    if (query.data?.data) {
      setForm(query.data.data);
    }
  }, [query.data]);

  const save = useMutation({
    mutationFn: () => {
      if (!form) throw new Error('Settings not loaded.');
      return apiRequest('/admin/site-settings', {
        method: 'PUT',
        body: {
          siteTitle: form.siteTitle,
          metaDescription: form.metaDescription,
          canonicalBaseUrl: form.canonicalBaseUrl,
          ogImageAssetId: form.ogImageAssetId || null,
          accentTheme: form.accentTheme,
          sections: form.sections.map((s, idx) => ({
            key: s.key,
            label: s.label,
            visible: Boolean(s.visible),
            sortOrder: idx,
          })),
          footerText: form.footerText,
          contactFormEnabled: Boolean(form.contactFormEnabled),
        },
      });
    },
    onSuccess: () => {
      setMsg('Site settings saved.');
      void qc.invalidateQueries({ queryKey: ['admin-site-settings'] });
      void qc.invalidateQueries({ queryKey: ['public-portfolio'] });
    },
    onError: (err) => setMsg(err instanceof Error ? err.message : 'Failed to save.'),
  });

  if (!form) return <p className="text-sm text-slate-400">Loading settings...</p>;

  const moveSection = (index: number, delta: number) => {
    const target = index + delta;
    if (target < 0 || target >= form.sections.length) return;
    const copy = [...form.sections];
    const [moved] = copy.splice(index, 1);
    copy.splice(target, 0, moved);
    setForm({
      ...form,
      sections: copy.map((s, i) => ({ ...s, sortOrder: i })),
    });
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-white">Site Settings</h1>
        <p className="mt-1 text-sm text-slate-400">
          Control SEO defaults, accent theme, section order/visibility, and visitor contact form.
        </p>
      </div>

      {msg && (
        <div className="rounded-lg border border-accent/30 bg-accent-soft px-4 py-2 text-sm text-accent">
          {msg}
        </div>
      )}

      <div className="space-y-5 rounded-2xl border border-white/8 bg-surface p-6">
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-300">Site Title</label>
            <input
              value={form.siteTitle}
              onChange={(e) => setForm({ ...form, siteTitle: e.target.value })}
              className="w-full rounded-lg border border-white/10 bg-canvas px-3 py-2 text-sm text-white"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-300">Accent Theme</label>
            <select
              value={form.accentTheme}
              onChange={(e) => setForm({ ...form, accentTheme: e.target.value as AccentTheme })}
              className="w-full rounded-lg border border-white/10 bg-canvas px-3 py-2 text-sm text-white"
            >
              <option value="cyan">Cyan</option>
              <option value="blue">Electric Blue</option>
              <option value="violet">Violet</option>
              <option value="emerald">Emerald</option>
            </select>
          </div>
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-slate-300">Meta Description</label>
          <textarea
            rows={2}
            value={form.metaDescription}
            onChange={(e) => setForm({ ...form, metaDescription: e.target.value })}
            className="w-full rounded-lg border border-white/10 bg-canvas px-3 py-2 text-sm text-white"
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-300">Footer Text</label>
            <input
              value={form.footerText}
              onChange={(e) => setForm({ ...form, footerText: e.target.value })}
              className="w-full rounded-lg border border-white/10 bg-canvas px-3 py-2 text-sm text-white"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-300">
              Canonical Base URL (Optional)
            </label>
            <input
              value={form.canonicalBaseUrl}
              onChange={(e) => setForm({ ...form, canonicalBaseUrl: e.target.value })}
              placeholder="https://yourdomain.com"
              className="w-full rounded-lg border border-white/10 bg-canvas px-3 py-2 text-sm text-white"
            />
          </div>
        </div>

        <label className="flex items-center gap-3 text-sm text-slate-200">
          <input
            type="checkbox"
            checked={form.contactFormEnabled}
            onChange={(e) => setForm({ ...form, contactFormEnabled: e.target.checked })}
            className="h-4 w-4 rounded accent-cyan-400"
          />
          Enable public visitor contact form (messages go to Contact Inbox only)
        </label>

        <div className="border-t border-white/8 pt-5">
          <h2 className="mb-3 text-sm font-semibold text-white">Section Order & Visibility</h2>
          <div className="space-y-2">
            {form.sections.map((sec, idx) => (
              <div
                key={sec.key}
                className="flex items-center justify-between rounded-lg border border-white/8 bg-canvas px-4 py-2.5"
              >
                <div className="flex items-center gap-3">
                  <input
                    type="checkbox"
                    checked={sec.visible}
                    onChange={(e) => {
                      const next = [...form.sections];
                      next[idx] = { ...sec, visible: e.target.checked };
                      setForm({ ...form, sections: next });
                    }}
                  />
                  <span className="text-sm font-medium text-white">{sec.label}</span>
                  <span className="font-mono text-[10px] text-slate-500">{sec.key}</span>
                </div>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => moveSection(idx, -1)}
                    disabled={idx === 0}
                    className="rounded p-1 text-slate-400 hover:bg-white/5 hover:text-white disabled:opacity-30"
                    aria-label={`Move ${sec.label} up`}
                  >
                    <ArrowUp className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => moveSection(idx, 1)}
                    disabled={idx === form.sections.length - 1}
                    className="rounded p-1 text-slate-400 hover:bg-white/5 hover:text-white disabled:opacity-30"
                    aria-label={`Move ${sec.label} down`}
                  >
                    <ArrowDown className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="flex justify-end pt-2">
          <button
            type="button"
            disabled={save.isPending}
            onClick={() => save.mutate()}
            className="inline-flex items-center gap-2 rounded-lg bg-accent px-5 py-2 text-sm font-semibold text-slate-950"
          >
            <Save className="h-4 w-4" />
            Save Settings
          </button>
        </div>
      </div>
    </div>
  );
}

interface ContactMsg {
  id: string;
  senderName: string;
  senderEmail: string;
  message: string;
  status: ContactMessageStatus;
  createdAt: string;
}

export function ContactInboxPage() {
  const qc = useQueryClient();
  const query = useQuery({
    queryKey: ['admin-messages'],
    queryFn: () => apiRequest<{ data: ContactMsg[] }>('/admin/contact-messages'),
  });

  const updateStatus = useMutation({
    mutationFn: ({ id, status }: { id: string; status: ContactMessageStatus }) =>
      apiRequest(`/admin/contact-messages/${id}/status`, { method: 'PATCH', body: { status } }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['admin-messages'] });
      void qc.invalidateQueries({ queryKey: ['admin-overview'] });
    },
  });

  const remove = useMutation({
    mutationFn: (id: string) => apiRequest(`/admin/contact-messages/${id}`, { method: 'DELETE' }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['admin-messages'] });
      void qc.invalidateQueries({ queryKey: ['admin-overview'] });
    },
  });

  const messages = query.data?.data ?? [];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-white">Contact Inbox</h1>
        <p className="mt-1 text-sm text-slate-400">
          Read-only visitor submissions. Contact messages can never alter portfolio content.
        </p>
      </div>
      {messages.length === 0 ? (
        <p className="text-sm text-slate-400">No messages received yet.</p>
      ) : (
        <div className="space-y-3">
          {messages.map((m) => (
            <div key={m.id} className="rounded-xl border border-white/8 bg-surface p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="font-medium text-white">{m.senderName}</span>
                  <span className="ml-2 text-xs text-accent">{m.senderEmail}</span>
                </div>
                <span className="font-mono text-[11px] text-slate-500">
                  {new Date(m.createdAt).toLocaleString()}
                </span>
              </div>
              <p className="mt-3 whitespace-pre-line text-sm text-slate-300">{m.message}</p>
              <div className="mt-4 flex items-center gap-3 text-xs">
                <button
                  type="button"
                  onClick={() =>
                    updateStatus.mutate({
                      id: m.id,
                      status: m.status === 'unread' ? 'read' : 'archived',
                    })
                  }
                  className="rounded border border-white/10 px-2.5 py-1 text-slate-200 hover:bg-white/5"
                >
                  {m.status === 'unread' ? 'Mark Read' : 'Archive'}
                </button>
                <button
                  type="button"
                  onClick={() => remove.mutate(m.id)}
                  className="rounded px-2.5 py-1 text-red-300 hover:bg-red-500/10"
                >
                  Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

interface AuditEntry {
  id: string;
  action: string;
  entityType: string;
  entityId: string | null;
  summary: string;
  ipPrefix: string | null;
  createdAt: string;
}

export function AuditLogPage() {
  const query = useQuery({
    queryKey: ['admin-audit-logs'],
    queryFn: () => apiRequest<{ data: AuditEntry[] }>('/admin/audit-logs?limit=50'),
  });
  const logs = query.data?.data ?? [];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-white">Audit Log</h1>
        <p className="mt-1 text-sm text-slate-400">
          Append-only redacted record of authentication and content management actions.
        </p>
      </div>
      <div className="overflow-x-auto rounded-2xl border border-white/8 bg-surface">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-white/8 bg-canvas/50 text-slate-400">
            <tr>
              <th className="px-4 py-3 font-medium">Action</th>
              <th className="px-4 py-3 font-medium">Entity</th>
              <th className="px-4 py-3 font-medium">Summary</th>
              <th className="px-4 py-3 font-medium">Timestamp</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/5">
            {logs.map((entry) => (
              <tr key={entry.id}>
                <td className="px-4 py-3 font-mono text-[11px] text-accent">{entry.action}</td>
                <td className="px-4 py-3 text-slate-300">{entry.entityType}</td>
                <td className="px-4 py-3 text-slate-200">{entry.summary}</td>
                <td className="px-4 py-3 font-mono text-[11px] text-slate-500">
                  {new Date(entry.createdAt).toLocaleString()}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {logs.length === 0 && <p className="p-6 text-sm text-slate-400">No entries yet.</p>}
      </div>
    </div>
  );
}

export function SecuritySettingsPage() {
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [msg, setMsg] = useState<string | null>(null);
  const [isError, setIsError] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setMsg(null);
    setIsError(false);
    try {
      const res = await apiRequest<{ data: { csrfToken: string } }>('/admin/auth/change-password', {
        method: 'POST',
        body: { currentPassword, newPassword },
      });
      setCsrfToken(res.data.csrfToken);
      setCurrentPassword('');
      setNewPassword('');
      setMsg('Password updated. All previous sessions have been revoked.');
    } catch (err) {
      setIsError(true);
      setMsg(err instanceof ApiClientError ? err.message : 'Unable to change password.');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-white">Account Security</h1>
        <p className="mt-1 text-sm text-slate-400">
          Passwords are hashed with Argon2id. Updating your password rotates your session and
          revokes all other sessions.
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="max-w-lg space-y-4 rounded-2xl border border-white/8 bg-surface p-6"
      >
        <div className="flex items-center gap-2 text-sm font-semibold text-white">
          <ShieldCheck className="h-4 w-4 text-accent" />
          Change Owner Password
        </div>
        {msg && (
          <div
            className={`rounded-lg border px-3 py-2 text-xs ${
              isError
                ? 'border-red-500/30 bg-red-500/10 text-red-200'
                : 'border-emerald-500/30 bg-emerald-500/10 text-emerald-200'
            }`}
          >
            {msg}
          </div>
        )}
        <div>
          <label className="mb-1 block text-xs text-slate-300">Current Password</label>
          <input
            type="password"
            value={currentPassword}
            onChange={(e) => setCurrentPassword(e.target.value)}
            required
            className="w-full rounded-lg border border-white/10 bg-canvas px-3 py-2 text-sm text-white"
          />
        </div>
        <div>
          <label className="mb-1 block text-xs text-slate-300">New Password (min 12 chars)</label>
          <input
            type="password"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            minLength={12}
            required
            className="w-full rounded-lg border border-white/10 bg-canvas px-3 py-2 text-sm text-white"
          />
        </div>
        <button
          type="submit"
          className="rounded-lg bg-accent px-5 py-2 text-sm font-semibold text-slate-950"
        >
          Update Password
        </button>
      </form>
    </div>
  );
}
