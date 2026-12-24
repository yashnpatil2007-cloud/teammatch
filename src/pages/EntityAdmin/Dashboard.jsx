import { useState, useEffect } from 'react';
import { useLocation, Link } from 'react-router-dom';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Avatar } from '../../components/ui/Avatar';
import { Field, inputCls } from '../../components/ui/Modal';
import ImageUpload from '../../components/ui/ImageUpload';
import MediaAdjuster, { DEFAULT_LOGO_ADJUST, DEFAULT_BANNER_ADJUST, getMediaStyle } from '../../components/ui/MediaAdjuster';
import UserProfileModal from '../../components/ui/UserProfileModal';
import { entityAdminApi, errMsg, resolveFileUrl } from '../../services/api';
import { downloadCsv } from '../../utils/exportCsv';
import { PUBLIC_SITE_URL } from '../../utils/portal';
import {
  Download,
  Building2,
  Users,
  CheckCircle2,
  XCircle,
  Clock,
  ShieldCheck,
  Settings,
  Trophy,
  FileCheck,
  BadgeCheck,
  RefreshCw,
  ExternalLink,
  Search,
  LayoutDashboard,
  UserCheck,
} from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts';

const tabFromPath = (path) => {
  const seg = path.split('/').filter(Boolean).pop();
  return ['approvals', 'users', 'settings'].includes(seg) ? seg : 'overview';
};

export default function EntityAdminDashboard() {
  const { pathname } = useLocation();
  const tab = tabFromPath(pathname);

  const [overview, setOverview] = useState(null);
  const [users, setUsers] = useState([]);
  const [settingsForm, setSettingsForm] = useState({
    logoUrl: '',
    bannerUrl: '',
    logoAdjust: { ...DEFAULT_LOGO_ADJUST },
    bannerAdjust: { ...DEFAULT_BANNER_ADJUST },
    tagline: '',
    description: '',
    website: '',
    registrationPolicy: 'open',
    studentIdRequired: false,
    maxTeamSize: 5,
    allowTeamCreation: true,
  });
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('all');
  const [loading, setLoading] = useState(true);
  const [savingSettings, setSavingSettings] = useState(false);
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');
  const [selectedProfileUserId, setSelectedProfileUserId] = useState(null);
  const [logoBroken, setLogoBroken] = useState(false);

  const flash = (text) => {
    setMsg(text);
    setTimeout(() => setMsg(''), 4000);
  };

  const load = async () => {
    setLoading(true);
    setErr('');
    try {
      const [ov, usrList, setData] = await Promise.all([
        entityAdminApi.overview(),
        entityAdminApi.users(),
        entityAdminApi.getSettings(),
      ]);
      setOverview(ov);
      setLogoBroken(false);
      setUsers(Array.isArray(usrList) ? usrList : []);
      setSettingsForm({
        logoUrl: setData.logoUrl || '',
        bannerUrl: setData.bannerUrl || '',
        logoAdjust: setData.logoAdjust || { ...DEFAULT_LOGO_ADJUST },
        bannerAdjust: setData.bannerAdjust || { ...DEFAULT_BANNER_ADJUST },
        tagline: setData.tagline || '',
        description: setData.description || '',
        website: setData.website || '',
        registrationPolicy: setData.registrationPolicy || 'open',
        studentIdRequired: !!setData.studentIdRequired,
        maxTeamSize: setData.settings?.maxTeamSize || 5,
        allowTeamCreation: setData.settings?.allowTeamCreation !== false,
      });
    } catch (e) {
      setErr(errMsg(e));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleApproval = async (userObj, action) => {
    let reason = '';
    if (action === 'reject') {
      reason = window.prompt(`Reason for declining ${userObj.name}'s registration:`) || '';
    }
    try {
      const res = await entityAdminApi.approveUser(userObj._id, { action, reason });
      flash(res.message);
      await load();
    } catch (e) {
      setErr(errMsg(e));
    }
  };

  const handleRoleChange = async (userObj, role) => {
    try {
      await entityAdminApi.updateRole(userObj._id, role);
      flash(`Updated ${userObj.name}'s role to ${role}.`);
      await load();
    } catch (e) {
      setErr(errMsg(e));
    }
  };

  const handleStatusToggle = async (userObj) => {
    const next = userObj.accountStatus === 'active' ? 'suspended' : 'active';
    try {
      await entityAdminApi.updateStatus(userObj._id, { accountStatus: next });
      flash(`${userObj.name} account set to ${next}.`);
      await load();
    } catch (e) {
      setErr(errMsg(e));
    }
  };

  const handleSaveSettings = async (e) => {
    e.preventDefault();
    setSavingSettings(true);
    setErr('');
    try {
      const res = await entityAdminApi.updateSettings({
        logoUrl: settingsForm.logoUrl,
        bannerUrl: settingsForm.bannerUrl,
        logoAdjust: settingsForm.logoAdjust,
        bannerAdjust: settingsForm.bannerAdjust,
        tagline: settingsForm.tagline,
        description: settingsForm.description,
        website: settingsForm.website,
        registrationPolicy: settingsForm.registrationPolicy,
        studentIdRequired: settingsForm.studentIdRequired,
        settings: {
          maxTeamSize: Number(settingsForm.maxTeamSize) || 5,
          allowTeamCreation: settingsForm.allowTeamCreation,
        },
      });
      flash(res.message || 'Entity settings updated!');
      await load();
    } catch (e) {
      setErr(errMsg(e));
    } finally {
      setSavingSettings(false);
    }
  };

  const entity = overview?.entity || {};
  const totals = overview?.totals || {};
  const pendingUsers = users.filter((u) => u.registrationApprovalStatus === 'pending');

  const filteredUsers = users.filter((u) => {
    if (roleFilter !== 'all' && u.role !== roleFilter) return false;
    if (search.trim()) {
      const q = search.toLowerCase();
      return (
        (u.name || '').toLowerCase().includes(q) ||
        (u.email || '').toLowerCase().includes(q) ||
        (u.officialEmail || '').toLowerCase().includes(q)
      );
    }
    return true;
  });

  const skillData = (overview?.topSkills || []).map((s) => ({
    name: s.name,
    count: s.count,
  }));

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="w-12 h-12 rounded-2xl border border-[var(--border)] bg-white dark:bg-zinc-900 flex items-center justify-center overflow-hidden shrink-0 p-1">
            {entity.logoUrl && !logoBroken ? (
              <img
                src={resolveFileUrl(entity.logoUrl)}
                alt={entity.name}
                style={getMediaStyle(entity.logoAdjust, 'contain')}
                onError={() => setLogoBroken(true)}
                className="w-full h-full"
              />
            ) : (
              <Building2 className="w-6 h-6 text-[#6C63FF]" />
            )}
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-[22px] sm:text-[25px] font-extrabold">
                {entity.name || 'Entity Admin Console'}
              </h1>
              {entity.isVerified && (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10.5px] font-bold bg-emerald-500/10 text-emerald-600">
                  <BadgeCheck className="w-3.5 h-3.5" /> Verified {entity.category}
                </span>
              )}
            </div>
            <p className="text-[12.5px] text-[var(--text-secondary)]">
              Private multi-tenant administrator portal • Strictly isolated to your entity
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {entity.slug && (
            <a
              href={`${PUBLIC_SITE_URL}/entity/${entity.slug}`}
              target="_blank"
              rel="noopener noreferrer"
              className="px-3.5 py-2 rounded-full border border-[var(--border)] bg-[var(--card)] text-[12px] font-semibold flex items-center gap-1.5 hover:bg-[var(--surface)]"
            >
              Public Portal <ExternalLink className="w-3.5 h-3.5" />
            </a>
          )}
          <Button variant="ghost" onClick={load}>
            <RefreshCw className="w-4 h-4" /> Refresh
          </Button>
        </div>
      </div>

      {msg && (
        <div className="p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-[13px] text-emerald-700 font-semibold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4" /> {msg}
        </div>
      )}
      {err && (
        <div className="p-3.5 rounded-xl bg-red-500/10 border border-red-500/20 text-[13px] text-red-600">
          {err}
        </div>
      )}

      {/* TAB: OVERVIEW */}
      {tab === 'overview' && (
        <div className="space-y-6">
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <Card className="p-5 flex items-center gap-3.5">
              <div className="w-11 h-11 rounded-xl bg-[#6C63FF]/10 text-[#6C63FF] flex items-center justify-center shrink-0">
                <Users className="w-5 h-5" />
              </div>
              <div>
                <div className="text-[11px] font-bold uppercase text-[var(--text-secondary)]">Entity Users</div>
                <div className="text-[22px] font-extrabold">{totals.users || 0}</div>
                <div className="text-[11px] text-[var(--text-secondary)]">
                  {totals.officialEmailVerified || 0} official email verified
                </div>
              </div>
            </Card>
            <Card className="p-5 flex items-center gap-3.5">
              <div className="w-11 h-11 rounded-xl bg-amber-500/10 text-amber-600 flex items-center justify-center shrink-0">
                <Clock className="w-5 h-5" />
              </div>
              <div>
                <div className="text-[11px] font-bold uppercase text-[var(--text-secondary)]">Pending Approvals</div>
                <div className="text-[22px] font-extrabold">{totals.pendingApprovals || 0}</div>
                <div className="text-[11px] text-[var(--text-secondary)]">Registration queue</div>
              </div>
            </Card>
            <Card className="p-5 flex items-center gap-3.5">
              <div className="w-11 h-11 rounded-xl bg-emerald-500/10 text-emerald-600 flex items-center justify-center shrink-0">
                <Trophy className="w-5 h-5" />
              </div>
              <div>
                <div className="text-[11px] font-bold uppercase text-[var(--text-secondary)]">Teams &amp; Events</div>
                <div className="text-[22px] font-extrabold">{totals.teams || 0} Teams</div>
                <div className="text-[11px] text-[var(--text-secondary)]">
                  {totals.competitions || 0} competitions • {totals.problems || 0} problems
                </div>
              </div>
            </Card>
            <Card className="p-5 flex items-center gap-3.5">
              <div className="w-11 h-11 rounded-xl bg-blue-500/10 text-blue-600 flex items-center justify-center shrink-0">
                <FileCheck className="w-5 h-5" />
              </div>
              <div>
                <div className="text-[11px] font-bold uppercase text-[var(--text-secondary)]">Submissions</div>
                <div className="text-[22px] font-extrabold">{totals.submissions || 0}</div>
                <div className="text-[11px] text-[var(--text-secondary)]">
                  {totals.approvedSubmissions || 0} approved projects
                </div>
              </div>
            </Card>
          </div>

          <div className="grid lg:grid-cols-2 gap-6">
            <Card className="p-6">
              <h3 className="font-bold text-[15px] mb-4">Top Verified Skills in {entity.name}</h3>
              {skillData.length > 0 ? (
                <div className="h-[220px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={skillData}>
                      <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                      <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                      <Tooltip />
                      <Bar dataKey="count" fill="#6C63FF" radius={[6, 6, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              ) : (
                <div className="py-12 text-center text-[13px] text-[var(--text-secondary)]">
                  No skill analytics available yet for this entity.
                </div>
              )}
            </Card>

            <Card className="p-6">
              <h3 className="font-bold text-[15px] mb-4">Recent Entity Activity &amp; Security Audit</h3>
              <div className="space-y-2.5 max-h-[220px] overflow-y-auto pr-1">
                {(overview?.auditLogs || []).length === 0 ? (
                  <div className="py-10 text-center text-[13px] text-[var(--text-secondary)]">
                    No recent audit activity recorded yet.
                  </div>
                ) : (
                  overview.auditLogs.map((log) => (
                    <div key={log._id} className="p-3 rounded-xl bg-[var(--surface)] border border-[var(--border)] text-[12px]">
                      <div className="flex items-center justify-between font-semibold">
                        <span className="text-[#6C63FF]">{log.action}</span>
                        <span className="text-[10.5px] text-[var(--text-secondary)]">
                          {new Date(log.createdAt).toLocaleString()}
                        </span>
                      </div>
                      <div className="text-[var(--text-secondary)] mt-0.5">{log.details}</div>
                    </div>
                  ))
                )}
              </div>
            </Card>
          </div>
        </div>
      )}

      {/* TAB: PENDING APPROVALS */}
      {tab === 'approvals' && (
        <div className="space-y-4">
          {pendingUsers.length === 0 ? (
            <Card className="p-10 text-center space-y-2">
              <CheckCircle2 className="w-10 h-10 text-emerald-500 mx-auto" />
              <div className="font-bold text-[16px]">All caught up!</div>
              <p className="text-[13px] text-[var(--text-secondary)]">
                No pending member registrations require approval right now.
              </p>
            </Card>
          ) : (
            pendingUsers.map((u) => (
              <Card key={u._id} className="p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="flex items-start gap-3.5">
                  <Avatar user={u} size="md" />
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-bold text-[15px]">{u.name}</span>
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase bg-[#6C63FF]/10 text-[#6C63FF]">
                        {u.role}
                      </span>
                      {u.officialEmailVerified && (
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/15 text-emerald-600">
                          Official Email Verified
                        </span>
                      )}
                    </div>
                    <div className="text-[12px] text-[var(--text-secondary)]">
                      Personal: {u.email} {u.mobile ? `• ${u.mobile}` : ''}
                      {u.officialEmail ? ` • Official: ${u.officialEmail}` : ''}
                    </div>
                    {u.entityProfile && (
                      <div className="text-[11.5px] text-[var(--text-secondary)]">
                        {[
                          u.entityProfile.department,
                          u.entityProfile.course,
                          u.entityProfile.studyYear,
                          u.entityProfile.studentId ? `ID: ${u.entityProfile.studentId}` : '',
                          u.entityProfile.designation,
                        ]
                          .filter(Boolean)
                          .join(' • ')}
                      </div>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <Button variant="gradient" onClick={() => handleApproval(u, 'approve')}>
                    <CheckCircle2 className="w-4 h-4" /> Approve
                  </Button>
                  <Button variant="ghost" onClick={() => handleApproval(u, 'reject')}>
                    <XCircle className="w-4 h-4 text-red-500" /> Reject
                  </Button>
                </div>
              </Card>
            ))
          )}
        </div>
      )}

      {/* TAB: ENTITY USERS */}
      {tab === 'users' && (
        <Card className="p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="relative flex-1 min-w-[220px]">
              <Search className="w-4 h-4 text-[var(--text-secondary)] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search entity members by name or email..."
                className="w-full pl-9 pr-4 py-2.5 rounded-xl border border-[var(--border)] bg-[var(--background)] text-[13px] outline-none"
              />
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              {['all', 'member', 'leader', 'organizer', 'entity_admin'].map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => setRoleFilter(r)}
                  className={`px-3 py-1.5 rounded-xl text-[11.5px] font-semibold border cursor-pointer capitalize ${
                    roleFilter === r
                      ? 'bg-[#6C63FF] text-white border-[#6C63FF]'
                      : 'bg-[var(--surface)] border-[var(--border)] text-[var(--text-secondary)]'
                  }`}
                >
                  {r.replace('_', ' ')}
                </button>
              ))}
              <button
                type="button"
                onClick={() => {
                  const rows = filteredUsers.map((u) => [
                    u.name || '',
                    u.email || '',
                    u.officialEmail || '',
                    u.officialEmailVerified ? 'Verified' : 'No',
                    u.role || '',
                    u.accountStatus || 'active',
                    u.registrationApprovalStatus || 'approved',
                    u.entityProfile?.department || u.branch || '',
                    (u.skills || []).map((s) => s.name || s).join('; '),
                    u.reliabilityScore ?? '',
                  ]);
                  downloadCsv(
                    `${(entity.slug || 'entity')}-users.csv`,
                    ['Name', 'Personal Email', 'Official Email', 'Official Verified', 'Role', 'Account Status', 'Approval', 'Department', 'Skills', 'Reliability Score'],
                    rows
                  );
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-[11.5px] font-bold border border-emerald-500/30 bg-emerald-500/10 text-emerald-700 hover:bg-emerald-500/15 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" /> Export CSV
              </button>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-[13px]">
              <thead className="text-[11px] uppercase tracking-wider text-[var(--text-secondary)] border-b border-[var(--border)]">
                <tr>
                  <th className="text-left py-3">User</th>
                  <th className="text-left">Official Verification</th>
                  <th>Approval</th>
                  <th>Role</th>
                  <th>Status</th>
                  <th className="text-right">Action</th>
                </tr>
              </thead>
              <tbody>
                {filteredUsers.map((u) => (
                  <tr key={u._id} className="border-b border-[var(--border)] hover:bg-[var(--surface)]/50">
                    <td className="py-3">
                      <button
                        type="button"
                        onClick={() => setSelectedProfileUserId(u._id)}
                        className="flex items-center gap-2.5 text-left hover:text-[#6C63FF] cursor-pointer"
                      >
                        <Avatar user={u} size="sm" />
                        <div>
                          <div className="font-bold">{u.name}</div>
                          <div className="text-[11px] text-[var(--text-secondary)]">{u.email}</div>
                        </div>
                      </button>
                    </td>
                    <td className="text-[12px]">
                      {u.officialEmail ? (
                        <div>
                          <div>{u.officialEmail}</div>
                          <span className={`text-[10.5px] font-bold ${u.officialEmailVerified ? 'text-emerald-600' : 'text-amber-600'}`}>
                            {u.officialEmailVerified ? 'OTP Verified ✓' : 'Unverified'}
                          </span>
                        </div>
                      ) : (
                        <span className="text-[var(--text-secondary)] text-[11px]">Personal email only</span>
                      )}
                    </td>
                    <td className="text-center">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10.5px] font-bold uppercase ${
                          u.registrationApprovalStatus === 'approved'
                            ? 'bg-emerald-500/15 text-emerald-600'
                            : u.registrationApprovalStatus === 'pending'
                            ? 'bg-amber-500/15 text-amber-600'
                            : 'bg-red-500/15 text-red-600'
                        }`}
                      >
                        {u.registrationApprovalStatus || 'approved'}
                      </span>
                    </td>
                    <td className="text-center">
                      <select
                        value={u.role}
                        onChange={(e) => handleRoleChange(u, e.target.value)}
                        className="px-2.5 py-1 rounded-lg border border-[var(--border)] bg-[var(--card)] text-[12px] font-semibold"
                      >
                        <option value="member">Member</option>
                        <option value="leader">Leader</option>
                        <option value="organizer">Organizer</option>
                        <option value="entity_admin">Entity Admin</option>
                      </select>
                    </td>
                    <td className="text-center">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10.5px] font-bold ${
                          u.accountStatus === 'active'
                            ? 'bg-emerald-500/15 text-emerald-600'
                            : 'bg-red-500/15 text-red-600'
                        }`}
                      >
                        {u.accountStatus || 'active'}
                      </span>
                    </td>
                    <td className="text-right">
                      <button
                        type="button"
                        onClick={() => handleStatusToggle(u)}
                        className="px-3 py-1 rounded-lg border border-[var(--border)] text-[11px] font-bold hover:bg-[var(--surface)] cursor-pointer"
                      >
                        {u.accountStatus === 'active' ? 'Suspend' : 'Activate'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {/* TAB: ENTITY SETTINGS */}
      {tab === 'settings' && (
        <Card className="p-6 max-w-2xl">
          <h3 className="font-extrabold text-[17px] mb-1">Permitted Entity Settings</h3>
          <p className="text-[12.5px] text-[var(--text-secondary)] mb-5">
            Configure onboarding rules and workspace branding for <strong>{entity.name}</strong>. Verified domains and platform status are governed by TeamMatch Super Admin.
          </p>

          <form onSubmit={handleSaveSettings} className="space-y-5">
            {/* Branding: Logo & Banner Direct Device Upload */}
            <div className="p-4 rounded-2xl border border-[var(--border)] bg-[var(--surface)]/50 space-y-4">
              <div>
                <div className="text-[13px] font-extrabold">Official Branding (Logo &amp; Welcome Banner)</div>
                <div className="text-[11.5px] text-[var(--text-secondary)]">
                  Upload your college, company, or organization logo and banner directly from your device. These appear on your dedicated TeamMatch Welcome page.
                </div>
              </div>
              <ImageUpload
                label="Entity Logo"
                hint="Square PNG/JPG/WEBP logo (max 5 MB). Shown on your Welcome & Login pages."
                aspectRatio="avatar"
                value={settingsForm.logoUrl}
                onChange={(url) => setSettingsForm((prev) => ({ ...prev, logoUrl: url }))}
                onUpload={async (file, onProgress) => {
                  const fd = new FormData();
                  fd.append('logo', file);
                  const res = await entityAdminApi.uploadLogo(fd, onProgress);
                  return res.logoUrl || res.url;
                }}
                onRemove={() => setSettingsForm((prev) => ({ ...prev, logoUrl: '', logoAdjust: { ...DEFAULT_LOGO_ADJUST } }))}
              />
              {settingsForm.logoUrl && (
                <MediaAdjuster
                  src={settingsForm.logoUrl}
                  variant="logo"
                  value={settingsForm.logoAdjust}
                  onChange={(logoAdjust) => setSettingsForm((prev) => ({ ...prev, logoAdjust }))}
                />
              )}
              <ImageUpload
                label="Welcome Page Banner"
                hint="Wide campus/office/event cover image (JPG, PNG, WEBP, max 5 MB)."
                aspectRatio="banner"
                value={settingsForm.bannerUrl}
                onChange={(url) => setSettingsForm((prev) => ({ ...prev, bannerUrl: url }))}
                onUpload={async (file, onProgress) => {
                  const fd = new FormData();
                  fd.append('banner', file);
                  const res = await entityAdminApi.uploadBanner(fd, onProgress);
                  return res.bannerUrl || res.url;
                }}
                onRemove={() => setSettingsForm((prev) => ({ ...prev, bannerUrl: '', bannerAdjust: { ...DEFAULT_BANNER_ADJUST } }))}
              />
              {settingsForm.bannerUrl && (
                <MediaAdjuster
                  src={settingsForm.bannerUrl}
                  variant="banner"
                  value={settingsForm.bannerAdjust}
                  onChange={(bannerAdjust) => setSettingsForm((prev) => ({ ...prev, bannerAdjust }))}
                />
              )}
            </div>

            <Field label="Registration Policy">
              <select
                value={settingsForm.registrationPolicy}
                onChange={(e) => setSettingsForm({ ...settingsForm, registrationPolicy: e.target.value })}
                className={inputCls}
              >
                <option value="open">Open Registration (Personal Email Allowed, Official Email Optional)</option>
                <option value="official_email_required">Official Email + OTP Verification Required</option>
                <option value="admin_approval_required">Entity Admin Approval Required Before Login</option>
              </select>
            </Field>

            <Field label="Welcome Page Tagline">
              <input
                value={settingsForm.tagline}
                onChange={(e) => setSettingsForm({ ...settingsForm, tagline: e.target.value })}
                className={inputCls}
              />
            </Field>

            <Field label="Description">
              <textarea
                rows={3}
                value={settingsForm.description}
                onChange={(e) => setSettingsForm({ ...settingsForm, description: e.target.value })}
                className={inputCls}
              />
            </Field>

            <div className="grid sm:grid-cols-2 gap-3">
              <Field label="Website URL">
                <input
                  value={settingsForm.website}
                  onChange={(e) => setSettingsForm({ ...settingsForm, website: e.target.value })}
                  className={inputCls}
                />
              </Field>
              <Field label="Max Team Size Limit">
                <input
                  type="number"
                  min={2}
                  max={10}
                  value={settingsForm.maxTeamSize}
                  onChange={(e) => setSettingsForm({ ...settingsForm, maxTeamSize: e.target.value })}
                  className={inputCls}
                />
              </Field>
            </div>

            <div className="space-y-2 pt-1 text-[13px]">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={settingsForm.studentIdRequired}
                  onChange={(e) => setSettingsForm({ ...settingsForm, studentIdRequired: e.target.checked })}
                />
                <span className="font-semibold">Require Student ID / PRN during Institute Registration</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={settingsForm.allowTeamCreation}
                  onChange={(e) => setSettingsForm({ ...settingsForm, allowTeamCreation: e.target.checked })}
                />
                <span className="font-semibold">Allow Team Leaders to form new teams</span>
              </label>
            </div>

            <Button type="submit" variant="gradient" disabled={savingSettings}>
              {savingSettings ? 'Saving Settings...' : 'Save Entity Settings'}
            </Button>
          </form>
        </Card>
      )}

      <UserProfileModal
        open={!!selectedProfileUserId}
        userId={selectedProfileUserId}
        onClose={() => setSelectedProfileUserId(null)}
      />
    </div>
  );
}
