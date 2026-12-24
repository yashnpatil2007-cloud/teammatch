import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import {
  Search,
  Building2,
  GraduationCap,
  Globe,
  BadgeCheck,
  ArrowLeft,
  ArrowRight,
  MapPin,
  Users,
  PlusCircle,
  CheckCircle2,
  RefreshCw,
  ShieldCheck,
  UsersRound,
} from 'lucide-react';
import { entityApi, errMsg, resolveFileUrl } from '../services/api';
import { useEntity } from '../context/EntityContext';
import { Modal, Field, inputCls } from '../components/ui/Modal';
import { Button } from '../components/ui/Button';
import BrandLogo from '../components/ui/BrandLogo';
import { getMediaStyle } from '../components/ui/MediaAdjuster';

const CATEGORY_META = {
  organization: {
    label: 'Organization',
    plural: 'Organizations',
    icon: Globe,
    color: 'text-violet-600 bg-violet-500/10 border-violet-500/20',
    desc: 'Browse verified developer guilds, NGOs, and innovation organizations on TeamMatch.',
  },
  institute: {
    label: 'Institute',
    plural: 'Institutes',
    icon: GraduationCap,
    color: 'text-blue-600 bg-blue-500/10 border-blue-500/20',
    desc: 'Select your college or university campus workspace.',
  },
  company: {
    label: 'Company',
    plural: 'Companies',
    icon: Building2,
    color: 'text-emerald-600 bg-emerald-500/10 border-emerald-500/20',
    desc: 'Find your registered enterprise or startup engineering workspace.',
  },
};

const POLICY_LABELS = {
  open: 'Open Registration',
  official_email_required: 'Official Email Required',
  admin_approval_required: 'Admin Approval Required',
};

export default function EntitySelect() {
  const { category = 'institute' } = useParams();
  const navigate = useNavigate();
  const { selectEntity } = useEntity();

  const cleanCat = CATEGORY_META[category] ? category : 'institute';
  const meta = CATEGORY_META[cleanCat];
  const CatIcon = meta.icon;

  const [entities, setEntities] = useState([]);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState('');
  const [search, setSearch] = useState('');

  // Request Entity Modal
  const [reqOpen, setReqOpen] = useState(false);
  const [reqBusy, setReqBusy] = useState(false);
  const [reqSuccess, setReqSuccess] = useState('');
  const [reqErr, setReqErr] = useState('');
  const [reqForm, setReqForm] = useState({
    name: '',
    category: cleanCat,
    officialDomain: '',
    website: '',
    city: '',
    state: '',
    requesterName: '',
    requesterEmail: '',
    requesterPhone: '',
    requesterRole: 'Representative',
    reason: '',
  });

  useEffect(() => {
    setReqForm((prev) => ({ ...prev, category: cleanCat }));
  }, [cleanCat]);

  const fetchEntities = async (query = search) => {
    setLoading(true);
    setErr('');
    try {
      const data = await entityApi.list({ category: cleanCat, q: query.trim() || undefined });
      setEntities(Array.isArray(data) ? data : []);
    } catch (e) {
      setErr(errMsg(e));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchEntities(search);
    }, 180);
    return () => clearTimeout(timer);
  }, [cleanCat, search]);

  const handleSelectEntity = (entity) => {
    selectEntity(entity);
    navigate(`/entity/${entity.slug}`);
  };

  const handleRequestSubmit = async (e) => {
    e.preventDefault();
    setReqErr('');
    setReqBusy(true);
    try {
      const res = await entityApi.request(reqForm);
      setReqSuccess(
        res.message || 'Your entity request has been submitted and awaits TeamMatch Super Admin approval.'
      );
      setReqForm({
        name: '',
        category: cleanCat,
        officialDomain: '',
        website: '',
        city: '',
        state: '',
        requesterName: '',
        requesterEmail: '',
        requesterPhone: '',
        requesterRole: 'Representative',
        reason: '',
      });
    } catch (e) {
      setReqErr(errMsg(e));
    } finally {
      setReqBusy(false);
    }
  };

  return (
    <div className="min-h-screen bg-[var(--background)] text-[var(--text-primary)] flex flex-col">
      {/* Header */}
      <header className="sticky top-0 z-30 bg-[var(--background)]/85 backdrop-blur-xl border-b border-[var(--border)]">
        <div className="max-w-[1180px] mx-auto px-5 sm:px-8 h-[64px] flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-[var(--border)] bg-[var(--card)] hover:bg-[var(--surface)] text-[12px] font-semibold transition"
            >
              <ArrowLeft className="w-3.5 h-3.5" /> Categories
            </Link>
            <Link to="/" className="flex items-center gap-2">
              <BrandLogo size="sm" wordmarkClassName="text-[16px] hidden sm:inline" />
            </Link>
          </div>

          <div className="flex items-center gap-2">
            {['organization', 'institute', 'company'].map((c) => (
              <Link
                key={c}
                to={`/explore/${c}`}
                className={`px-3 py-1.5 rounded-full text-[12px] font-semibold capitalize transition ${
                  c === cleanCat
                    ? 'bg-[var(--text-primary)] text-[var(--background)]'
                    : 'bg-[var(--card)] border border-[var(--border)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                {c}
              </Link>
            ))}
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-[1180px] w-full mx-auto px-5 sm:px-8 py-10 space-y-8">
        {/* Top Title + Search Bar */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-5">
          <div>
            <div className={`inline-flex items-center gap-2 px-3 py-1 rounded-full border text-[11px] font-bold uppercase tracking-wider ${meta.color}`}>
              <CatIcon className="w-3.5 h-3.5" /> {meta.label} Directory
            </div>
            <h1 className="mt-3 text-[28px] sm:text-[36px] font-extrabold tracking-tight">
              Select Your {meta.label}
            </h1>
            <p className="text-[14px] text-[var(--text-secondary)] mt-1">{meta.desc}</p>
          </div>

          <div className="flex flex-wrap items-center gap-3 w-full lg:w-auto">
            <div className="relative flex-1 lg:w-[340px]">
              <Search className="w-4 h-4 text-[var(--text-secondary)] absolute left-4 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={`Search approved ${meta.plural.toLowerCase()} by name, city or domain...`}
                className="w-full pl-10 pr-4 py-3 rounded-2xl border border-[var(--border)] bg-[var(--card)] text-[13.5px] outline-none focus:border-[#6C63FF] transition"
              />
            </div>
            <button
              type="button"
              onClick={() => {
                setReqSuccess('');
                setReqErr('');
                setReqOpen(true);
              }}
              className="px-4 py-3 rounded-2xl bg-[#6C63FF]/10 hover:bg-[#6C63FF]/20 text-[#6C63FF] border border-[#6C63FF]/25 text-[13px] font-bold flex items-center gap-1.5 transition cursor-pointer shrink-0"
            >
              <PlusCircle className="w-4 h-4" /> Request Your {meta.label}
            </button>
          </div>
        </div>

        {err && (
          <div className="p-4 rounded-2xl bg-red-500/10 border border-red-500/20 text-[13px] text-red-600 flex items-center justify-between">
            <span>{err}</span>
            <button onClick={() => fetchEntities(search)} className="underline font-bold cursor-pointer">
              Retry
            </button>
          </div>
        )}

        {/* Dynamic Entity Grid */}
        {loading ? (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-[230px] rounded-[22px] bg-[var(--card)] border border-[var(--border)] animate-pulse p-6" />
            ))}
          </div>
        ) : entities.length === 0 ? (
          <div className="p-12 rounded-[24px] border-2 border-dashed border-[var(--border)] bg-[var(--card)] text-center space-y-4">
            <CatIcon className="w-12 h-12 mx-auto text-[var(--text-secondary)] opacity-60" />
            <div className="space-y-1">
              <h3 className="text-[18px] font-bold">
                {search
                  ? `No approved ${meta.plural.toLowerCase()} matching "${search}"`
                  : `No approved ${meta.plural.toLowerCase()} listed yet`}
              </h3>
              <p className="text-[13px] text-[var(--text-secondary)] max-w-md mx-auto">
                Only entities approved by TeamMatch Super Admin appear here. Don&apos;t see yours? Submit an onboarding request!
              </p>
            </div>
            <div className="flex items-center justify-center gap-3">
              {search && (
                <Button variant="ghost" onClick={() => setSearch('')}>
                  Clear Search
                </Button>
              )}
              <Button
                variant="gradient"
                onClick={() => {
                  setReqSuccess('');
                  setReqErr('');
                  setReqOpen(true);
                }}
              >
                <PlusCircle className="w-4 h-4" /> Request Your {meta.label}
              </Button>
            </div>
          </div>
        ) : (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5">
            {entities.map((entity) => (
              <div
                key={entity._id}
                onClick={() => handleSelectEntity(entity)}
                className="group rounded-[22px] bg-[var(--card)] border border-[var(--border)] hover:border-[#6C63FF]/50 overflow-hidden shadow-sm hover:shadow-lg transition-all cursor-pointer flex flex-col justify-between"
              >
                <div>
                  {entity.bannerUrl && (
                    <div className="h-24 w-full overflow-hidden border-b border-[var(--border)] bg-[var(--surface)]">
                      <img
                        src={resolveFileUrl(entity.bannerUrl)}
                        alt={`${entity.name} banner`}
                        style={getMediaStyle(entity.bannerAdjust, 'cover')}
                        onError={(e) => {
                          e.currentTarget.parentElement.style.display = 'none';
                        }}
                        className="w-full h-full"
                      />
                    </div>
                  )}
                  <div className="p-6 pb-0">
                  <div className="flex items-start justify-between gap-3">
                    <div className="w-14 h-14 rounded-2xl border border-[var(--border)] bg-white dark:bg-zinc-900 flex items-center justify-center overflow-hidden shrink-0 p-1">
                      {entity.logoUrl ? (
                        <img
                          src={resolveFileUrl(entity.logoUrl)}
                          alt={entity.name}
                          style={getMediaStyle(entity.logoAdjust, 'contain')}
                          onError={(e) => {
                            e.currentTarget.style.display = 'none';
                            if (e.currentTarget.nextSibling) e.currentTarget.nextSibling.style.display = 'inline';
                          }}
                          className="w-full h-full"
                        />
                      ) : null}
                      <span
                        className="text-[20px] font-black text-[#6C63FF]"
                        style={{ display: entity.logoUrl ? 'none' : 'inline' }}
                      >
                        {entity.name?.slice(0, 2).toUpperCase()}
                      </span>
                    </div>

                    {entity.isVerified && entity.approvalStatus === 'approved' && (
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10.5px] font-bold bg-emerald-500/10 text-emerald-600 border border-emerald-500/20">
                        <BadgeCheck className="w-3.5 h-3.5" /> Verified
                      </span>
                    )}
                  </div>

                  <h3 className="mt-4 text-[18px] font-extrabold tracking-tight group-hover:text-[#6C63FF] transition-colors">
                    {entity.name}
                  </h3>

                  {(entity.city || entity.state) && (
                    <div className="mt-1 flex items-center gap-1.5 text-[12px] text-[var(--text-secondary)]">
                      <MapPin className="w-3.5 h-3.5 shrink-0" />
                      <span>{[entity.city, entity.state, entity.country].filter(Boolean).join(', ')}</span>
                    </div>
                  )}

                  {entity.description && (
                    <p className="mt-3 text-[12.5px] text-[var(--text-secondary)] line-clamp-2 leading-relaxed">
                      {entity.description}
                    </p>
                  )}

                  <div className="mt-4 flex flex-wrap items-center gap-1.5">
                    <span className="px-2.5 py-0.5 rounded-md bg-[var(--surface)] border border-[var(--border)] text-[10.5px] font-semibold text-[var(--text-secondary)]">
                      {POLICY_LABELS[entity.registrationPolicy] || 'Open Registration'}
                    </span>
                    {entity.approvedDomains?.length > 0 && (
                      <span className="px-2.5 py-0.5 rounded-md bg-[#6C63FF]/10 text-[#6C63FF] text-[10.5px] font-semibold">
                        @{entity.approvedDomains[0]}
                      </span>
                    )}
                  </div>
                </div>
                </div>

                <div className="px-6 pb-6 mt-5 pt-4 border-t border-[var(--border)] flex items-center justify-between text-[12px]">
                  <span className="flex items-center gap-1.5 text-[var(--text-secondary)] font-medium">
                    <Users className="w-3.5 h-3.5" /> {entity.memberCount || 0} members
                  </span>
                  <span className="font-bold text-[#6C63FF] flex items-center gap-1 group-hover:translate-x-0.5 transition-transform">
                    Enter Portal <ArrowRight className="w-3.5 h-3.5" />
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Request Missing Entity Banner */}
        <div className="p-6 rounded-[22px] bg-gradient-to-r from-[#6C63FF]/10 via-blue-500/5 to-transparent border border-[#6C63FF]/20 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="font-bold text-[15px] flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-[#6C63FF]" />
              Can&apos;t find your {meta.label}?
            </div>
            <p className="text-[12.5px] text-[var(--text-secondary)]">
              Request onboarding for your {meta.label.toLowerCase()}. Once approved by TeamMatch Super Admin, it will become publicly available here.
            </p>
          </div>
          <Button
            variant="gradient"
            onClick={() => {
              setReqSuccess('');
              setReqErr('');
              setReqOpen(true);
            }}
            className="shrink-0"
          >
            <PlusCircle className="w-4 h-4" /> Request Your Entity
          </Button>
        </div>
      </main>

      {/* Request Missing Entity Modal */}
      <Modal
        open={reqOpen}
        onClose={() => setReqOpen(false)}
        title="Request Your Entity Onboarding"
        subtitle="Submit details for TeamMatch Super Admin verification and approval."
        wide
      >
        {reqSuccess ? (
          <div className="py-6 text-center space-y-4">
            <div className="w-14 h-14 rounded-full bg-emerald-500/10 text-emerald-600 mx-auto flex items-center justify-center">
              <CheckCircle2 className="w-8 h-8" />
            </div>
            <h3 className="text-[18px] font-extrabold">Request Submitted!</h3>
            <p className="text-[13px] text-[var(--text-secondary)] max-w-md mx-auto">
              {reqSuccess}
            </p>
            <Button variant="primary" onClick={() => setReqOpen(false)}>
              Done
            </Button>
          </div>
        ) : (
          <form onSubmit={handleRequestSubmit} className="space-y-4">
            {reqErr && (
              <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/20 text-[12px] text-red-600">
                {reqErr}
              </div>
            )}

            <div className="grid sm:grid-cols-2 gap-3">
              <Field label="Entity Name *" required>
                <input
                  required
                  value={reqForm.name}
                  onChange={(e) => setReqForm({ ...reqForm, name: e.target.value })}
                  placeholder="e.g. COEP Technological University"
                  className={inputCls}
                />
              </Field>
              <Field label="Category *" required>
                <select
                  value={reqForm.category}
                  onChange={(e) => setReqForm({ ...reqForm, category: e.target.value })}
                  className={inputCls}
                >
                  <option value="organization">Organization</option>
                  <option value="institute">Institute</option>
                  <option value="company">Company</option>
                </select>
              </Field>
            </div>

            <div className="grid sm:grid-cols-2 gap-3">
              <Field label="Official Email Domain (e.g. college.ac.in)">
                <input
                  value={reqForm.officialDomain}
                  onChange={(e) => setReqForm({ ...reqForm, officialDomain: e.target.value })}
                  placeholder="coep.ac.in"
                  className={inputCls}
                />
              </Field>
              <Field label="Official Website">
                <input
                  value={reqForm.website}
                  onChange={(e) => setReqForm({ ...reqForm, website: e.target.value })}
                  placeholder="https://coep.org.in"
                  className={inputCls}
                />
              </Field>
            </div>

            <div className="grid sm:grid-cols-2 gap-3">
              <Field label="City">
                <input
                  value={reqForm.city}
                  onChange={(e) => setReqForm({ ...reqForm, city: e.target.value })}
                  placeholder="Pune"
                  className={inputCls}
                />
              </Field>
              <Field label="State">
                <input
                  value={reqForm.state}
                  onChange={(e) => setReqForm({ ...reqForm, state: e.target.value })}
                  placeholder="Maharashtra"
                  className={inputCls}
                />
              </Field>
            </div>

            <div className="grid sm:grid-cols-2 gap-3 pt-2 border-t border-[var(--border)]">
              <Field label="Your Full Name *" required>
                <input
                  required
                  value={reqForm.requesterName}
                  onChange={(e) => setReqForm({ ...reqForm, requesterName: e.target.value })}
                  placeholder="Prof. / Lead Name"
                  className={inputCls}
                />
              </Field>
              <Field label="Your Email *" required>
                <input
                  required
                  type="email"
                  value={reqForm.requesterEmail}
                  onChange={(e) => setReqForm({ ...reqForm, requesterEmail: e.target.value })}
                  placeholder="contact@entity.edu"
                  className={inputCls}
                />
              </Field>
            </div>

            <div className="grid sm:grid-cols-2 gap-3">
              <Field label="Phone / Mobile">
                <input
                  value={reqForm.requesterPhone}
                  onChange={(e) => setReqForm({ ...reqForm, requesterPhone: e.target.value })}
                  placeholder="+91 9876543210"
                  className={inputCls}
                />
              </Field>
              <Field label="Your Role / Designation">
                <input
                  value={reqForm.requesterRole}
                  onChange={(e) => setReqForm({ ...reqForm, requesterRole: e.target.value })}
                  placeholder="Faculty Coordinator / HR / Club Lead"
                  className={inputCls}
                />
              </Field>
            </div>

            <Field label="Additional Notes / Reason">
              <textarea
                rows={2}
                value={reqForm.reason}
                onChange={(e) => setReqForm({ ...reqForm, reason: e.target.value })}
                placeholder="Tell us about your team formation or hackathon requirements..."
                className={inputCls}
              />
            </Field>

            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="ghost" onClick={() => setReqOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" variant="gradient" disabled={reqBusy}>
                {reqBusy ? 'Submitting...' : 'Submit for Super Admin Approval'}
              </Button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
}
