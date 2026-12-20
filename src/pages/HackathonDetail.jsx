import { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  Trophy,
  Users,
  Calendar,
  BadgeCheck,
  Share2,
  Check,
  FileText,
  ShieldCheck,
  Award,
  Gift,
  Rocket,
  AlertCircle,
} from 'lucide-react';
import { competitionApi, errMsg, resolveFileUrl } from '../services/api';
import { useAuth } from '../context/AuthContext';
import BrandLogo from '../components/ui/BrandLogo';
import { setPageSeo } from '../utils/seo';

const formatDate = (d) => {
  if (!d) return 'TBA';
  try {
    return new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
  } catch {
    return 'TBA';
  }
};

export default function HackathonDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { isAuthenticated, user } = useAuth();

  const [comp, setComp] = useState(null);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState('');
  const [copied, setCopied] = useState(false);
  const [tab, setTab] = useState('overview');

  useEffect(() => {
    let active = true;
    setLoading(true);
    setErr('');
    competitionApi
      .get(id)
      .then((data) => {
        if (active) {
          setComp(data);
          setPageSeo({
            title: `${data.title} — Open Hackathon | TeamMatch`,
            description: (data.description || 'Explore rules, problem statements, and team registration on TeamMatch.').slice(0, 155),
          });
        }
      })
      .catch((e) => {
        if (active) setErr(errMsg(e));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [id]);

  const handleShare = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    } catch {
      // ignore clipboard errors
    }
  };

  const handleParticipate = () => {
    if (!isAuthenticated) {
      navigate(comp?.entitySlug ? `/register?entity=${comp.entitySlug}` : '/login');
      return;
    }
    if (user?.role === 'leader') navigate('/dashboard/leader/create');
    else if (user?.role === 'member') navigate('/dashboard/teams');
    else navigate('/dashboard');
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[var(--background)] flex flex-col items-center justify-center gap-3">
        <div className="w-9 h-9 rounded-full border-3 border-[var(--border)] border-t-[#6C63FF] animate-spin" />
        <span className="text-[13px] font-semibold text-[var(--text-secondary)]">Loading hackathon details...</span>
      </div>
    );
  }

  if (err || !comp) {
    return (
      <div className="min-h-screen bg-[var(--background)] flex items-center justify-center p-6">
        <div className="max-w-md w-full rounded-[24px] bg-[var(--card)] border border-[var(--border)] p-8 text-center space-y-4">
          <AlertCircle className="w-11 h-11 text-red-500 mx-auto" />
          <h2 className="text-[20px] font-extrabold">Hackathon Unavailable</h2>
          <p className="text-[13px] text-[var(--text-secondary)]">{err || 'This hackathon could not be found.'}</p>
          <Link
            to="/hackathons"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[var(--text-primary)] text-[var(--background)] text-[13px] font-bold"
          >
            <ArrowLeft className="w-4 h-4" /> Back to Open Hackathons
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[var(--background)] text-[var(--text-primary)] flex flex-col">
      {/* Header */}
      <header className="sticky top-0 z-40 bg-[var(--background)]/85 backdrop-blur-xl border-b border-[var(--border)]">
        <div className="max-w-[1140px] mx-auto px-5 sm:px-8 h-[64px] flex items-center justify-between gap-4">
          <Link
            to="/hackathons"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-[var(--border)] bg-[var(--card)] hover:bg-[var(--surface)] text-[12px] font-semibold"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> Open Hackathons
          </Link>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={handleShare}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full border border-[var(--border)] bg-[var(--card)] hover:bg-[var(--surface)] text-[12px] font-semibold cursor-pointer"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Share2 className="w-3.5 h-3.5" />}
              {copied ? 'Link Copied!' : 'Share'}
            </button>
            <Link to="/" className="hidden sm:flex">
              <BrandLogo size="sm" wordmarkClassName="text-[15px]" />
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-[1140px] w-full mx-auto px-5 sm:px-8 py-8 space-y-6">
        {/* Hero Card */}
        <div className="rounded-[28px] overflow-hidden bg-[var(--card)] border border-[var(--border)] shadow-lg">
          <div className="h-56 sm:h-72 relative bg-gradient-to-br from-[#6C63FF] via-indigo-600 to-sky-500">
            {comp.bannerUrl ? (
              <img src={resolveFileUrl(comp.bannerUrl)} alt={comp.title} className="w-full h-full object-cover" />
            ) : (
              <div className="w-full h-full flex flex-col items-center justify-center text-white/90 p-6">
                <Trophy className="w-14 h-14 mb-2" />
                <span className="text-[12px] font-bold uppercase tracking-widest opacity-85">
                  {comp.category || 'Open Hackathon'}
                </span>
              </div>
            )}
            <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent" />
            <div className="absolute bottom-5 left-6 right-6 text-white space-y-2">
              <div className="flex flex-wrap items-center gap-2 text-[11px] font-bold uppercase tracking-wider">
                <span className="px-2.5 py-1 rounded-full bg-emerald-500/90 text-white">
                  {comp.status}
                </span>
                <span className="px-2.5 py-1 rounded-full bg-white/20 backdrop-blur-sm">
                  {comp.category || 'Innovation Challenge'}
                </span>
                {comp.entityName && (
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-black/45 backdrop-blur-sm">
                    {comp.entityName}
                    {comp.entityVerified && <BadgeCheck className="w-3.5 h-3.5 text-emerald-400" />}
                  </span>
                )}
              </div>
              <h1 className="text-[26px] sm:text-[36px] font-extrabold leading-tight">{comp.title}</h1>
            </div>
          </div>

          <div className="p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 flex-1 text-[12.5px]">
              <div className="p-3 rounded-xl bg-[var(--surface)] border border-[var(--border)]">
                <div className="text-[10.5px] uppercase font-bold text-[var(--text-secondary)] flex items-center gap-1">
                  <Users className="w-3.5 h-3.5 text-[#6C63FF]" /> Team Size
                </div>
                <div className="font-extrabold mt-0.5">{comp.teamSizeMin || 2}–{comp.teamSizeMax || 5} Members</div>
              </div>
              <div className="p-3 rounded-xl bg-[var(--surface)] border border-[var(--border)]">
                <div className="text-[10.5px] uppercase font-bold text-[var(--text-secondary)] flex items-center gap-1">
                  <Calendar className="w-3.5 h-3.5 text-sky-500" /> Reg. Deadline
                </div>
                <div className="font-extrabold mt-0.5">{formatDate(comp.registrationEnd)}</div>
              </div>
              <div className="p-3 rounded-xl bg-[var(--surface)] border border-[var(--border)]">
                <div className="text-[10.5px] uppercase font-bold text-[var(--text-secondary)] flex items-center gap-1">
                  <FileText className="w-3.5 h-3.5 text-emerald-500" /> Tracks / Teams
                </div>
                <div className="font-extrabold mt-0.5">{comp.problemCount || 0} / {comp.teamCount || 0}</div>
              </div>
              <div className="p-3 rounded-xl bg-[var(--surface)] border border-[var(--border)]">
                <div className="text-[10.5px] uppercase font-bold text-[var(--text-secondary)] flex items-center gap-1">
                  <Gift className="w-3.5 h-3.5 text-amber-500" /> Prize Pool
                </div>
                <div className="font-extrabold mt-0.5">{comp.prizePool || 'Certificates & Prizes'}</div>
              </div>
            </div>

            <button
              type="button"
              onClick={handleParticipate}
              className="px-7 py-3.5 rounded-2xl bg-gradient-to-r from-[#6C63FF] to-[#4F46E5] hover:opacity-95 text-white font-bold text-[14px] flex items-center justify-center gap-2 shadow-md shrink-0 cursor-pointer"
            >
              <Rocket className="w-4 h-4" />
              {isAuthenticated ? 'Form / Join Team' : 'Register to Participate'}
            </button>
          </div>
        </div>

        {/* Microsite Tabs */}
        <div className="flex flex-wrap gap-2">
          {[
            { id: 'overview', label: 'Overview & Rules', icon: ShieldCheck },
            { id: 'problems', label: `Problem Statements (${(comp.problems || []).length})`, icon: FileText },
            ...(comp.resultsPublished && comp.winners?.length > 0
              ? [{ id: 'winners', label: 'Winners & Results', icon: Award }]
              : []),
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`px-4 py-2 rounded-full text-[13px] font-bold border flex items-center gap-2 transition cursor-pointer ${
                tab === t.id
                  ? 'bg-[var(--text-primary)] text-[var(--background)] border-transparent'
                  : 'bg-[var(--card)] border-[var(--border)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              <t.icon className="w-4 h-4" /> {t.label}
            </button>
          ))}
        </div>

        {/* Tab Content */}
        {tab === 'overview' && (
          <div className="grid lg:grid-cols-[1.5fr_1fr] gap-6">
            <div className="rounded-[24px] bg-[var(--card)] border border-[var(--border)] p-6 space-y-5">
              <div>
                <h2 className="text-[18px] font-extrabold mb-2">About this Hackathon</h2>
                <p className="text-[14px] text-[var(--text-secondary)] leading-relaxed whitespace-pre-line">
                  {comp.description}
                </p>
              </div>
              {comp.rules && (
                <div className="pt-4 border-t border-[var(--border)]">
                  <h3 className="text-[16px] font-extrabold mb-2">Rules &amp; Guidelines</h3>
                  <p className="text-[13.5px] text-[var(--text-secondary)] leading-relaxed whitespace-pre-line">
                    {comp.rules}
                  </p>
                </div>
              )}
            </div>

            <div className="space-y-4">
              <div className="rounded-[24px] bg-[var(--card)] border border-[var(--border)] p-6 space-y-3">
                <h3 className="text-[16px] font-extrabold">Eligibility</h3>
                <p className="text-[13px] text-[var(--text-secondary)] leading-relaxed">
                  {comp.eligibility || 'Open to students, developers, designers, and innovators across India.'}
                </p>
              </div>
              <div className="rounded-[24px] bg-[var(--card)] border border-[var(--border)] p-6 space-y-2.5 text-[13px]">
                <h3 className="text-[16px] font-extrabold mb-1">Timeline</h3>
                <div className="flex justify-between py-1.5 border-b border-[var(--border)]/60">
                  <span className="text-[var(--text-secondary)]">Registration Opens</span>
                  <span className="font-bold">{formatDate(comp.registrationStart)}</span>
                </div>
                <div className="flex justify-between py-1.5 border-b border-[var(--border)]/60">
                  <span className="text-[var(--text-secondary)]">Registration Closes</span>
                  <span className="font-bold">{formatDate(comp.registrationEnd)}</span>
                </div>
                <div className="flex justify-between py-1.5 border-b border-[var(--border)]/60">
                  <span className="text-[var(--text-secondary)]">Hackathon Starts</span>
                  <span className="font-bold">{formatDate(comp.startDate)}</span>
                </div>
                <div className="flex justify-between py-1.5">
                  <span className="text-[var(--text-secondary)]">Submission Ends</span>
                  <span className="font-bold">{formatDate(comp.endDate)}</span>
                </div>
              </div>
            </div>
          </div>
        )}

        {tab === 'problems' && (
          <div className="space-y-4">
            {(comp.problems || []).length === 0 ? (
              <div className="rounded-[24px] bg-[var(--card)] border border-dashed border-[var(--border)] p-10 text-center text-[13px] text-[var(--text-secondary)]">
                Problem statements will be announced soon by the organizer.
              </div>
            ) : (
              (comp.problems || []).map((p) => (
                <div key={p._id} className="rounded-[24px] bg-[var(--card)] border border-[var(--border)] p-6 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-[#6C63FF]/10 text-[#6C63FF]">
                      {p.category || 'Challenge'}
                    </span>
                    {p.prize && (
                      <span className="text-[12px] font-bold text-amber-600 flex items-center gap-1">
                        <Gift className="w-3.5 h-3.5" /> {p.prize}
                      </span>
                    )}
                  </div>
                  <h3 className="text-[18px] font-extrabold">{p.title}</h3>
                  <p className="text-[13.5px] text-[var(--text-secondary)] leading-relaxed">{p.description}</p>
                  {p.requiredSkills?.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 pt-2">
                      {p.requiredSkills.map((s, idx) => (
                        <span
                          key={idx}
                          className="px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-[var(--surface)] border border-[var(--border)]"
                        >
                          {s.name || s}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        )}

        {tab === 'winners' && comp.winners?.length > 0 && (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {comp.winners.map((w, idx) => (
              <div key={idx} className="rounded-[24px] bg-[var(--card)] border border-amber-500/30 p-6 space-y-2">
                <div className="text-[12px] font-extrabold uppercase text-amber-600 flex items-center gap-1.5">
                  <Award className="w-4 h-4" /> Rank #{w.rank}
                </div>
                <div className="text-[18px] font-extrabold">{w.teamName || 'Winning Team'}</div>
                {w.projectTitle && (
                  <div className="text-[13px] text-[var(--text-secondary)]">{w.projectTitle}</div>
                )}
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
