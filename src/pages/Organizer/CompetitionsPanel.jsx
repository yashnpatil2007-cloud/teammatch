import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Modal, Field, inputCls } from '../../components/ui/Modal';
import ImageUpload from '../../components/ui/ImageUpload';
import CreatePostModal from '../../components/hackathons/CreatePostModal';
import TeamProgressModal from '../../components/ui/TeamProgressModal';
import { competitionApi, errMsg, resolveFileUrl } from '../../services/api';
import { downloadCsv } from '../../utils/exportCsv';
import {
  Download,
  Trophy, Plus, Pencil, Users, Scale, Award, CheckCircle2,
  AlertTriangle, RefreshCw, Calendar, Eye, EyeOff, Trash2, Megaphone, Heart, MessageCircle
} from 'lucide-react';

const STATUS_BADGE = {
  draft: 'bg-zinc-500/10 text-zinc-600 border-zinc-500/20',
  published: 'bg-emerald-500/10 text-emerald-600 border-emerald-500/20',
  ongoing: 'bg-blue-500/10 text-blue-600 border-blue-500/20',
  closed: 'bg-red-500/10 text-red-600 border-red-500/20',
};

const EMPTY_FORM = {
  title: '',
  description: '',
  bannerUrl: '',
  rules: '',
  eligibility: '',
  category: 'Open Innovation',
  registrationStart: '',
  registrationEnd: '',
  startDate: '',
  endDate: '',
  teamSizeMin: 2,
  teamSizeMax: 5,
  prizePool: '',
  mode: 'Online',
  fee: 'Free',
  contactEmail: '',
  contactPhone: '',
  whatsappGroupUrl: '',
  isOpen: true,
  rounds: [],
  faqs: [],
  status: 'draft',
};

export default function CompetitionsPanel({ initialMode = 'list', focusMode = null, onUpdated }) {
  const [competitions, setCompetitions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState('');
  const [msg, setMsg] = useState('');

  const [formOpen, setFormOpen] = useState(initialMode === 'create');
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);

  const [teamsModalComp, setTeamsModalComp] = useState(null);
  const [compTeams, setCompTeams] = useState([]);
  const [loadingTeams, setLoadingTeams] = useState(false);

  const [judgesModalComp, setJudgesModalComp] = useState(null);
  const [judgesText, setJudgesText] = useState('');

  const [resultsModalComp, setResultsModalComp] = useState(null);
  const [resultsPublished, setResultsPublished] = useState(false);
  const [winners, setWinners] = useState([]);
  const [postModalComp, setPostModalComp] = useState(null);
  const [progressTeam, setProgressTeam] = useState(null);

  const load = async () => {
    setLoading(true);
    setErr('');
    try {
      const data = await competitionApi.list();
      const list = Array.isArray(data) ? data : (data?.competitions || []);
      setCompetitions(list);
    } catch (e) {
      setErr(errMsg(e));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  useEffect(() => {
    if (initialMode === 'create') {
      setEditing(null);
      setForm(EMPTY_FORM);
      setFormOpen(true);
    }
  }, [initialMode]);

  const flash = (m) => {
    setMsg(m);
    setTimeout(() => setMsg(''), 4000);
  };

  const openCreate = () => {
    setEditing(null);
    setForm(EMPTY_FORM);
    setFormOpen(true);
  };

  const openEdit = (c) => {
    setEditing(c);
    setForm({
      title: c.title || '',
      description: c.description || '',
      bannerUrl: c.bannerUrl || '',
      rules: c.rules || '',
      eligibility: c.eligibility || '',
      category: c.category || 'Open Innovation',
      registrationStart: c.registrationStart ? c.registrationStart.slice(0, 10) : '',
      registrationEnd: c.registrationEnd ? c.registrationEnd.slice(0, 10) : '',
      startDate: c.startDate ? c.startDate.slice(0, 10) : '',
      endDate: c.endDate ? c.endDate.slice(0, 10) : '',
      teamSizeMin: c.teamSizeMin ?? 2,
      teamSizeMax: c.teamSizeMax ?? 5,
      prizePool: c.prizePool || '',
      mode: c.mode || 'Online',
      fee: c.fee || 'Free',
      contactEmail: c.contactEmail || '',
      contactPhone: c.contactPhone || '',
      whatsappGroupUrl: c.whatsappGroupUrl || '',
      isOpen: Boolean(c.isOpen || c.visibility === 'open'),
      rounds: Array.isArray(c.rounds)
        ? c.rounds.map((r) => ({
            ...r,
            startDate: r.startDate ? String(r.startDate).slice(0, 10) : '',
            endDate: r.endDate ? String(r.endDate).slice(0, 10) : '',
          }))
        : [],
      faqs: Array.isArray(c.faqs) ? c.faqs : [],
      status: c.status || 'draft',
    });
    setFormOpen(true);
  };

  const saveCompetition = async (e) => {
    e.preventDefault();
    setSaving(true);
    setErr('');
    try {
      const payload = {
        ...form,
        teamSizeMin: Number(form.teamSizeMin),
        teamSizeMax: Number(form.teamSizeMax),
        registrationStart: form.registrationStart || null,
        registrationEnd: form.registrationEnd || null,
        startDate: form.startDate || null,
        endDate: form.endDate || null,
      };
      if (editing) {
        await competitionApi.update(editing._id, payload);
        flash('Competition updated.');
      } else {
        await competitionApi.create(payload);
        flash('Competition created.');
      }
      setFormOpen(false);
      await load();
      onUpdated?.();
    } catch (e2) {
      setErr(errMsg(e2));
    } finally {
      setSaving(false);
    }
  };

  const toggleStatus = async (c, nextStatus) => {
    setErr('');
    try {
      await competitionApi.updateStatus(c._id, nextStatus);
      flash(`Competition status updated to ${nextStatus}.`);
      await load();
      onUpdated?.();
    } catch (e) {
      setErr(errMsg(e));
    }
  };

  const openTeams = async (c) => {
    setTeamsModalComp(c);
    setLoadingTeams(true);
    setErr('');
    try {
      const data = await competitionApi.teams(c._id);
      const list = Array.isArray(data) ? data : (data?.teams || []);
      setCompTeams(list);
    } catch (e) {
      setErr(errMsg(e));
    } finally {
      setLoadingTeams(false);
    }
  };

  const deleteCompetition = async (c) => {
    if (!window.confirm(`Delete competition "${c.title}"?`)) return;
    setErr('');
    try {
      await competitionApi.remove(c._id, true);
      flash(`Competition "${c.title}" deleted.`);
      await load();
      onUpdated?.();
    } catch (e) {
      setErr(errMsg(e));
    }
  };

  const openJudges = (c) => {
    setJudgesModalComp(c);
    const lines = (c.judges || []).map((j) => `${j.name || ''} | ${j.email || ''} | ${j.expertise || ''}`).join('\n');
    setJudgesText(lines);
  };

  const saveJudges = async (e) => {
    e.preventDefault();
    setSaving(true);
    setErr('');
    try {
      const judges = judgesText
        .split('\n')
        .map((line) => line.trim())
        .filter(Boolean)
        .map((line) => {
          const [name = '', email = '', expertise = ''] = line.split('|').map((p) => p.trim());
          return { name, email, expertise };
        })
        .filter((j) => j.name || j.email);

      await competitionApi.assignJudges(judgesModalComp._id, { judges });
      flash('Judges roster updated.');
      setJudgesModalComp(null);
      await load();
    } catch (e2) {
      setErr(errMsg(e2));
    } finally {
      setSaving(false);
    }
  };

  const openResults = async (c) => {
    setResultsModalComp(c);
    setResultsPublished(!!c.resultsPublished);
    setWinners(c.winners?.length ? c.winners : [{ rank: 1, teamId: '', teamName: '', projectTitle: '', score: 0, notes: '' }]);
    try {
      const data = await competitionApi.teams(c._id);
      const list = Array.isArray(data) ? data : (data?.teams || []);
      setCompTeams(list);
    } catch {
      setCompTeams([]);
    }
  };

  const addWinnerRow = () => {
    setWinners((prev) => [...prev, { rank: prev.length + 1, teamId: '', teamName: '', projectTitle: '', score: 0, notes: '' }]);
  };

  const updateWinnerRow = (idx, field, value) => {
    setWinners((prev) =>
      prev.map((w, i) => {
        if (i !== idx) return w;
        if (field === 'teamId') {
          const found = compTeams.find((t) => t._id === value);
          return { ...w, teamId: value, teamName: found ? found.name : w.teamName };
        }
        return { ...w, [field]: value };
      })
    );
  };

  const removeWinnerRow = (idx) => {
    setWinners((prev) => prev.filter((_, i) => i !== idx));
  };

  const saveResults = async (e) => {
    e.preventDefault();
    setSaving(true);
    setErr('');
    try {
      const cleanWinners = winners
        .filter((w) => w.teamName || w.teamId || w.projectTitle)
        .map((w) => ({
          ...w,
          rank: Number(w.rank) || 1,
          score: Number(w.score) || 0,
        }));
      await competitionApi.publishResults(resultsModalComp._id, {
        resultsPublished,
        winners: cleanWinners,
      });
      flash(resultsPublished ? 'Official competition results published!' : 'Results saved as draft.');
      setResultsModalComp(null);
      await load();
    } catch (e2) {
      setErr(errMsg(e2));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Card className="p-6 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h3 className="font-extrabold text-[18px] flex items-center gap-2">
            <Trophy className="w-5 h-5 text-[#6C63FF]" />
            {focusMode === 'judging'
              ? 'Judging & Evaluation Panel'
              : focusMode === 'results'
              ? 'Results & Winners Publishing'
              : 'My Assigned & Created Competitions'}
          </h3>
          <p className="text-[12px] text-[var(--text-secondary)]">
            Manage competition rules, dates, team capacity, judges, participating teams, and official winners.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="ghost" onClick={load}>
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} /> Refresh
          </Button>
          <Button variant="gradient" onClick={openCreate}>
            <Plus className="w-4 h-4" /> Create Competition
          </Button>
        </div>
      </div>

      {err && (
        <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/20 text-[12px] text-red-600 flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 shrink-0" /> <span>{err}</span>
        </div>
      )}
      {msg && (
        <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-[12px] text-emerald-700 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" /> <span>{msg}</span>
        </div>
      )}

      <div className="space-y-3">
        {competitions.map((c) => (
          <div key={c._id} className="p-5 rounded-2xl border border-[var(--border)] bg-[var(--surface)] space-y-3">
            {c.bannerUrl && (
              <div className="w-full h-36 rounded-xl overflow-hidden border border-[var(--border)] bg-[var(--surface-sunken)]">
                <img
                  src={resolveFileUrl(c.bannerUrl)}
                  alt={c.title}
                  className="w-full h-full object-cover"
                  onError={(e) => { e.currentTarget.style.display = 'none'; }}
                />
              </div>
            )}
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="space-y-1 max-w-2xl">
                <div className="flex flex-wrap items-center gap-2">
                  <h4 className="font-extrabold text-[15px]">{c.title}</h4>
                  <span className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full border uppercase ${STATUS_BADGE[c.status] || STATUS_BADGE.draft}`}>
                    {c.status || 'draft'}
                  </span>
                  {c.isOpen && (
                    <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-indigo-500/15 text-[#6C63FF] border border-[#6C63FF]/30 uppercase">
                      Open Hackathon
                    </span>
                  )}
                  {c.resultsPublished && (
                    <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-amber-500/15 text-amber-700 border border-amber-500/30">
                      Results Published
                    </span>
                  )}
                </div>
                <p className="text-[12px] text-[var(--text-secondary)]">{c.description || 'No description provided.'}</p>
                <div className="flex flex-wrap items-center gap-4 text-[11px] text-[var(--text-secondary)] pt-1">
                  <span>Category: <strong className="text-[var(--text-primary)]">{c.category || 'General'}</strong></span>
                  <span>Team Size: <strong className="text-[var(--text-primary)]">{c.teamSizeMin || 2}–{c.teamSizeMax || 5}</strong></span>
                  <span>Problems: <strong className="text-[var(--text-primary)]">{c.stats?.problemsCount ?? c.problemCount ?? 0}</strong></span>
                  <span>Teams: <strong className="text-[var(--text-primary)]">{c.stats?.teamsCount ?? c.teamCount ?? 0}</strong></span>
                  <span>Judges: <strong className="text-[var(--text-primary)]">{c.judges?.length || 0}</strong></span>
                  <span className="inline-flex items-center gap-1"><Heart className="w-3 h-3 text-rose-500" /> {c.likesCount || 0}</span>
                  <span className="inline-flex items-center gap-1"><MessageCircle className="w-3 h-3 text-[#0A66C2]" /> {c.postsCount || 0} posts</span>
                  {c.mode && <span>Mode: <strong className="text-[var(--text-primary)]">{c.mode}</strong></span>}
                  {c.endDate && (
                    <span className="flex items-center gap-1">
                      <Calendar className="w-3 h-3" /> Ends {String(c.endDate).slice(0, 10)}
                    </span>
                  )}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {c.isOpen && c.status !== 'draft' && (
                  <Link to={`/hackathons/${c._id}`}>
                    <Button size="sm" variant="ghost">
                      <Eye className="w-3.5 h-3.5" /> Public Page
                    </Button>
                  </Link>
                )}
                <Button size="sm" variant="ghost" onClick={() => setPostModalComp(c)}>
                  <Megaphone className="w-3.5 h-3.5 text-[#0A66C2]" /> Post Update
                </Button>
                <Button size="sm" variant="ghost" onClick={() => openEdit(c)}>
                  <Pencil className="w-3.5 h-3.5" /> Edit
                </Button>
                <Button size="sm" variant="ghost" onClick={() => openTeams(c)}>
                  <Users className="w-3.5 h-3.5" /> Teams
                </Button>
                <Button size="sm" variant="ghost" onClick={() => openJudges(c)}>
                  <Scale className="w-3.5 h-3.5" /> Judges
                </Button>
                <Button size="sm" variant="ghost" onClick={() => openResults(c)}>
                  <Award className="w-3.5 h-3.5" /> Results
                </Button>
                {c.status !== 'published' ? (
                  <Button size="sm" variant="gradient" onClick={() => toggleStatus(c, 'published')}>
                    <Eye className="w-3.5 h-3.5" /> Publish
                  </Button>
                ) : (
                  <Button size="sm" variant="ghost" onClick={() => toggleStatus(c, 'closed')}>
                    <EyeOff className="w-3.5 h-3.5" /> Close
                  </Button>
                )}
                <Button size="sm" variant="ghost" onClick={() => deleteCompetition(c)} className="text-red-500 hover:text-red-600 hover:bg-red-500/10" title="Delete competition">
                  <Trash2 className="w-3.5 h-3.5" />
                </Button>
              </div>
            </div>

            {c.winners?.length > 0 && (
              <div className="p-3 rounded-xl bg-[var(--card)] border border-[var(--border)] text-[11px] flex flex-wrap gap-3">
                <span className="font-bold text-amber-600 flex items-center gap-1">
                  <Award className="w-3.5 h-3.5" /> Winners ({c.resultsPublished ? 'Public' : 'Draft'}):
                </span>
                {c.winners.map((w, idx) => (
                  <span key={idx} className="font-semibold">
                    #{w.rank} {w.teamName || 'Team'} {w.projectTitle ? `(${w.projectTitle})` : ''}
                  </span>
                ))}
              </div>
            )}
          </div>
        ))}

        {!loading && competitions.length === 0 && (
          <div className="p-10 text-center text-[13px] text-[var(--text-secondary)] border border-dashed rounded-2xl">
            No competitions assigned or created yet. Click "Create Competition" to start one.
          </div>
        )}
      </div>

      {/* Create / Edit Competition Modal */}
      <Modal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        wide
        title={editing ? 'Edit Competition' : 'Create New Competition'}
        subtitle="Configure rules, timeline, team capacity limits, and publication state."
      >
        <form onSubmit={saveCompetition} className="space-y-4">
          <Field label="Competition Title">
            <input required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="e.g. Global AI Builder Challenge 2026" className={inputCls} />
          </Field>
          <Field label="Description">
            <textarea required rows={3} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="Describe the theme, goals, and prize pool..." className={inputCls} />
          </Field>
          <div className="grid sm:grid-cols-3 gap-3">
            <Field label="Category">
              <input value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} className={inputCls} />
            </Field>
            <Field label="Min Team Size">
              <input type="number" min="1" max="20" value={form.teamSizeMin} onChange={(e) => setForm({ ...form, teamSizeMin: e.target.value })} className={inputCls} />
            </Field>
            <Field label="Max Team Size">
              <input type="number" min="1" max="20" value={form.teamSizeMax} onChange={(e) => setForm({ ...form, teamSizeMax: e.target.value })} className={inputCls} />
            </Field>
          </div>
          <div className="grid sm:grid-cols-2 gap-3">
            <Field label="Rules & Guidelines">
              <textarea rows={2} value={form.rules} onChange={(e) => setForm({ ...form, rules: e.target.value })} placeholder="Original code during competition window..." className={inputCls} />
            </Field>
            <Field label="Eligibility Criteria">
              <textarea rows={2} value={form.eligibility} onChange={(e) => setForm({ ...form, eligibility: e.target.value })} placeholder="Open to university students and builders..." className={inputCls} />
            </Field>
          </div>
          <div className="grid sm:grid-cols-4 gap-3">
            <Field label="Reg. Start">
              <input type="date" value={form.registrationStart} onChange={(e) => setForm({ ...form, registrationStart: e.target.value })} className={inputCls} />
            </Field>
            <Field label="Reg. End">
              <input type="date" value={form.registrationEnd} onChange={(e) => setForm({ ...form, registrationEnd: e.target.value })} className={inputCls} />
            </Field>
            <Field label="Start Date">
              <input type="date" value={form.startDate} onChange={(e) => setForm({ ...form, startDate: e.target.value })} className={inputCls} />
            </Field>
            <Field label="End Date">
              <input type="date" value={form.endDate} onChange={(e) => setForm({ ...form, endDate: e.target.value })} className={inputCls} />
            </Field>
          </div>
          <ImageUpload
            label="Competition Banner"
            hint="Upload a banner image from your device (JPG, PNG, or WEBP, max 5 MB)."
            aspectRatio="banner"
            value={form.bannerUrl}
            onChange={(url) => setForm((prev) => ({ ...prev, bannerUrl: url }))}
            onUpload={async (file, onProgress) => {
              const fd = new FormData();
              fd.append('banner', file);
              return await competitionApi.uploadBanner(fd, onProgress);
            }}
            onRemove={async () => {
              if (editing && editing._id && form.bannerUrl) {
                try {
                  await competitionApi.deleteBanner(editing._id);
                } catch {
                  // ignore
                }
              }
            }}
          />
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <Field label="Prize Pool (Optional)">
              <input value={form.prizePool} onChange={(e) => setForm({ ...form, prizePool: e.target.value })} placeholder="e.g. ₹2,00,000 + Swags" className={inputCls} />
            </Field>
            <Field label="Event Mode">
              <select value={form.mode} onChange={(e) => setForm({ ...form, mode: e.target.value })} className={inputCls}>
                <option value="Online">Online</option>
                <option value="Offline">Offline</option>
                <option value="Hybrid">Hybrid</option>
              </select>
            </Field>
            <Field label="Registration Fee">
              <input value={form.fee} onChange={(e) => setForm({ ...form, fee: e.target.value })} placeholder="Free or ₹99" className={inputCls} />
            </Field>
            <Field label="Status">
              <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })} className={inputCls}>
                <option value="draft">Draft</option>
                <option value="published">Published</option>
                <option value="ongoing">Ongoing</option>
                <option value="closed">Closed</option>
              </select>
            </Field>
          </div>
          <div className="grid sm:grid-cols-3 gap-3">
            <Field label="Contact Email (Optional)">
              <input type="email" value={form.contactEmail} onChange={(e) => setForm({ ...form, contactEmail: e.target.value })} placeholder="organizer@college.edu" className={inputCls} />
            </Field>
            <Field label="Contact Phone (Optional)">
              <input value={form.contactPhone} onChange={(e) => setForm({ ...form, contactPhone: e.target.value })} placeholder="+91 9876543210" className={inputCls} />
            </Field>
            <Field label="WhatsApp / Community Link">
              <input type="url" value={form.whatsappGroupUrl} onChange={(e) => setForm({ ...form, whatsappGroupUrl: e.target.value })} placeholder="https://chat.whatsapp.com/..." className={inputCls} />
            </Field>
          </div>
          <label className="flex items-start gap-3 p-3.5 rounded-2xl border border-[#6C63FF]/25 bg-[#6C63FF]/5 cursor-pointer">
            <input
              type="checkbox"
              checked={!!form.isOpen}
              onChange={(e) => setForm({ ...form, isOpen: e.target.checked })}
              className="mt-1 accent-[#6C63FF]"
            />
            <div className="text-[12.5px]">
              <div className="font-bold text-[var(--text-primary)]">List on Open Hackathons Page (Public — Like Unstop)</div>
              <div className="text-[11.5px] text-[var(--text-secondary)]">
                Allow students, builders, and teams from any college or company to discover this published event on <strong>/hackathons</strong>.
              </div>
            </div>
          </label>

          {/* Multi-Round Competition Stages */}
          <div className="p-4 rounded-2xl border border-[var(--border)] bg-[var(--surface)]/50 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="text-[12.5px] font-bold">Competition Rounds / Stages (Optional)</div>
                <div className="text-[11px] text-[var(--text-secondary)]">Structure your hackathon like Unstop (Idea → Prototype → Final Pitch).</div>
              </div>
              <div className="flex gap-1.5">
                <button
                  type="button"
                  onClick={() =>
                    setForm((prev) => ({
                      ...prev,
                      rounds: [
                        { name: 'Round 1: Idea & PPT Submission', description: 'Submit problem approach, architecture, and proposed solution.', startDate: prev.registrationStart || '', endDate: prev.registrationEnd || '', status: 'active' },
                        { name: 'Round 2: Prototype Build', description: 'Build working MVP and submit GitHub repo + demo video.', startDate: prev.startDate || '', endDate: prev.endDate || '', status: 'upcoming' },
                        { name: 'Round 3: Final Pitch & Demo', description: 'Live presentation and Q&A before the judging panel.', startDate: prev.endDate || '', endDate: prev.endDate || '', status: 'upcoming' },
                      ],
                    }))
                  }
                  className="px-2.5 py-1 rounded-lg bg-[#6C63FF]/10 text-[#6C63FF] text-[11px] font-bold cursor-pointer"
                >
                  Load 3-Round Preset
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setForm((prev) => ({
                      ...prev,
                      rounds: [...(prev.rounds || []), { name: '', description: '', startDate: '', endDate: '', status: 'upcoming' }],
                    }))
                  }
                  className="px-2.5 py-1 rounded-lg border border-[var(--border)] bg-[var(--card)] text-[11px] font-bold cursor-pointer"
                >
                  + Add Round
                </button>
              </div>
            </div>
            {(form.rounds || []).map((r, i) => (
              <div key={i} className="p-3 rounded-xl bg-[var(--card)] border border-[var(--border)] space-y-2">
                <div className="flex items-center gap-2">
                  <input
                    value={r.name}
                    onChange={(e) => {
                      const next = [...form.rounds];
                      next[i] = { ...next[i], name: e.target.value };
                      setForm({ ...form, rounds: next });
                    }}
                    placeholder={`Round ${i + 1} title`}
                    className={inputCls + ' flex-1'}
                  />
                  <select
                    value={r.status || 'upcoming'}
                    onChange={(e) => {
                      const next = [...form.rounds];
                      next[i] = { ...next[i], status: e.target.value };
                      setForm({ ...form, rounds: next });
                    }}
                    className="px-2.5 py-2 rounded-xl border border-[var(--border)] bg-[var(--background)] text-[12px]"
                  >
                    <option value="upcoming">Upcoming</option>
                    <option value="active">Active</option>
                    <option value="completed">Completed</option>
                  </select>
                  <button
                    type="button"
                    onClick={() => setForm({ ...form, rounds: form.rounds.filter((_, idx) => idx !== i) })}
                    className="text-red-500 p-1.5 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
                <input
                  value={r.description || ''}
                  onChange={(e) => {
                    const next = [...form.rounds];
                    next[i] = { ...next[i], description: e.target.value };
                    setForm({ ...form, rounds: next });
                  }}
                  placeholder="Round details / deliverables"
                  className={inputCls}
                />
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="date"
                    value={r.startDate || ''}
                    onChange={(e) => {
                      const next = [...form.rounds];
                      next[i] = { ...next[i], startDate: e.target.value };
                      setForm({ ...form, rounds: next });
                    }}
                    className={inputCls}
                  />
                  <input
                    type="date"
                    value={r.endDate || ''}
                    onChange={(e) => {
                      const next = [...form.rounds];
                      next[i] = { ...next[i], endDate: e.target.value };
                      setForm({ ...form, rounds: next });
                    }}
                    className={inputCls}
                  />
                </div>
              </div>
            ))}
          </div>

          {/* Competition FAQs */}
          <div className="p-4 rounded-2xl border border-[var(--border)] bg-[var(--surface)]/50 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div>
                <div className="text-[12.5px] font-bold">FAQs (Optional)</div>
                <div className="text-[11px] text-[var(--text-secondary)]">Answer common participant questions on the public page.</div>
              </div>
              <button
                type="button"
                onClick={() =>
                  setForm((prev) => ({ ...prev, faqs: [...(prev.faqs || []), { question: '', answer: '' }] }))
                }
                className="px-2.5 py-1 rounded-lg border border-[var(--border)] bg-[var(--card)] text-[11px] font-bold cursor-pointer"
              >
                + Add FAQ
              </button>
            </div>
            {(form.faqs || []).map((f, i) => (
              <div key={i} className="p-3 rounded-xl bg-[var(--card)] border border-[var(--border)] space-y-2">
                <div className="flex items-center gap-2">
                  <input
                    value={f.question}
                    onChange={(e) => {
                      const next = [...form.faqs];
                      next[i] = { ...next[i], question: e.target.value };
                      setForm({ ...form, faqs: next });
                    }}
                    placeholder="Question (e.g. Can inter-college teams participate?)"
                    className={inputCls + ' flex-1'}
                  />
                  <button
                    type="button"
                    onClick={() => setForm({ ...form, faqs: form.faqs.filter((_, idx) => idx !== i) })}
                    className="text-red-500 p-1.5 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
                <textarea
                  rows={2}
                  value={f.answer}
                  onChange={(e) => {
                    const next = [...form.faqs];
                    next[i] = { ...next[i], answer: e.target.value };
                    setForm({ ...form, faqs: next });
                  }}
                  placeholder="Answer"
                  className={inputCls}
                />
              </div>
            ))}
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t border-[var(--border)]">
            <Button type="button" variant="ghost" onClick={() => setFormOpen(false)}>Cancel</Button>
            <Button type="submit" variant="gradient" disabled={saving}>
              {saving ? 'Saving...' : editing ? 'Save Changes' : 'Create Competition'}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Participating Teams Modal */}
      {teamsModalComp && (
        <Modal
          open={!!teamsModalComp}
          onClose={() => setTeamsModalComp(null)}
          wide
          title={`Participating Teams — ${teamsModalComp.title}`}
          subtitle="Read-only monitoring of teams competing in this competition."
        >
          {loadingTeams ? (
            <div className="py-8 text-center text-[13px] text-[var(--text-secondary)]">Loading teams...</div>
          ) : compTeams.length === 0 ? (
            <div className="py-8 text-center text-[13px] text-[var(--text-secondary)] border border-dashed rounded-xl">
              No teams registered in this competition yet.
            </div>
          ) : (
            <div className="space-y-3 max-h-[60vh] overflow-y-auto">
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => {
                    const rows = compTeams.map((t) => [
                      t.name || '',
                      t.inviteCode || '',
                      t.problem?.title || '',
                      t.leader?.name || '',
                      t.leader?.email || '',
                      t.members?.length || 0,
                      t.maxSize || 5,
                      t.coverage || 0,
                      t.status || '',
                    ]);
                    downloadCsv(
                      `${(teamsModalComp.title || 'competition').toLowerCase().replace(/[^a-z0-9]+/g, '-')}-teams.csv`,
                      ['Team Name', 'Invite Code', 'Problem', 'Leader', 'Leader Email', 'Members', 'Max Size', 'Skill Coverage (%)', 'Status'],
                      rows
                    );
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-[11.5px] font-bold border border-emerald-500/30 bg-emerald-500/10 text-emerald-700 hover:bg-emerald-500/15 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" /> Export Teams CSV
                </button>
              </div>
              {compTeams.map((t) => (
                <div key={t._id} className="p-4 rounded-xl border border-[var(--border)] bg-[var(--surface)] flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <div className="font-bold text-[14px] flex items-center gap-2">
                      {t.name}
                      <span className="text-[10px] px-2 py-0.5 rounded-full bg-[var(--card)] border border-[var(--border)] uppercase">{t.status}</span>
                    </div>
                    <div className="text-[11px] text-[var(--text-secondary)]">
                      Problem: {t.problem?.title || '—'} • Leader: {t.leader?.name || '—'} • Members: {t.members?.length || 0}/{t.maxSize || 5} • Coverage: {t.coverage || 0}%
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setProgressTeam(t)}
                    className="px-3 py-1.5 rounded-full bg-[#6C63FF]/10 hover:bg-[#6C63FF]/20 text-[#6C63FF] text-[11px] font-bold cursor-pointer transition"
                  >
                    View Progress →
                  </button>
                </div>
              ))}
            </div>
          )}
        </Modal>
      )}

      {/* Assign Judges Modal */}
      {judgesModalComp && (
        <Modal
          open={!!judgesModalComp}
          onClose={() => setJudgesModalComp(null)}
          title={`Assign Judges — ${judgesModalComp.title}`}
          subtitle="Enter one judge per line in format: Name | Email | Expertise"
        >
          <form onSubmit={saveJudges} className="space-y-4">
            <Field label="Judges Roster">
              <textarea
                rows={5}
                value={judgesText}
                onChange={(e) => setJudgesText(e.target.value)}
                placeholder={'Dr. Ananya Rao | ananya@judge.org | Distributed Systems\nMarcus Chen | marcus@vc.io | Applied AI'}
                className={inputCls}
              />
            </Field>
            <div className="flex justify-end gap-2">
              <Button type="button" variant="ghost" onClick={() => setJudgesModalComp(null)}>Cancel</Button>
              <Button type="submit" variant="gradient" disabled={saving}>
                {saving ? 'Saving...' : 'Save Judges'}
              </Button>
            </div>
          </form>
        </Modal>
      )}

      {/* Publish Results & Winners Modal */}
      {resultsModalComp && (
        <Modal
          open={!!resultsModalComp}
          onClose={() => setResultsModalComp(null)}
          wide
          title={`Results & Winners — ${resultsModalComp.title}`}
          subtitle="Select winning teams and publish official results."
        >
          <form onSubmit={saveResults} className="space-y-4">
            <label className="flex items-center gap-2.5 p-3 rounded-xl border border-[var(--border)] bg-[var(--surface)] cursor-pointer text-[13px] font-semibold">
              <input
                type="checkbox"
                checked={resultsPublished}
                onChange={(e) => setResultsPublished(e.target.checked)}
                className="w-4 h-4 accent-[#6C63FF]"
              />
              Publish official results publicly
            </label>

            <div className="space-y-3 max-h-[45vh] overflow-y-auto">
              {winners.map((w, idx) => (
                <div key={idx} className="p-3 rounded-xl border border-[var(--border)] bg-[var(--surface)] grid sm:grid-cols-12 gap-2 items-end">
                  <div className="sm:col-span-2">
                    <Field label="Rank">
                      <input type="number" min="1" value={w.rank} onChange={(e) => updateWinnerRow(idx, 'rank', e.target.value)} className={inputCls} />
                    </Field>
                  </div>
                  <div className="sm:col-span-4">
                    <Field label="Team">
                      {compTeams.length > 0 ? (
                        <select value={w.teamId} onChange={(e) => updateWinnerRow(idx, 'teamId', e.target.value)} className={inputCls}>
                          <option value="">Select team or type custom...</option>
                          {compTeams.map((t) => (
                            <option key={t._id} value={t._id}>{t.name}</option>
                          ))}
                        </select>
                      ) : (
                        <input value={w.teamName} onChange={(e) => updateWinnerRow(idx, 'teamName', e.target.value)} placeholder="Team Name" className={inputCls} />
                      )}
                    </Field>
                  </div>
                  <div className="sm:col-span-3">
                    <Field label="Project Title">
                      <input value={w.projectTitle} onChange={(e) => updateWinnerRow(idx, 'projectTitle', e.target.value)} placeholder="Project Title" className={inputCls} />
                    </Field>
                  </div>
                  <div className="sm:col-span-2">
                    <Field label="Score">
                      <input type="number" min="0" max="100" value={w.score} onChange={(e) => updateWinnerRow(idx, 'score', e.target.value)} className={inputCls} />
                    </Field>
                  </div>
                  <div className="sm:col-span-1 flex justify-end">
                    <button type="button" onClick={() => removeWinnerRow(idx)} className="p-2 text-red-500 hover:bg-red-500/10 rounded-lg" title="Remove row">
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>

            <div className="flex items-center justify-between pt-2 border-t border-[var(--border)]">
              <Button type="button" variant="ghost" onClick={addWinnerRow}>
                <Plus className="w-3.5 h-3.5" /> Add Winner Slot
              </Button>
              <div className="flex gap-2">
                <Button type="button" variant="ghost" onClick={() => setResultsModalComp(null)}>Cancel</Button>
                <Button type="submit" variant="gradient" disabled={saving}>
                  {saving ? 'Saving...' : 'Save Results'}
                </Button>
              </div>
            </div>
          </form>
        </Modal>
      )}

      {/* Organizer Social Post Composer */}
      <CreatePostModal
        open={!!postModalComp}
        onClose={() => setPostModalComp(null)}
        competition={postModalComp}
        onCreated={() => {
          flash('Social post published to Open Hackathons feed!');
          load();
        }}
      />

      {/* Read-Only Team Progress Summary (No Private Workspace/Chat) */}
      <TeamProgressModal
        open={!!progressTeam}
        onClose={() => setProgressTeam(null)}
        teamId={progressTeam?._id}
        teamName={progressTeam?.name}
      />
    </Card>
  );
}

