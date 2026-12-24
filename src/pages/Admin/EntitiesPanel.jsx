import { useState, useEffect } from 'react';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Modal, Field, inputCls } from '../../components/ui/Modal';
import ImageUpload from '../../components/ui/ImageUpload';
import MediaAdjuster, { DEFAULT_LOGO_ADJUST, DEFAULT_BANNER_ADJUST, getMediaStyle } from '../../components/ui/MediaAdjuster';
import { entityApi, errMsg, resolveFileUrl } from '../../services/api';
import { PUBLIC_SITE_URL } from '../../utils/portal';
import {
  Building2,
  GraduationCap,
  Globe,
  Plus,
  Pencil,
  Trash2,
  BadgeCheck,
  CheckCircle2,
  XCircle,
  Search,
  RefreshCw,
  UserPlus,
  ShieldCheck,
  Users,
  Trophy,
  Clock,
  Power,
  ExternalLink,
} from 'lucide-react';

function EntityCardLogo({ entity, Icon }) {
  const [broken, setBroken] = useState(false);
  return (
    <div className="w-14 h-14 rounded-2xl border border-[var(--border)] bg-white dark:bg-zinc-900 flex items-center justify-center overflow-hidden shrink-0 p-1">
      {entity.logoUrl && !broken ? (
        <img
          src={resolveFileUrl(entity.logoUrl)}
          alt={entity.name}
          style={getMediaStyle(entity.logoAdjust, 'contain')}
          onError={() => setBroken(true)}
          className="w-full h-full"
        />
      ) : (
        <Icon className="w-6 h-6 text-[#6C63FF]" />
      )}
    </div>
  );
}

const EMPTY_FORM = {
  name: '',
  category: 'institute',
  logoUrl: '',
  bannerUrl: '',
  logoAdjust: { ...DEFAULT_LOGO_ADJUST },
  bannerAdjust: { ...DEFAULT_BANNER_ADJUST },
  description: '',
  tagline: 'Connect. Collaborate. Build Better Teams.',
  website: '',
  city: '',
  state: '',
  country: 'India',
  approvedDomains: '',
  registrationPolicy: 'open',
  studentIdRequired: false,
  isVerified: true,
  status: 'active',
  adminName: '',
  adminEmail: '',
  adminPassword: '',
};

const POLICY_BADGE = {
  open: 'bg-emerald-500/10 text-emerald-600 border-emerald-500/20',
  official_email_required: 'bg-blue-500/10 text-blue-600 border-blue-500/20',
  admin_approval_required: 'bg-amber-500/10 text-amber-600 border-amber-500/20',
};

const CATEGORY_ICON = {
  organization: Globe,
  institute: GraduationCap,
  company: Building2,
};

export default function EntitiesPanel() {
  const [subTab, setSubTab] = useState('entities'); // 'entities' | 'requests'
  const [entities, setEntities] = useState([]);
  const [requests, setRequests] = useState([]);
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState('');
  const [msg, setMsg] = useState('');

  const [catFilter, setCatFilter] = useState('all');
  const [search, setSearch] = useState('');

  // Create / Edit Entity Modal
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);

  // Assign Entity Admin Modal
  const [assignModalEntity, setAssignModalEntity] = useState(null);
  const [assignForm, setAssignForm] = useState({ name: '', email: '', password: '' });
  const [assignBusy, setAssignBusy] = useState(false);

  const flash = (text) => {
    setMsg(text);
    setTimeout(() => setMsg(''), 4000);
  };

  const loadAll = async () => {
    setLoading(true);
    setErr('');
    try {
      const [entList, reqList, statsData] = await Promise.all([
        entityApi.adminList(),
        entityApi.adminRequests(),
        entityApi.adminAnalytics(),
      ]);
      setEntities(Array.isArray(entList) ? entList : []);
      setRequests(Array.isArray(reqList) ? reqList : []);
      setAnalytics(statsData || null);
    } catch (e) {
      setErr(errMsg(e));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const openCreate = () => {
    setEditing(null);
    setForm(EMPTY_FORM);
    setFormOpen(true);
  };

  const openEdit = (entity) => {
    setEditing(entity);
    setForm({
      name: entity.name || '',
      category: entity.category || 'institute',
      logoUrl: entity.logoUrl || '',
      bannerUrl: entity.bannerUrl || '',
      logoAdjust: entity.logoAdjust || { ...DEFAULT_LOGO_ADJUST },
      bannerAdjust: entity.bannerAdjust || { ...DEFAULT_BANNER_ADJUST },
      description: entity.description || '',
      tagline: entity.tagline || 'Connect. Collaborate. Build Better Teams.',
      website: entity.website || '',
      city: entity.city || '',
      state: entity.state || '',
      country: entity.country || 'India',
      approvedDomains: (entity.approvedDomains || []).join(', '),
      registrationPolicy: entity.registrationPolicy || 'open',
      studentIdRequired: !!entity.studentIdRequired,
      isVerified: !!entity.isVerified,
      status: entity.status || 'active',
      adminName: '',
      adminEmail: '',
      adminPassword: '',
    });
    setFormOpen(true);
  };

  const handleSaveEntity = async (e) => {
    e.preventDefault();
    setSaving(true);
    setErr('');
    try {
      const payload = {
        name: form.name,
        category: form.category,
        logoUrl: form.logoUrl,
        bannerUrl: form.bannerUrl,
        logoAdjust: form.logoAdjust,
        bannerAdjust: form.bannerAdjust,
        description: form.description,
        tagline: form.tagline,
        website: form.website,
        city: form.city,
        state: form.state,
        country: form.country,
        approvedDomains: form.approvedDomains,
        registrationPolicy: form.registrationPolicy,
        studentIdRequired: form.studentIdRequired,
        isVerified: form.isVerified,
        status: form.status,
      };
      if (!editing && form.adminEmail && form.adminPassword) {
        payload.adminName = form.adminName;
        payload.adminEmail = form.adminEmail;
        payload.adminPassword = form.adminPassword;
      }

      if (editing) {
        await entityApi.update(editing._id, payload);
        flash(`Updated "${form.name}" successfully.`);
      } else {
        await entityApi.create(payload);
        flash(`Created entity "${form.name}" successfully.`);
      }
      setFormOpen(false);
      await loadAll();
    } catch (e) {
      setErr(errMsg(e));
    } finally {
      setSaving(false);
    }
  };

  const toggleVerify = async (entity) => {
    try {
      await entityApi.updateStatus(entity._id, { isVerified: !entity.isVerified });
      flash(`${entity.name} is now ${!entity.isVerified ? 'Verified' : 'Unverified'}.`);
      await loadAll();
    } catch (e) {
      setErr(errMsg(e));
    }
  };

  const toggleActive = async (entity) => {
    const nextStatus = entity.status === 'active' ? 'inactive' : 'active';
    try {
      await entityApi.updateStatus(entity._id, { status: nextStatus });
      flash(`${entity.name} marked as ${nextStatus}.`);
      await loadAll();
    } catch (e) {
      setErr(errMsg(e));
    }
  };

  const handleDelete = async (entity) => {
    if (!window.confirm(`Delete or deactivate "${entity.name}"?`)) return;
    try {
      const res = await entityApi.remove(entity._id);
      flash(res.message || 'Entity updated.');
      await loadAll();
    } catch (e) {
      setErr(errMsg(e));
    }
  };

  const handleAssignAdmin = async (e) => {
    e.preventDefault();
    if (!assignModalEntity) return;
    setAssignBusy(true);
    setErr('');
    try {
      const res = await entityApi.assignAdmin(assignModalEntity._id, assignForm);
      flash(res.message || 'Entity Admin assigned.');
      setAssignModalEntity(null);
      setAssignForm({ name: '', email: '', password: '' });
      await loadAll();
    } catch (e) {
      setErr(errMsg(e));
    } finally {
      setAssignBusy(false);
    }
  };

  const handleReviewRequest = async (reqItem, action) => {
    let rejectionReason = '';
    if (action === 'reject') {
      rejectionReason = window.prompt('Reason for rejecting this entity request:') || '';
    }
    try {
      const res = await entityApi.adminReviewRequest(reqItem._id, {
        action,
        rejectionReason,
        isVerified: true,
      });
      flash(res.message || `Request ${action}d.`);
      await loadAll();
    } catch (e) {
      setErr(errMsg(e));
    }
  };

  const filteredEntities = entities.filter((e) => {
    if (catFilter !== 'all' && e.category !== catFilter) return false;
    if (search.trim()) {
      const q = search.toLowerCase();
      return (
        (e.name || '').toLowerCase().includes(q) ||
        (e.city || '').toLowerCase().includes(q) ||
        (e.approvedDomains || []).some((d) => d.includes(q))
      );
    }
    return true;
  });

  const pendingRequestsCount = requests.filter((r) => r.status === 'pending').length;
  const totals = analytics?.totals || {};

  return (
    <div className="space-y-6">
      {/* KPI Bar */}
      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="p-4 flex items-center gap-3.5">
          <div className="w-10 h-10 rounded-xl bg-[#6C63FF]/10 text-[#6C63FF] flex items-center justify-center shrink-0">
            <Building2 className="w-5 h-5" />
          </div>
          <div>
            <div className="text-[11px] font-bold uppercase text-[var(--text-secondary)]">Total Entities</div>
            <div className="text-[20px] font-extrabold">{totals.entities ?? entities.length}</div>
            <div className="text-[11px] text-[var(--text-secondary)]">
              {totals.activeEntities ?? 0} active • {totals.verifiedEntities ?? 0} verified
            </div>
          </div>
        </Card>
        <Card className="p-4 flex items-center gap-3.5">
          <div className="w-10 h-10 rounded-xl bg-amber-500/10 text-amber-600 flex items-center justify-center shrink-0">
            <Clock className="w-5 h-5" />
          </div>
          <div>
            <div className="text-[11px] font-bold uppercase text-[var(--text-secondary)]">Onboarding Requests</div>
            <div className="text-[20px] font-extrabold">{pendingRequestsCount}</div>
            <div className="text-[11px] text-[var(--text-secondary)]">Awaiting Super Admin review</div>
          </div>
        </Card>
        <Card className="p-4 flex items-center gap-3.5">
          <div className="w-10 h-10 rounded-xl bg-emerald-500/10 text-emerald-600 flex items-center justify-center shrink-0">
            <Users className="w-5 h-5" />
          </div>
          <div>
            <div className="text-[11px] font-bold uppercase text-[var(--text-secondary)]">Tenant Users</div>
            <div className="text-[20px] font-extrabold">{totals.users ?? 0}</div>
            <div className="text-[11px] text-[var(--text-secondary)]">
              {totals.pendingUserApprovals ?? 0} pending approvals
            </div>
          </div>
        </Card>
        <Card className="p-4 flex items-center gap-3.5">
          <div className="w-10 h-10 rounded-xl bg-blue-500/10 text-blue-600 flex items-center justify-center shrink-0">
            <Trophy className="w-5 h-5" />
          </div>
          <div>
            <div className="text-[11px] font-bold uppercase text-[var(--text-secondary)]">Tenant Activity</div>
            <div className="text-[20px] font-extrabold">{totals.teams ?? 0} Teams</div>
            <div className="text-[11px] text-[var(--text-secondary)]">
              {totals.competitions ?? 0} competitions • {totals.submissions ?? 0} submissions
            </div>
          </div>
        </Card>
      </div>

      {/* Sub-navigation & Actions */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setSubTab('entities')}
            className={`px-4 py-2 rounded-full text-[13px] font-bold border transition cursor-pointer ${
              subTab === 'entities'
                ? 'bg-[var(--text-primary)] text-[var(--background)] border-transparent'
                : 'bg-[var(--card)] border-[var(--border)] text-[var(--text-secondary)]'
            }`}
          >
            All Entities ({entities.length})
          </button>
          <button
            type="button"
            onClick={() => setSubTab('requests')}
            className={`px-4 py-2 rounded-full text-[13px] font-bold border transition cursor-pointer flex items-center gap-1.5 ${
              subTab === 'requests'
                ? 'bg-[var(--text-primary)] text-[var(--background)] border-transparent'
                : 'bg-[var(--card)] border-[var(--border)] text-[var(--text-secondary)]'
            }`}
          >
            Entity Requests
            {pendingRequestsCount > 0 && (
              <span className="px-2 py-0.5 rounded-full bg-amber-500 text-white text-[10px] font-extrabold">
                {pendingRequestsCount}
              </span>
            )}
          </button>
        </div>

        <div className="flex items-center gap-2">
          <Button variant="ghost" onClick={loadAll}>
            <RefreshCw className="w-4 h-4" /> Refresh
          </Button>
          <Button variant="gradient" onClick={openCreate}>
            <Plus className="w-4 h-4" /> Add New Entity
          </Button>
        </div>
      </div>

      {msg && (
        <div className="p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-[13px] text-emerald-700 dark:text-emerald-300 font-semibold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" /> {msg}
        </div>
      )}
      {err && (
        <div className="p-3.5 rounded-xl bg-red-500/10 border border-red-500/20 text-[13px] text-red-600">
          {err}
        </div>
      )}

      {/* TAB 1: ENTITIES DIRECTORY */}
      {subTab === 'entities' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-3">
            <div className="relative flex-1 min-w-[240px]">
              <Search className="w-4 h-4 text-[var(--text-secondary)] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search entity name, city, or domain..."
                className="w-full pl-9 pr-4 py-2.5 rounded-xl border border-[var(--border)] bg-[var(--card)] text-[13px] outline-none"
              />
            </div>
            <div className="flex gap-1.5">
              {['all', 'organization', 'institute', 'company'].map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setCatFilter(c)}
                  className={`px-3 py-2 rounded-xl text-[12px] font-semibold capitalize border cursor-pointer ${
                    catFilter === c
                      ? 'bg-[#6C63FF] text-white border-[#6C63FF]'
                      : 'bg-[var(--card)] border-[var(--border)] text-[var(--text-secondary)]'
                  }`}
                >
                  {c}
                </button>
              ))}
            </div>
          </div>

          <div className="grid md:grid-cols-2 gap-4">
            {filteredEntities.map((entity) => {
              const Icon = CATEGORY_ICON[entity.category] || Building2;
              return (
                <Card key={entity._id} className="p-5 space-y-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3.5 min-w-0">
                      <EntityCardLogo entity={entity} Icon={Icon} />
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <h3 className="font-extrabold text-[16px] truncate">{entity.name}</h3>
                          {entity.isVerified && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/10 text-emerald-600">
                              <BadgeCheck className="w-3 h-3" /> Verified
                            </span>
                          )}
                        </div>
                        <div className="text-[12px] text-[var(--text-secondary)] capitalize">
                          {entity.category} • {[entity.city, entity.country].filter(Boolean).join(', ') || 'Global'}
                        </div>
                        <div className="text-[11px] text-[var(--text-secondary)]">
                          Slug: <code>/entity/{entity.slug}</code>
                        </div>
                      </div>
                    </div>

                    <span
                      className={`px-2.5 py-0.5 rounded-full text-[10.5px] font-bold uppercase ${
                        entity.status === 'active'
                          ? 'bg-emerald-500/15 text-emerald-600'
                          : 'bg-red-500/15 text-red-600'
                      }`}
                    >
                      {entity.status}
                    </span>
                  </div>

                  <div className="flex flex-wrap gap-2 text-[11px]">
                    <span className={`px-2.5 py-0.5 rounded-full border font-semibold ${POLICY_BADGE[entity.registrationPolicy] || ''}`}>
                      Policy: {entity.registrationPolicy?.replace(/_/g, ' ')}
                    </span>
                    {entity.approvedDomains?.length > 0 && (
                      <span className="px-2.5 py-0.5 rounded-full bg-[var(--surface)] border border-[var(--border)] font-medium">
                        Domains: {entity.approvedDomains.join(', ')}
                      </span>
                    )}
                    {entity.adminUser && (
                      <span className="px-2.5 py-0.5 rounded-full bg-[#6C63FF]/10 text-[#6C63FF] font-semibold">
                        Admin: {entity.adminUser.email}
                      </span>
                    )}
                  </div>

                  <div className="grid grid-cols-4 gap-2 p-3 rounded-xl bg-[var(--surface)] border border-[var(--border)] text-center text-[11px]">
                    <div>
                      <div className="font-extrabold text-[14px]">{entity.stats?.usersCount || 0}</div>
                      <div className="text-[var(--text-secondary)]">Users</div>
                    </div>
                    <div>
                      <div className="font-extrabold text-[14px]">{entity.stats?.teamsCount || 0}</div>
                      <div className="text-[var(--text-secondary)]">Teams</div>
                    </div>
                    <div>
                      <div className="font-extrabold text-[14px]">{entity.stats?.competitionsCount || 0}</div>
                      <div className="text-[var(--text-secondary)]">Competitions</div>
                    </div>
                    <div>
                      <div className="font-extrabold text-[14px]">{entity.stats?.submissionsCount || 0}</div>
                      <div className="text-[var(--text-secondary)]">Submissions</div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => openEdit(entity)}
                      className="px-3 py-1.5 rounded-xl border border-[var(--border)] hover:bg-[var(--surface)] text-[11.5px] font-bold flex items-center gap-1 cursor-pointer"
                    >
                      <Pencil className="w-3.5 h-3.5" /> Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => toggleVerify(entity)}
                      className="px-3 py-1.5 rounded-xl border border-[var(--border)] hover:bg-[var(--surface)] text-[11.5px] font-bold flex items-center gap-1 cursor-pointer"
                    >
                      <BadgeCheck className="w-3.5 h-3.5 text-emerald-600" />
                      {entity.isVerified ? 'Unverify' : 'Verify'}
                    </button>
                    <button
                      type="button"
                      onClick={() => toggleActive(entity)}
                      className="px-3 py-1.5 rounded-xl border border-[var(--border)] hover:bg-[var(--surface)] text-[11.5px] font-bold flex items-center gap-1 cursor-pointer"
                    >
                      <Power className="w-3.5 h-3.5 text-amber-600" />
                      {entity.status === 'active' ? 'Deactivate' : 'Activate'}
                    </button>
                    <a
                      href={`${PUBLIC_SITE_URL}/entity/${entity.slug}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-3 py-1.5 rounded-xl border border-[var(--border)] hover:bg-[var(--surface)] text-[11.5px] font-bold flex items-center gap-1"
                      title="Open public entity welcome page"
                    >
                      <ExternalLink className="w-3.5 h-3.5" /> Portal
                    </a>
                    <button
                      type="button"
                      onClick={() => setAssignModalEntity(entity)}
                      className="px-3 py-1.5 rounded-xl bg-[#6C63FF]/10 text-[#6C63FF] hover:bg-[#6C63FF]/20 text-[11.5px] font-bold flex items-center gap-1 cursor-pointer"
                    >
                      <UserPlus className="w-3.5 h-3.5" /> Entity Admin
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(entity)}
                      className="ml-auto px-2.5 py-1.5 rounded-xl text-red-500 hover:bg-red-500/10 text-[11.5px] font-bold cursor-pointer"
                      title="Delete or Deactivate"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </Card>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 2: ENTITY ONBOARDING REQUESTS */}
      {subTab === 'requests' && (
        <div className="space-y-3">
          {requests.length === 0 ? (
            <Card className="p-10 text-center text-[13px] text-[var(--text-secondary)]">
              No entity onboarding requests submitted yet.
            </Card>
          ) : (
            requests.map((r) => (
              <Card key={r._id} className="p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-extrabold text-[16px]">{r.name}</span>
                    <span className="px-2.5 py-0.5 rounded-full text-[10.5px] font-bold uppercase bg-[var(--surface)] border border-[var(--border)]">
                      {r.category}
                    </span>
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-[10.5px] font-bold uppercase ${
                        r.status === 'approved'
                          ? 'bg-emerald-500/15 text-emerald-600'
                          : r.status === 'rejected'
                          ? 'bg-red-500/15 text-red-600'
                          : 'bg-amber-500/15 text-amber-600'
                      }`}
                    >
                      {r.status}
                    </span>
                  </div>
                  <div className="text-[12.5px] text-[var(--text-secondary)]">
                    Requested by <strong>{r.requesterName}</strong> ({r.requesterEmail}) • {r.requesterRole}
                    {r.city ? ` • ${r.city}` : ''}
                    {r.officialDomain ? ` • Domain: @${r.officialDomain}` : ''}
                  </div>
                  {r.reason && <p className="text-[12px] text-[var(--text-secondary)]">{r.reason}</p>}
                </div>

                {r.status === 'pending' && (
                  <div className="flex items-center gap-2 shrink-0">
                    <Button variant="gradient" onClick={() => handleReviewRequest(r, 'approve')}>
                      <CheckCircle2 className="w-4 h-4" /> Approve &amp; Publish
                    </Button>
                    <Button variant="ghost" onClick={() => handleReviewRequest(r, 'reject')}>
                      <XCircle className="w-4 h-4 text-red-500" /> Reject
                    </Button>
                  </div>
                )}
              </Card>
            ))
          )}
        </div>
      )}

      {/* CREATE / EDIT ENTITY MODAL */}
      <Modal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title={editing ? `Edit Entity: ${editing.name}` : 'Create New Tenant Entity'}
        subtitle="Configure entity category, logo, approved email domains, and registration policy."
        wide
      >
        <form onSubmit={handleSaveEntity} className="space-y-4 max-h-[75vh] overflow-y-auto pr-1">
          <div className="grid sm:grid-cols-2 gap-3">
            <Field label="Entity Name *" required>
              <input
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="e.g. MIT Academy of Engineering"
                className={inputCls}
              />
            </Field>
            <Field label="Category *" required>
              <select
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
                className={inputCls}
              >
                <option value="organization">Organization</option>
                <option value="institute">Institute</option>
                <option value="company">Company</option>
              </select>
            </Field>
          </div>

          <ImageUpload
            label="Entity Logo"
            hint="Upload institution, company, or organization logo (JPG, PNG, WEBP, max 5 MB)."
            aspectRatio="avatar"
            value={form.logoUrl}
            onChange={(url) => setForm((prev) => ({ ...prev, logoUrl: url }))}
            onUpload={async (file, onProgress) => {
              const fd = new FormData();
              fd.append('logo', file);
              const res = await entityApi.uploadLogo(fd, onProgress);
              return res.logoUrl || res.url;
            }}
            onRemove={() => setForm((prev) => ({ ...prev, logoUrl: '', logoAdjust: { ...DEFAULT_LOGO_ADJUST } }))}
          />
          {form.logoUrl && (
            <MediaAdjuster
              src={form.logoUrl}
              variant="logo"
              value={form.logoAdjust}
              onChange={(logoAdjust) => setForm((prev) => ({ ...prev, logoAdjust }))}
            />
          )}

          <ImageUpload
            label="Entity Welcome Banner (Optional)"
            hint="Wide cover image shown at the top of the entity's dedicated Welcome page (JPG, PNG, WEBP, max 5 MB)."
            aspectRatio="banner"
            value={form.bannerUrl}
            onChange={(url) => setForm((prev) => ({ ...prev, bannerUrl: url }))}
            onUpload={async (file, onProgress) => {
              const fd = new FormData();
              fd.append('banner', file);
              const res = await entityApi.uploadBanner(fd, onProgress);
              return res.bannerUrl || res.url;
            }}
            onRemove={() => setForm((prev) => ({ ...prev, bannerUrl: '', bannerAdjust: { ...DEFAULT_BANNER_ADJUST } }))}
          />
          {form.bannerUrl && (
            <MediaAdjuster
              src={form.bannerUrl}
              variant="banner"
              value={form.bannerAdjust}
              onChange={(bannerAdjust) => setForm((prev) => ({ ...prev, bannerAdjust }))}
            />
          )}

          <div className="grid sm:grid-cols-2 gap-3">
            <Field label="Approved Email Domains (comma-separated)">
              <input
                value={form.approvedDomains}
                onChange={(e) => setForm({ ...form, approvedDomains: e.target.value })}
                placeholder="mitaoe.ac.in, mitpune.edu"
                className={inputCls}
              />
            </Field>
            <Field label="Registration Access Policy">
              <select
                value={form.registrationPolicy}
                onChange={(e) => setForm({ ...form, registrationPolicy: e.target.value })}
                className={inputCls}
              >
                <option value="open">Open Registration (Official Email Optional)</option>
                <option value="official_email_required">Official Email + OTP Required</option>
                <option value="admin_approval_required">Entity Admin Approval Required</option>
              </select>
            </Field>
          </div>

          <div className="grid sm:grid-cols-3 gap-3">
            <Field label="City">
              <input value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} className={inputCls} />
            </Field>
            <Field label="State">
              <input value={form.state} onChange={(e) => setForm({ ...form, state: e.target.value })} className={inputCls} />
            </Field>
            <Field label="Website">
              <input value={form.website} onChange={(e) => setForm({ ...form, website: e.target.value })} placeholder="https://..." className={inputCls} />
            </Field>
          </div>

          <Field label="Welcome Tagline">
            <input
              value={form.tagline}
              onChange={(e) => setForm({ ...form, tagline: e.target.value })}
              className={inputCls}
            />
          </Field>

          <Field label="Description">
            <textarea
              rows={2}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              className={inputCls}
            />
          </Field>

          <div className="flex flex-wrap gap-5 pt-1 text-[13px]">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={form.isVerified}
                onChange={(e) => setForm({ ...form, isVerified: e.target.checked })}
              />
              <span className="font-semibold">Mark as Verified Entity</span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={form.studentIdRequired}
                onChange={(e) => setForm({ ...form, studentIdRequired: e.target.checked })}
              />
              <span className="font-semibold">Require Student ID / PRN (Institutes)</span>
            </label>
          </div>

          {!editing && (
            <div className="p-4 rounded-2xl bg-[var(--surface)] border border-[var(--border)] space-y-3">
              <div className="text-[11px] font-bold uppercase tracking-wider text-[#6C63FF] flex items-center gap-1.5">
                <ShieldCheck className="w-3.5 h-3.5" /> Initial Entity Administrator (Optional)
              </div>
              <div className="grid sm:grid-cols-3 gap-2.5">
                <input
                  placeholder="Admin Name"
                  value={form.adminName}
                  onChange={(e) => setForm({ ...form, adminName: e.target.value })}
                  className={inputCls}
                />
                <input
                  type="email"
                  placeholder="Admin Email"
                  value={form.adminEmail}
                  onChange={(e) => setForm({ ...form, adminEmail: e.target.value })}
                  className={inputCls}
                />
                <input
                  type="password"
                  placeholder="Admin Password"
                  value={form.adminPassword}
                  onChange={(e) => setForm({ ...form, adminPassword: e.target.value })}
                  className={inputCls}
                />
              </div>
            </div>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="ghost" onClick={() => setFormOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="gradient" disabled={saving}>
              {saving ? 'Saving...' : editing ? 'Save Entity Changes' : 'Create Entity'}
            </Button>
          </div>
        </form>
      </Modal>

      {/* ASSIGN ENTITY ADMIN MODAL */}
      <Modal
        open={!!assignModalEntity}
        onClose={() => setAssignModalEntity(null)}
        title={`Create / Assign Entity Admin`}
        subtitle={assignModalEntity ? `Scoped strictly to ${assignModalEntity.name}` : ''}
      >
        <form onSubmit={handleAssignAdmin} className="space-y-3">
          <Field label="Admin Full Name *" required>
            <input
              required
              value={assignForm.name}
              onChange={(e) => setAssignForm({ ...assignForm, name: e.target.value })}
              placeholder="e.g. Dr. Ramesh Kulkarni"
              className={inputCls}
            />
          </Field>
          <Field label="Admin Login Email *" required>
            <input
              required
              type="email"
              value={assignForm.email}
              onChange={(e) => setAssignForm({ ...assignForm, email: e.target.value })}
              placeholder="admin@entity.ac.in"
              className={inputCls}
            />
          </Field>
          <Field label="Password *" required>
            <input
              required
              type="password"
              value={assignForm.password}
              onChange={(e) => setAssignForm({ ...assignForm, password: e.target.value })}
              placeholder="Min 6 chars"
              className={inputCls}
            />
          </Field>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="ghost" onClick={() => setAssignModalEntity(null)}>
              Cancel
            </Button>
            <Button type="submit" variant="gradient" disabled={assignBusy}>
              {assignBusy ? 'Assigning...' : 'Create & Assign Admin'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
