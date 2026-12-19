import type { PublicationStatus } from '@portfolio/shared-types';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Eye, EyeOff, Plus, Save, Trash2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { apiRequest } from '../../shared/api/http-client';
import { RichTextEditor } from '../../shared/components/RichTextEditor';
import { ChipListInput } from '../../shared/components/StructuredInputs';
import { ConfirmDialog, StatusBadge } from '../../shared/components/ui-primitives';
import { useUnsavedChangesWarning } from '../../shared/hooks/use-environment';

interface ProfileFormState {
  fullName: string;
  displayName: string;
  headline: string;
  professionalSummary: string;
  location: string;
  locationPublic: boolean;
  email: string;
  emailPublic: boolean;
  phone: string;
  phonePublic: boolean;
  availabilityText: string;
  availabilityPublic: boolean;
  profilePhotoAssetId: string | null;
  heroAssetId: string | null;
  resumeAssetId: string | null;
  socialLinks: Array<{
    platform: string;
    label: string;
    url: string;
    isPublic: boolean;
    sortOrder: number;
  }>;
  engineeringInterests: Array<{
    title: string;
    description: string;
    tags: string[];
    isPublic: boolean;
  }>;
}

const EMPTY_PROFILE: ProfileFormState = {
  fullName: '',
  displayName: '',
  headline: '',
  professionalSummary: '',
  location: '',
  locationPublic: true,
  email: '',
  emailPublic: false,
  phone: '',
  phonePublic: false,
  availabilityText: '',
  availabilityPublic: false,
  profilePhotoAssetId: null,
  heroAssetId: null,
  resumeAssetId: null,
  socialLinks: [],
  engineeringInterests: [],
};

interface AdminAssetOption {
  id: string;
  displayName: string;
  category: string;
  visibility: string;
}

function VisibilityToggle({
  isPublic,
  onToggle,
  label,
}: {
  isPublic: boolean;
  onToggle: () => void;
  label: string;
}) {
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-label={`Toggle ${label} visibility`}
      className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-[11px] font-medium transition ${
        isPublic
          ? 'border-emerald-500/30 bg-emerald-500/15 text-emerald-300'
          : 'border-white/10 bg-canvas text-slate-400 hover:text-white'
      }`}
    >
      {isPublic ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
      {isPublic ? 'Public' : 'Private'}
    </button>
  );
}

export function ProfileEditorPage() {
  const queryClient = useQueryClient();
  const [form, setForm] = useState<ProfileFormState>(EMPTY_PROFILE);
  const [status, setStatus] = useState<PublicationStatus | 'empty'>('empty');
  const [dirty, setDirty] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [confirmPublish, setConfirmPublish] = useState(false);

  useUnsavedChangesWarning(dirty);

  const profileQuery = useQuery({
    queryKey: ['admin-profile'],
    queryFn: () =>
      apiRequest<{ data: (ProfileFormState & { status: PublicationStatus }) | null }>(
        '/admin/profile',
      ),
  });

  const assetsQuery = useQuery({
    queryKey: ['admin-assets'],
    queryFn: () => apiRequest<{ data: AdminAssetOption[] }>('/admin/assets'),
  });

  useEffect(() => {
    if (profileQuery.data?.data) {
      const p = profileQuery.data.data;
      setForm({
        fullName: p.fullName ?? '',
        displayName: p.displayName ?? '',
        headline: p.headline ?? '',
        professionalSummary: p.professionalSummary ?? '',
        location: p.location ?? '',
        locationPublic: Boolean(p.locationPublic),
        email: p.email ?? '',
        emailPublic: Boolean(p.emailPublic),
        phone: p.phone ?? '',
        phonePublic: Boolean(p.phonePublic),
        availabilityText: p.availabilityText ?? '',
        availabilityPublic: Boolean(p.availabilityPublic),
        profilePhotoAssetId: p.profilePhotoAssetId ?? null,
        heroAssetId: p.heroAssetId ?? null,
        resumeAssetId: p.resumeAssetId ?? null,
        socialLinks: p.socialLinks ?? [],
        engineeringInterests: p.engineeringInterests ?? [],
      });
      setStatus(p.status);
      setDirty(false);
    }
  }, [profileQuery.data]);

  const saveMutation = useMutation({
    mutationFn: () =>
      apiRequest<{ data: { status: PublicationStatus } }>('/admin/profile', {
        method: 'PUT',
        body: form,
      }),
    onSuccess: (res) => {
      setStatus(res.data.status);
      setDirty(false);
      setFeedback('Profile saved.');
      void queryClient.invalidateQueries({ queryKey: ['admin-profile'] });
      void queryClient.invalidateQueries({ queryKey: ['public-portfolio'] });
    },
    onError: (err) => setFeedback(err instanceof Error ? err.message : 'Save failed.'),
  });

  const publishMutation = useMutation({
    mutationFn: (action: 'publish' | 'unpublish') =>
      apiRequest<{ data: { status: PublicationStatus } }>(`/admin/profile/${action}`, {
        method: 'PATCH',
      }),
    onSuccess: (res) => {
      setStatus(res.data.status);
      setConfirmPublish(false);
      setFeedback(`Profile ${res.data.status === 'published' ? 'published' : 'moved to draft'}.`);
      void queryClient.invalidateQueries({ queryKey: ['admin-profile'] });
      void queryClient.invalidateQueries({ queryKey: ['public-portfolio'] });
      void queryClient.invalidateQueries({ queryKey: ['admin-overview'] });
    },
  });

  const patch = <K extends keyof ProfileFormState>(key: K, value: ProfileFormState[K]) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    setDirty(true);
    setFeedback(null);
  };

  const assets = assetsQuery.data?.data ?? [];
  const imageAssets = assets.filter((a) => a.category !== 'resume');
  const resumeAssets = assets.filter((a) => a.category === 'resume');

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-white">Profile & About</h1>
          <p className="mt-1 text-sm text-slate-400">
            Fields marked Private are stripped server-side from all public API responses.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <StatusBadge status={status} />
          {dirty && <span className="text-xs text-amber-300">Unsaved changes</span>}
        </div>
      </div>

      {feedback && (
        <div className="rounded-lg border border-accent/30 bg-accent-soft px-4 py-2.5 text-sm text-accent">
          {feedback}
        </div>
      )}

      <div className="space-y-6 rounded-2xl border border-white/8 bg-surface p-6">
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-300">Full Name</label>
            <input
              value={form.fullName}
              onChange={(e) => patch('fullName', e.target.value)}
              className="w-full rounded-lg border border-white/10 bg-canvas px-3 py-2 text-sm text-white"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-300">
              Display Name (Nav)
            </label>
            <input
              value={form.displayName}
              onChange={(e) => patch('displayName', e.target.value)}
              className="w-full rounded-lg border border-white/10 bg-canvas px-3 py-2 text-sm text-white"
            />
          </div>
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-slate-300">Headline</label>
          <input
            value={form.headline}
            onChange={(e) => patch('headline', e.target.value)}
            className="w-full rounded-lg border border-white/10 bg-canvas px-3 py-2 text-sm text-white"
          />
        </div>

        <RichTextEditor
          label="Professional Summary (About)"
          value={form.professionalSummary}
          onChange={(val) => patch('professionalSummary', val)}
          maxLength={4000}
          placeholder="Introduce your background, backend/architecture strengths, and engineering focus..."
          helperText="Supports rich formatting (**bold**, bullet lists, headings, links) with live preview."
        />

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <div className="mb-1 flex items-center justify-between">
              <label className="text-xs font-medium text-slate-300">Location</label>
              <VisibilityToggle
                label="location"
                isPublic={form.locationPublic}
                onToggle={() => patch('locationPublic', !form.locationPublic)}
              />
            </div>
            <input
              value={form.location}
              onChange={(e) => patch('location', e.target.value)}
              className="w-full rounded-lg border border-white/10 bg-canvas px-3 py-2 text-sm text-white"
            />
          </div>

          <div>
            <div className="mb-1 flex items-center justify-between">
              <label className="text-xs font-medium text-slate-300">Availability Banner</label>
              <VisibilityToggle
                label="availability"
                isPublic={form.availabilityPublic}
                onToggle={() => patch('availabilityPublic', !form.availabilityPublic)}
              />
            </div>
            <input
              value={form.availabilityText}
              onChange={(e) => patch('availabilityText', e.target.value)}
              placeholder="e.g. Open to architecture roles"
              className="w-full rounded-lg border border-white/10 bg-canvas px-3 py-2 text-sm text-white"
            />
          </div>

          <div>
            <div className="mb-1 flex items-center justify-between">
              <label className="text-xs font-medium text-slate-300">Professional Email</label>
              <VisibilityToggle
                label="email"
                isPublic={form.emailPublic}
                onToggle={() => patch('emailPublic', !form.emailPublic)}
              />
            </div>
            <input
              type="email"
              value={form.email}
              onChange={(e) => patch('email', e.target.value)}
              className="w-full rounded-lg border border-white/10 bg-canvas px-3 py-2 text-sm text-white"
            />
          </div>

          <div>
            <div className="mb-1 flex items-center justify-between">
              <label className="text-xs font-medium text-slate-300">Phone</label>
              <VisibilityToggle
                label="phone"
                isPublic={form.phonePublic}
                onToggle={() => patch('phonePublic', !form.phonePublic)}
              />
            </div>
            <input
              value={form.phone}
              onChange={(e) => patch('phone', e.target.value)}
              className="w-full rounded-lg border border-white/10 bg-canvas px-3 py-2 text-sm text-white"
            />
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-300">Profile Photo</label>
            <select
              value={form.profilePhotoAssetId ?? ''}
              onChange={(e) => patch('profilePhotoAssetId', e.target.value || null)}
              className="w-full rounded-lg border border-white/10 bg-canvas px-3 py-2 text-sm text-white"
            >
              <option value="">None</option>
              {imageAssets.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.displayName} ({a.visibility})
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-300">
              Hero Image (Optional)
            </label>
            <select
              value={form.heroAssetId ?? ''}
              onChange={(e) => patch('heroAssetId', e.target.value || null)}
              className="w-full rounded-lg border border-white/10 bg-canvas px-3 py-2 text-sm text-white"
            >
              <option value="">Default 3D Orbital / Glass</option>
              {imageAssets.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.displayName} ({a.visibility})
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-300">
              Published Resume (PDF)
            </label>
            <select
              value={form.resumeAssetId ?? ''}
              onChange={(e) => patch('resumeAssetId', e.target.value || null)}
              className="w-full rounded-lg border border-white/10 bg-canvas px-3 py-2 text-sm text-white"
            >
              <option value="">None</option>
              {resumeAssets.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.displayName} ({a.visibility})
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="border-t border-white/8 pt-5">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-sm font-semibold text-white">Engineering Interests</h2>
            <button
              type="button"
              onClick={() =>
                patch('engineeringInterests', [
                  ...form.engineeringInterests,
                  { title: '', description: '', tags: [], isPublic: true },
                ])
              }
              className="inline-flex items-center gap-1 rounded-lg border border-white/10 px-2.5 py-1 text-xs text-slate-200 hover:bg-white/5"
            >
              <Plus className="h-3.5 w-3.5" /> Add Interest
            </button>
          </div>
          <div className="space-y-4">
            {form.engineeringInterests.map((item, idx) => (
              <div
                key={idx}
                className="space-y-3 rounded-xl border border-white/8 bg-[#07090d] p-4"
              >
                <div className="flex flex-wrap items-center gap-2">
                  <input
                    value={item.title}
                    onChange={(e) => {
                      const next = [...form.engineeringInterests];
                      next[idx] = { ...item, title: e.target.value };
                      patch('engineeringInterests', next);
                    }}
                    placeholder="Interest title (e.g. System Design & Architecture)"
                    className="min-w-[200px] flex-1 rounded-lg border border-white/10 bg-surface px-3 py-1.5 text-sm text-white"
                  />
                  <VisibilityToggle
                    label={`interest-${idx}`}
                    isPublic={item.isPublic}
                    onToggle={() => {
                      const next = [...form.engineeringInterests];
                      next[idx] = { ...item, isPublic: !item.isPublic };
                      patch('engineeringInterests', next);
                    }}
                  />
                  <button
                    type="button"
                    onClick={() =>
                      patch(
                        'engineeringInterests',
                        form.engineeringInterests.filter((_, i) => i !== idx),
                      )
                    }
                    className="rounded-lg p-1.5 text-red-300 hover:bg-red-500/10"
                    aria-label="Remove engineering interest"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
                <textarea
                  rows={2}
                  value={item.description}
                  onChange={(e) => {
                    const next = [...form.engineeringInterests];
                    next[idx] = { ...item, description: e.target.value };
                    patch('engineeringInterests', next);
                  }}
                  placeholder="Short description..."
                  className="w-full rounded-lg border border-white/10 bg-surface px-3 py-2 text-xs text-white"
                />
                <ChipListInput
                  label="Tags"
                  values={item.tags}
                  onChange={(nextTags) => {
                    const next = [...form.engineeringInterests];
                    next[idx] = { ...item, tags: nextTags };
                    patch('engineeringInterests', next);
                  }}
                  placeholder="Add tag and press Enter..."
                />
              </div>
            ))}
          </div>
        </div>

        <div className="border-t border-white/8 pt-5">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-sm font-semibold text-white">Social Links</h2>
            <button
              type="button"
              onClick={() =>
                patch('socialLinks', [
                  ...form.socialLinks,
                  {
                    platform: 'GitHub',
                    label: 'GitHub',
                    url: 'https://',
                    isPublic: false,
                    sortOrder: form.socialLinks.length,
                  },
                ])
              }
              className="inline-flex items-center gap-1 rounded-lg border border-white/10 px-2.5 py-1 text-xs text-slate-200 hover:bg-white/5"
            >
              <Plus className="h-3.5 w-3.5" /> Add Link
            </button>
          </div>
          <div className="space-y-2">
            {form.socialLinks.map((link, idx) => (
              <div key={idx} className="flex flex-wrap items-center gap-2">
                <input
                  value={link.platform}
                  onChange={(e) => {
                    const next = [...form.socialLinks];
                    next[idx] = { ...link, platform: e.target.value };
                    patch('socialLinks', next);
                  }}
                  placeholder="Platform"
                  className="w-28 rounded-lg border border-white/10 bg-canvas px-2.5 py-1.5 text-xs text-white"
                />
                <input
                  value={link.label}
                  onChange={(e) => {
                    const next = [...form.socialLinks];
                    next[idx] = { ...link, label: e.target.value };
                    patch('socialLinks', next);
                  }}
                  placeholder="Label"
                  className="w-32 rounded-lg border border-white/10 bg-canvas px-2.5 py-1.5 text-xs text-white"
                />
                <input
                  value={link.url}
                  onChange={(e) => {
                    const next = [...form.socialLinks];
                    next[idx] = { ...link, url: e.target.value };
                    patch('socialLinks', next);
                  }}
                  placeholder="https://..."
                  className="min-w-[200px] flex-1 rounded-lg border border-white/10 bg-canvas px-2.5 py-1.5 text-xs text-white"
                />
                <VisibilityToggle
                  label={`link-${idx}`}
                  isPublic={link.isPublic}
                  onToggle={() => {
                    const next = [...form.socialLinks];
                    next[idx] = { ...link, isPublic: !link.isPublic };
                    patch('socialLinks', next);
                  }}
                />
                <button
                  type="button"
                  onClick={() =>
                    patch(
                      'socialLinks',
                      form.socialLinks.filter((_, i) => i !== idx),
                    )
                  }
                  className="rounded-lg p-1.5 text-red-300 hover:bg-red-500/10"
                  aria-label="Remove social link"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-end gap-3 border-t border-white/8 pt-5">
          <button
            type="button"
            disabled={saveMutation.isPending}
            onClick={() => saveMutation.mutate()}
            className="inline-flex items-center gap-2 rounded-lg border border-white/15 px-4 py-2 text-sm font-medium text-white hover:bg-white/5"
          >
            <Save className="h-4 w-4" />
            {saveMutation.isPending ? 'Saving...' : 'Save Changes'}
          </button>
          {status === 'published' ? (
            <button
              type="button"
              onClick={() => publishMutation.mutate('unpublish')}
              className="rounded-lg border border-amber-500/30 bg-amber-500/10 px-4 py-2 text-sm font-medium text-amber-200 hover:bg-amber-500/20"
            >
              Unpublish to Draft
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmPublish(true)}
              disabled={status === 'empty' || dirty}
              className="rounded-lg bg-accent px-4 py-2 text-sm font-semibold text-slate-950 disabled:opacity-50"
            >
              Publish Profile
            </button>
          )}
        </div>
      </div>

      <ConfirmDialog
        open={confirmPublish}
        title="Publish Profile?"
        message="This will make your profile visible on the public portfolio. Fields toggled as Private (email, phone, etc.) remain hidden."
        confirmLabel="Publish Now"
        onConfirm={() => publishMutation.mutate('publish')}
        onCancel={() => setConfirmPublish(false)}
      />
    </div>
  );
}
