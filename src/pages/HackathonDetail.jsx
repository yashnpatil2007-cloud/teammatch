import { useState, useEffect } from 'react';
import { useParams, Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  Trophy,
  Users,
  Calendar,
  BadgeCheck,
  Share2,
  Check,
  FileText,
  Award,
  Gift,
  AlertCircle,
  MessageSquare,
  Send,
  Heart,
  Globe,
  MapPin,
  Home,
  Mail,
  Phone,
  Star,
  ChevronDown,
  ChevronUp,
  Clock,
  Flag,
  Plus,
  ExternalLink,
  Megaphone,
  Info,
} from 'lucide-react';
import { competitionApi, errMsg, resolveFileUrl } from '../services/api';
import { useAuth } from '../context/AuthContext';
import BrandLogo from '../components/ui/BrandLogo';
import Avatar from '../components/ui/Avatar';
import HackathonPostCard from '../components/hackathons/HackathonPostCard';
import CreatePostModal from '../components/hackathons/CreatePostModal';
import { setPageSeo } from '../utils/seo';

const formatDate = (d) => {
  if (!d) return 'TBA';
  try {
    return new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
  } catch {
    return 'TBA';
  }
};

const getDayMonth = (d) => {
  if (!d) return { day: '--', mon: 'TBA' };
  try {
    const dt = new Date(d);
    return {
      day: dt.getDate(),
      mon: dt.toLocaleDateString('en-IN', { month: 'short' }),
    };
  } catch {
    return { day: '--', mon: 'TBA' };
  }
};

const getTimeLeftBadge = (comp) => {
  if (comp.status === 'closed') return 'Closed';
  const target = comp.registrationEnd || comp.endDate;
  if (!target) return comp.status === 'ongoing' ? 'Live Now' : 'Open';
  const diffMs = new Date(target).getTime() - Date.now();
  if (diffMs <= 0) return comp.status === 'ongoing' ? 'Ongoing' : 'Ended';
  const days = Math.ceil(diffMs / 86400000);
  if (days >= 60) return `${Math.round(days / 30)} Months Left`;
  if (days >= 30) return '1 Month Left';
  if (days === 1) return '1 Day Left';
  return `${days} Days Left`;
};

const SECTION_TABS = [
  { id: 'timeline', label: 'Stages & Timeline' },
  { id: 'details', label: 'Details' },
  { id: 'dates', label: 'Dates & Deadlines' },
  { id: 'prizes', label: 'Prizes' },
  { id: 'posts', label: 'Posts' },
  { id: 'reviews', label: 'Reviews' },
  { id: 'discussions', label: 'FAQs & Discussions' },
];

export default function HackathonDetail() {
  const { id } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { isAuthenticated, user } = useAuth();

  const [comp, setComp] = useState(null);
  const [allOpen, setAllOpen] = useState([]);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState('');

  const [activeNav, setActiveNav] = useState('timeline');
  const [copied, setCopied] = useState(false);
  const [expandedDetails, setExpandedDetails] = useState(false);
  const [postModalOpen, setPostModalOpen] = useState(false);

  // Discussions state
  const [discText, setDiscText] = useState('');
  const [discTag, setDiscTag] = useState('looking_for_team');
  const [discBusy, setDiscBusy] = useState(false);
  const [discErr, setDiscErr] = useState('');
  const [replyTexts, setReplyTexts] = useState({});
  const [openFaqIdx, setOpenFaqIdx] = useState(0);

  // Reviews state
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewText, setReviewText] = useState('');
  const [reviewBusy, setReviewBusy] = useState(false);
  const [reviewErr, setReviewErr] = useState('');

  const canPost =
    isAuthenticated &&
    user &&
    comp &&
    (user.role === 'admin' ||
      user.role === 'super_admin' ||
      (user.role === 'entity_admin' && String(user.entityId) === String(comp.entityId)) ||
      (user.role === 'organizer' &&
        (String(comp.organizer) === String(user._id) ||
          String(comp.createdBy) === String(user._id) ||
          (comp.assignedOrganizers || []).map(String).includes(String(user._id)))));

  useEffect(() => {
    let active = true;
    setLoading(true);
    setErr('');
    Promise.all([
      competitionApi.get(id),
      competitionApi.listOpen().catch(() => []),
    ])
      .then(([data, openList]) => {
        if (!active) return;
        setComp(data);
        setAllOpen(Array.isArray(openList) ? openList : []);
        setPageSeo({
          title: `${data.title} — Open Hackathon | TeamMatch`,
          description: (data.description || 'Explore rules, timeline, posts, and team registration on TeamMatch.').slice(0, 155),
        });
        const targetTab = searchParams.get('tab');
        if (targetTab) {
          setTimeout(() => {
            const el = document.getElementById(targetTab);
            if (el) {
              el.scrollIntoView({ behavior: 'smooth', block: 'start' });
              setActiveNav(targetTab);
            }
          }, 220);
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
  }, [id]); // eslint-disable-line

  const scrollToSection = (sectionId) => {
    setActiveNav(sectionId);
    const el = document.getElementById(sectionId);
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleShare = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
      if (comp?._id) {
        const res = await competitionApi.recordShare(comp._id);
        setComp((prev) => (prev ? { ...prev, sharesCount: res.sharesCount } : prev));
      }
    } catch {
      // ignore
    }
  };

  const handleToggleLike = async () => {
    if (!isAuthenticated) {
      navigate('/login');
      return;
    }
    try {
      const res = await competitionApi.toggleLike(comp._id);
      setComp((prev) => (prev ? { ...prev, likedByMe: res.liked, likesCount: res.likesCount } : prev));
    } catch {
      // ignore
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

  const handleAddReview = async (e) => {
    e.preventDefault();
    if (!reviewText.trim()) return;
    setReviewBusy(true);
    setReviewErr('');
    try {
      const res = await competitionApi.addReview(comp._id, { rating: reviewRating, comment: reviewText.trim() });
      setComp((prev) => ({
        ...prev,
        reviews: res.reviews,
        avgRating: res.avgRating,
        reviewsCount: res.reviewsCount,
      }));
      setReviewText('');
    } catch (ex) {
      setReviewErr(errMsg(ex));
    } finally {
      setReviewBusy(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[var(--background)] flex flex-col items-center justify-center gap-3">
        <div className="w-9 h-9 rounded-full border-3 border-[var(--border)] border-t-[#0A66C2] animate-spin" />
        <span className="text-[13px] font-semibold text-[var(--text-secondary)]">Loading hackathon details...</span>
      </div>
    );
  }

  if (err || !comp) {
    return (
      <div className="min-h-screen bg-[var(--background)] flex items-center justify-center p-6">
        <div className="max-w-md w-full rounded-2xl bg-[var(--card)] border border-[var(--border)] p-8 text-center space-y-4">
          <AlertCircle className="w-11 h-11 text-red-500 mx-auto" />
          <h2 className="text-[20px] font-extrabold">Hackathon Unavailable</h2>
          <p className="text-[13px] text-[var(--text-secondary)]">{err || 'This hackathon could not be found.'}</p>
          <Link
            to="/hackathons"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#0A66C2] text-white text-[13px] font-bold"
          >
            <ArrowLeft className="w-4 h-4" /> Back to Open Hackathons
          </Link>
        </div>
      </div>
    );
  }

  const related = allOpen.filter((c) => c._id !== comp._id).slice(0, 3);
  const featured = allOpen.filter((c) => c._id !== comp._id && c.status !== 'closed').slice(0, 5);
  const timeLeftLabel = getTimeLeftBadge(comp);
  const thumb = comp.bannerUrl || comp.entityLogoUrl || '';
  const descText = comp.description || '';
  const isLongDesc = descText.length > 420;
  const shownDesc = isLongDesc && !expandedDetails ? `${descText.slice(0, 420)}...` : descText;

  return (
    <div className="min-h-screen bg-[var(--background)] text-[var(--text-primary)] flex flex-col">
      {/* Unstop-Style Sticky Section-Jump Top Navbar */}
      <header className="sticky top-0 z-40 bg-[var(--card)]/95 backdrop-blur-xl border-b border-[var(--border)]">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 h-[60px] flex items-center justify-between gap-4">
          <Link to="/hackathons" className="flex items-center gap-2 shrink-0">
            <BrandLogo size="sm" wordmarkClassName="text-[15px] hidden sm:inline" />
          </Link>

          <nav className="hidden lg:flex items-center gap-1 h-full overflow-x-auto">
            <button
              type="button"
              onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
              className="px-3 h-full flex items-center text-[var(--text-secondary)] hover:text-[#0A66C2] cursor-pointer"
              title="Top"
            >
              <Home className="w-4 h-4" />
            </button>
            {SECTION_TABS.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => scrollToSection(t.id)}
                className={`px-3 h-full flex items-center text-[13px] font-semibold border-b-2 transition whitespace-nowrap cursor-pointer ${
                  activeNav === t.id
                    ? 'border-[#0A66C2] text-[#0A66C2]'
                    : 'border-transparent text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                {t.label}
              </button>
            ))}
          </nav>

          <div className="flex items-center gap-2 shrink-0">
            <Link
              to="/hackathons"
              className="lg:hidden inline-flex items-center gap-1 px-3 py-1.5 rounded-full border border-[var(--border)] text-[12px] font-semibold"
            >
              <ArrowLeft className="w-3.5 h-3.5" /> Back
            </Link>
            {isAuthenticated && user ? (
              <Link to="/dashboard">
                <Avatar user={user} size="sm" />
              </Link>
            ) : (
              <Link
                to="/login"
                className="px-4 py-1.5 rounded-full bg-[#0A66C2] text-white text-[12px] font-bold"
              >
                Login
              </Link>
            )}
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-[1280px] w-full mx-auto px-4 sm:px-6 py-6">
        <div className="grid lg:grid-cols-[1fr_320px] gap-6 items-start">
          {/* LEFT SCROLLABLE CONTENT */}
          <div className="space-y-5 min-w-0">
            {/* Hero Overview Card */}
            <section className="rounded-2xl bg-[var(--card)] border border-[var(--border)] overflow-hidden shadow-[0_2px_12px_rgba(15,23,42,0.04)] border-t-4 border-t-[#0A66C2]">
              {comp.bannerUrl && (
                <div className="h-44 sm:h-60 w-full overflow-hidden border-b border-[var(--border)] bg-black/5">
                  <img src={resolveFileUrl(comp.bannerUrl)} alt={comp.title} onError={(e) => { e.currentTarget.parentElement.style.display = 'none'; }} className="w-full h-full object-cover" />
                </div>
              )}
              <div className="p-6 space-y-4">
                <div className="flex items-start justify-between gap-4">
                  <div className="space-y-2 min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2 text-[12px] font-semibold text-[var(--text-secondary)]">
                      <span className="inline-flex items-center gap-1">
                        {comp.mode === 'Offline' ? <MapPin className="w-3.5 h-3.5 text-[#0A66C2]" /> : <Globe className="w-3.5 h-3.5 text-[#0A66C2]" />}
                        {comp.mode || 'Online'}
                      </span>
                      <span className="px-2 py-0.5 rounded-full text-[10.5px] font-bold uppercase bg-emerald-500/12 text-emerald-700 dark:text-emerald-300">
                        {comp.status}
                      </span>
                    </div>
                    <h1 className="text-[24px] sm:text-[30px] font-extrabold tracking-tight leading-tight">
                      {comp.title}
                    </h1>
                    <div className="flex flex-wrap items-center gap-1.5 text-[14px] text-[var(--text-secondary)]">
                      <span className="font-medium">{comp.entityName || 'TeamMatch Open Host'}</span>
                      {comp.entityVerified && <BadgeCheck className="w-4 h-4 text-[#0A66C2]" />}
                    </div>
                  </div>

                  {/* Right Actions + Square Logo */}
                  <div className="flex flex-col items-end gap-3 shrink-0">
                    <div className="flex items-center gap-1.5 text-[var(--text-secondary)]">
                      <button
                        type="button"
                        onClick={handleToggleLike}
                        className={`p-2 rounded-full border border-[var(--border)] transition cursor-pointer ${
                          comp.likedByMe ? 'text-rose-600 bg-rose-500/10 border-rose-500/30' : 'hover:bg-[var(--surface)]'
                        }`}
                        title="Like hackathon"
                      >
                        <Heart className={`w-4 h-4 ${comp.likedByMe ? 'fill-rose-500 text-rose-500' : ''}`} />
                      </button>
                      <button
                        type="button"
                        onClick={handleShare}
                        className="p-2 rounded-full border border-[var(--border)] hover:bg-[var(--surface)] transition cursor-pointer"
                        title="Copy share link"
                      >
                        {copied ? <Check className="w-4 h-4 text-emerald-500" /> : <Share2 className="w-4 h-4" />}
                      </button>
                    </div>
                    <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl border border-[var(--border)] bg-gradient-to-br from-[#6C63FF]/10 to-sky-500/10 overflow-hidden flex items-center justify-center">
                      {thumb ? (
                        <img src={resolveFileUrl(thumb)} alt={comp.title} onError={(e) => { e.currentTarget.style.display = 'none'; }} className="w-full h-full object-cover" />
                      ) : (
                        <Trophy className="w-8 h-8 text-[#6C63FF]" />
                      )}
                    </div>
                  </div>
                </div>

                {/* Team Size + Category Row */}
                <div className="flex flex-wrap items-center gap-4 pt-2 border-t border-[var(--border)]/60">
                  <div className="flex items-center gap-2.5">
                    <div className="w-9 h-9 rounded-xl bg-[var(--surface)] border border-[var(--border)] flex items-center justify-center">
                      <Users className="w-4 h-4 text-[var(--text-secondary)]" />
                    </div>
                    <div className="text-[12px]">
                      <div className="font-bold text-[var(--text-primary)]">Team Size</div>
                      <div className="text-[var(--text-secondary)]">{comp.teamSizeMin || 2} - {comp.teamSizeMax || 5} Members</div>
                    </div>
                  </div>

                  {comp.prizePool && (
                    <div className="flex items-center gap-2.5">
                      <div className="w-9 h-9 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center">
                        <Gift className="w-4 h-4 text-emerald-600" />
                      </div>
                      <div className="text-[12px]">
                        <div className="font-bold text-[var(--text-primary)]">Prize Pool</div>
                        <div className="text-emerald-700 dark:text-emerald-400 font-bold">{comp.prizePool}</div>
                      </div>
                    </div>
                  )}

                  <div className="flex flex-wrap gap-1.5 ml-auto">
                    <span className="px-3 py-1 rounded-full bg-[var(--surface)] border border-[var(--border)] text-[11.5px] font-medium">
                      {comp.category || 'Software Development'}
                    </span>
                    <span className="px-3 py-1 rounded-full bg-[var(--surface)] border border-[var(--border)] text-[11.5px] font-medium">
                      {comp.fee || 'Free'}
                    </span>
                  </div>
                </div>
              </div>
            </section>

            {/* STAGES AND TIMELINES */}
            <section id="timeline" className="scroll-mt-20 rounded-2xl bg-[var(--card)] border border-[var(--border)] p-6 space-y-5">
              <h2 className="text-[18px] font-extrabold border-l-4 border-[#0A66C2] pl-3">Stages and Timelines</h2>

              {(comp.rounds || []).length === 0 ? (
                <div className="p-6 rounded-xl bg-[var(--surface)]/60 border border-dashed border-[var(--border)] text-[13px] text-[var(--text-secondary)] text-center">
                  Detailed rounds will be published by the organizer soon. Check Important Dates below for key deadlines.
                </div>
              ) : (
                <div className="relative pl-14 space-y-5">
                  <div className="absolute left-[22px] top-4 bottom-4 w-px border-l border-dashed border-[var(--border)]" />
                  {(comp.rounds || []).map((r, idx) => {
                    const dm = getDayMonth(r.startDate || comp.startDate);
                    const isLive = r.status === 'active';
                    return (
                      <div key={r._id || idx} className="relative">
                        {/* Date Square Badge */}
                        <div className="absolute -left-14 top-1 w-11 rounded-xl border border-[var(--border)] bg-[var(--card)] overflow-hidden text-center shadow-xs">
                          <div className={`text-[10px] font-bold py-0.5 uppercase ${isLive ? 'bg-emerald-600 text-white' : 'bg-[var(--text-primary)] text-[var(--background)]'}`}>
                            {dm.mon}
                          </div>
                          <div className="text-[13px] font-extrabold py-0.5">{dm.day}</div>
                        </div>

                        <div className="text-[11.5px] font-semibold text-[var(--text-secondary)] mb-1.5">
                          <span className={isLive ? 'text-emerald-600 font-bold' : ''}>{formatDate(r.startDate)}</span>
                          {r.endDate ? ` → ${formatDate(r.endDate)}` : ''}
                        </div>

                        <div className="rounded-xl border border-[var(--border)] bg-[var(--card)] p-4 space-y-2 shadow-[0_1px_4px_rgba(15,23,42,0.03)]">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <h3 className="font-extrabold text-[15px]">{r.name}</h3>
                            <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10.5px] font-bold uppercase ${
                              isLive
                                ? 'bg-emerald-500/12 text-emerald-700'
                                : r.status === 'completed'
                                ? 'bg-[#0A66C2]/12 text-[#0A66C2]'
                                : 'bg-[var(--surface)] text-[var(--text-secondary)]'
                            }`}>
                              {isLive && <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />}
                              {isLive ? 'Live' : r.status || 'Upcoming'}
                            </span>
                          </div>
                          {r.description && (
                            <p className="text-[13px] text-[var(--text-secondary)] leading-relaxed whitespace-pre-line">
                              {r.description}
                            </p>
                          )}
                          {(r.link || (idx === 0 && comp.whatsappGroupUrl)) && (
                            <a
                              href={r.link || comp.whatsappGroupUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1.5 text-[12px] font-bold text-[#0A66C2] hover:underline pt-1"
                            >
                              <ExternalLink className="w-3.5 h-3.5" />
                              {r.link ? 'Open Round Link / Template' : 'Join WhatsApp Community Group'}
                            </a>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>

            {/* DETAILS & PROBLEM STATEMENTS */}
            <section id="details" className="scroll-mt-20 rounded-2xl bg-[var(--card)] border border-[var(--border)] p-6 space-y-5">
              <h2 className="text-[18px] font-extrabold border-l-4 border-[#0A66C2] pl-3">
                All that you need to know about {comp.title}
              </h2>
              <div className="space-y-3 text-[14px] text-[var(--text-secondary)] leading-relaxed whitespace-pre-line">
                <p>{shownDesc}</p>
                {isLongDesc && (
                  <button
                    type="button"
                    onClick={() => setExpandedDetails((x) => !x)}
                    className="inline-flex items-center gap-1 text-[#0A66C2] font-bold text-[13px] cursor-pointer"
                  >
                    {expandedDetails ? (
                      <>Show Less <ChevronUp className="w-4 h-4" /></>
                    ) : (
                      <>Read More <ChevronDown className="w-4 h-4" /></>
                    )}
                  </button>
                )}
              </div>

              {comp.rules && (
                <div className="pt-4 border-t border-[var(--border)]/70 space-y-1.5">
                  <h3 className="font-extrabold text-[15px]">Rules &amp; Guidelines</h3>
                  <p className="text-[13.5px] text-[var(--text-secondary)] whitespace-pre-line leading-relaxed">{comp.rules}</p>
                </div>
              )}

              {(comp.problems || []).length > 0 && (
                <div className="pt-4 border-t border-[var(--border)]/70 space-y-3">
                  <h3 className="font-extrabold text-[15px] flex items-center gap-1.5">
                    <FileText className="w-4 h-4 text-[#0A66C2]" /> Problem Statements ({comp.problems.length})
                  </h3>
                  <div className="grid gap-3">
                    {comp.problems.map((p) => (
                      <div key={p._id} className="p-4 rounded-xl bg-[var(--surface)]/60 border border-[var(--border)] space-y-1.5">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="font-bold text-[14px]">{p.title}</span>
                          {p.category && (
                            <span className="px-2 py-0.5 rounded-full text-[10.5px] font-bold bg-[#0A66C2]/10 text-[#0A66C2]">
                              {p.category}
                            </span>
                          )}
                        </div>
                        <p className="text-[12.5px] text-[var(--text-secondary)] leading-relaxed">{p.description}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </section>

            {/* IMPORTANT DATES & CONTACT ORGANISERS */}
            <section id="dates" className="scroll-mt-20 rounded-2xl bg-[var(--card)] border border-[var(--border)] p-6 space-y-6">
              <div className="space-y-4">
                <h2 className="text-[18px] font-extrabold border-l-4 border-[#0A66C2] pl-3">
                  Important dates &amp; deadlines
                </h2>
                <div className="grid sm:grid-cols-2 gap-3">
                  {[
                    { label: 'Registration Opens', date: comp.registrationStart },
                    { label: 'Registration Deadline', date: comp.registrationEnd },
                    { label: 'Hackathon Starts', date: comp.startDate },
                    { label: 'Final Submission Ends', date: comp.endDate },
                  ].map((item) => {
                    const dm = getDayMonth(item.date);
                    return (
                      <div key={item.label} className="flex items-center gap-3 p-3.5 rounded-xl bg-[var(--surface)]/60 border border-[var(--border)]">
                        <div className="w-12 h-12 rounded-xl overflow-hidden border border-[var(--border)] bg-[var(--card)] text-center shrink-0 flex flex-col justify-center">
                          <div className="bg-[#0A66C2] text-white text-[10px] font-bold uppercase py-0.5">{dm.mon}</div>
                          <div className="text-[14px] font-extrabold">{dm.day}</div>
                        </div>
                        <div className="min-w-0">
                          <div className="text-[12.5px] font-bold text-[var(--text-primary)]">{formatDate(item.date)}</div>
                          <div className="text-[12px] text-[var(--text-secondary)]">{item.label}</div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="pt-5 border-t border-[var(--border)]/70 space-y-3">
                <h3 className="text-[16px] font-extrabold border-l-4 border-[#0A66C2] pl-3">Contact the organisers</h3>
                <div className="grid sm:grid-cols-2 gap-3">
                  <div className="flex items-center gap-3 p-3.5 rounded-xl bg-[var(--surface)]/60 border border-[var(--border)]">
                    <Avatar
                      user={{
                        _id: comp.organizerDetails?._id || comp._id,
                        name: comp.entityName || comp.organizerDetails?.name || 'Organizer',
                        avatar: comp.organizerDetails?.avatar || '',
                      }}
                      size="md"
                    />
                    <div className="min-w-0 text-[12px]">
                      <div className="font-bold text-[var(--text-primary)] truncate">
                        {comp.entityName || comp.organizerDetails?.name || 'Organizer Team'}
                      </div>
                      {comp.contactEmail && (
                        <a href={`mailto:${comp.contactEmail}`} className="flex items-center gap-1 text-[#0A66C2] hover:underline truncate">
                          <Mail className="w-3 h-3 shrink-0" /> {comp.contactEmail}
                        </a>
                      )}
                      {comp.contactPhone && (
                        <div className="flex items-center gap-1 text-[var(--text-secondary)]">
                          <Phone className="w-3 h-3 shrink-0" /> {comp.contactPhone}
                        </div>
                      )}
                    </div>
                  </div>
                  {comp.whatsappGroupUrl && (
                    <a
                      href={comp.whatsappGroupUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-3 p-3.5 rounded-xl bg-emerald-500/8 border border-emerald-500/25 hover:bg-emerald-500/12 transition"
                    >
                      <div className="w-10 h-10 rounded-full bg-emerald-600 text-white flex items-center justify-center shrink-0">
                        <ExternalLink className="w-4 h-4" />
                      </div>
                      <div className="text-[12.5px]">
                        <div className="font-bold text-emerald-700 dark:text-emerald-300">Official Community Group</div>
                        <div className="text-[11.5px] text-[var(--text-secondary)]">Join WhatsApp / Updates Channel</div>
                      </div>
                    </a>
                  )}
                </div>
              </div>
            </section>

            {/* REWARDS & PRIZES */}
            <section id="prizes" className="scroll-mt-20 rounded-2xl bg-[var(--card)] border border-[var(--border)] p-6 space-y-4">
              <h2 className="text-[18px] font-extrabold border-l-4 border-[#0A66C2] pl-3">Rewards and Prizes</h2>
              <p className="text-[13px] text-[var(--text-secondary)]">
                {comp.prizePool
                  ? `Exciting rewards worth ${comp.prizePool}, verified certificates, and recognition for top teams.`
                  : 'Verified digital certificates, leaderboard recognition, and exclusive rewards for winners.'}
              </p>
              <div className="p-4 rounded-xl border border-[var(--border)] bg-[var(--surface)]/50 flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-[#0A66C2]/15 to-amber-500/15 flex items-center justify-center">
                    <Gift className="w-6 h-6 text-[#0A66C2]" />
                  </div>
                  <div>
                    <div className="font-extrabold text-[15px]">{comp.prizePool || 'Participation Certificate & Recognition'}</div>
                    <div className="text-[12px] text-[var(--text-secondary)]">Awarded to eligible participating &amp; winning teams</div>
                  </div>
                </div>
                <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[var(--card)] border border-[var(--border)] text-[12px] font-bold">
                  <Award className="w-4 h-4 text-amber-500" /> Certificate
                </span>
              </div>

              {comp.resultsPublished && comp.winners?.length > 0 && (
                <div className="grid sm:grid-cols-3 gap-3 pt-2">
                  {comp.winners.map((w, idx) => (
                    <div key={idx} className="p-4 rounded-xl border border-amber-500/30 bg-amber-500/5 space-y-1">
                      <div className="text-[11px] font-extrabold text-amber-600 uppercase">Rank #{w.rank}</div>
                      <div className="font-extrabold text-[15px]">{w.teamName}</div>
                      {w.projectTitle && <div className="text-[12px] text-[var(--text-secondary)]">{w.projectTitle}</div>}
                    </div>
                  ))}
                </div>
              )}
            </section>

            {/* ORGANIZER PHOTO POSTS (INSTA / FB / TWITTER STYLE) */}
            <section id="posts" className="scroll-mt-20 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="text-[18px] font-extrabold border-l-4 border-[#0A66C2] pl-3">
                  Posts &amp; Updates ({(comp.posts || []).length})
                </h2>
                {canPost && (
                  <button
                    type="button"
                    onClick={() => setPostModalOpen(true)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#0A66C2] hover:bg-[#004182] text-white text-[12.5px] font-bold cursor-pointer"
                  >
                    <Plus className="w-4 h-4" /> Create Post
                  </button>
                )}
              </div>

              {(comp.posts || []).length === 0 ? (
                <div className="rounded-2xl bg-[var(--card)] border border-dashed border-[var(--border)] p-8 text-center space-y-2">
                  <Megaphone className="w-8 h-8 text-[#0A66C2] mx-auto opacity-75" />
                  <div className="font-bold text-[14px]">No photo updates posted yet</div>
                  <p className="text-[12.5px] text-[var(--text-secondary)]">
                    Organizers can publish posters, round highlights, and announcements with likes, comments &amp; shares here.
                  </p>
                </div>
              ) : (
                <div className="space-y-4">
                  {(comp.posts || []).map((post) => (
                    <HackathonPostCard
                      key={post._id}
                      post={post}
                      showCompetitionLink={false}
                      onUpdated={(next) =>
                        setComp((prev) => ({
                          ...prev,
                          posts: (prev.posts || []).map((p) => (p._id === next._id ? { ...p, ...next } : p)),
                        }))
                      }
                      onDeleted={(deletedId) =>
                        setComp((prev) => ({
                          ...prev,
                          posts: (prev.posts || []).filter((p) => p._id !== deletedId),
                        }))
                      }
                    />
                  ))}
                </div>
              )}
            </section>

            {/* RELATED OPPORTUNITIES */}
            {related.length > 0 && (
              <section className="rounded-2xl bg-[var(--card)] border border-[var(--border)] p-6 space-y-4">
                <h2 className="text-[18px] font-extrabold border-l-4 border-[#0A66C2] pl-3">Related Opportunities</h2>
                <div className="grid sm:grid-cols-3 gap-3">
                  {related.map((rel) => {
                    const rThumb = rel.bannerUrl || rel.entityLogoUrl || '';
                    return (
                      <Link
                        key={rel._id}
                        to={`/hackathons/${rel._id}`}
                        className="p-4 rounded-xl border border-[var(--border)] bg-[var(--surface)]/40 hover:border-[#0A66C2]/50 transition space-y-2.5"
                      >
                        <div className="w-11 h-11 rounded-xl border border-[var(--border)] bg-[var(--card)] overflow-hidden flex items-center justify-center">
                          {rThumb ? (
                            <img src={resolveFileUrl(rThumb)} alt={rel.title} onError={(e) => { e.currentTarget.style.display = 'none'; }} className="w-full h-full object-cover" />
                          ) : (
                            <Trophy className="w-5 h-5 text-[#6C63FF]" />
                          )}
                        </div>
                        <div className="font-bold text-[13.5px] leading-snug line-clamp-2">{rel.title}</div>
                        <div className="text-[11.5px] text-[var(--text-secondary)] truncate">{rel.entityName || 'Open Event'}</div>
                      </Link>
                    );
                  })}
                </div>
              </section>
            )}

            {/* FEEDBACK & RATING */}
            <section id="reviews" className="scroll-mt-20 rounded-2xl bg-[var(--card)] border border-[var(--border)] p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-[18px] font-extrabold border-l-4 border-[#0A66C2] pl-3">Feedback &amp; Rating</h2>
                {comp.reviewsCount > 0 && (
                  <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500/12 text-amber-700 text-[12.5px] font-bold">
                    <Star className="w-3.5 h-3.5 fill-amber-500 text-amber-500" />
                    {comp.avgRating} / 5 ({comp.reviewsCount})
                  </div>
                )}
              </div>

              {isAuthenticated ? (
                <form onSubmit={handleAddReview} className="p-4 rounded-xl bg-[var(--surface)]/60 border border-[var(--border)] space-y-3">
                  <div className="flex items-center gap-1.5">
                    <span className="text-[12.5px] font-semibold mr-2">Your Rating:</span>
                    {[1, 2, 3, 4, 5].map((num) => (
                      <button
                        key={num}
                        type="button"
                        onClick={() => setReviewRating(num)}
                        className="p-0.5 cursor-pointer"
                      >
                        <Star className={`w-5 h-5 ${num <= reviewRating ? 'fill-amber-400 text-amber-400' : 'text-[var(--border)]'}`} />
                      </button>
                    ))}
                  </div>
                  <div className="flex flex-col sm:flex-row gap-2">
                    <input
                      value={reviewText}
                      onChange={(e) => setReviewText(e.target.value)}
                      placeholder="Write a review about this hackathon..."
                      className="flex-1 px-3.5 py-2 rounded-xl border border-[var(--border)] bg-[var(--card)] text-[13px] outline-none"
                    />
                    <button
                      type="submit"
                      disabled={reviewBusy || !reviewText.trim()}
                      className="px-4 py-2 rounded-xl bg-[#0A66C2] text-white text-[12.5px] font-bold disabled:opacity-50 cursor-pointer"
                    >
                      {reviewBusy ? 'Saving...' : 'Submit Review'}
                    </button>
                  </div>
                  {reviewErr && <div className="text-[12px] text-red-500">{reviewErr}</div>}
                </form>
              ) : (
                <div className="p-5 rounded-xl bg-[var(--surface)]/60 border border-[var(--border)] text-center space-y-1.5">
                  <div className="font-bold text-[13.5px]">Write a review</div>
                  <p className="text-[12px] text-[var(--text-secondary)]">
                    <Link to="/login" className="text-[#0A66C2] font-bold hover:underline">Sign in</Link> to share your feedback and rating.
                  </p>
                </div>
              )}

              {(comp.reviews || []).length > 0 && (
                <div className="space-y-2.5">
                  {comp.reviews.map((rev) => (
                    <div key={rev._id} className="p-3.5 rounded-xl border border-[var(--border)] bg-[var(--surface)]/30 space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <Avatar user={{ _id: rev.userId, name: rev.userName, avatar: rev.userAvatar }} size="xs" />
                          <span className="font-bold text-[12.5px]">{rev.userName}</span>
                        </div>
                        <div className="flex items-center gap-0.5">
                          {[1, 2, 3, 4, 5].map((n) => (
                            <Star key={n} className={`w-3.5 h-3.5 ${n <= rev.rating ? 'fill-amber-400 text-amber-400' : 'text-[var(--border)]'}`} />
                          ))}
                        </div>
                      </div>
                      <p className="text-[13px] text-[var(--text-secondary)]">{rev.comment}</p>
                    </div>
                  ))}
                </div>
              )}
            </section>

            {/* FAQs & DISCUSSIONS */}
            <section id="discussions" className="scroll-mt-20 rounded-2xl bg-[var(--card)] border border-[var(--border)] p-6 space-y-5">
              <h2 className="text-[18px] font-extrabold border-l-4 border-[#0A66C2] pl-3">
                Frequently Asked Questions / Discussions
              </h2>

              {(comp.faqs || []).length > 0 && (
                <div className="space-y-2">
                  {comp.faqs.map((f, idx) => (
                    <div key={f._id || idx} className="rounded-xl border border-[var(--border)] overflow-hidden">
                      <button
                        type="button"
                        onClick={() => setOpenFaqIdx(openFaqIdx === idx ? -1 : idx)}
                        className="w-full px-4 py-3 text-left font-bold text-[13.5px] flex items-center justify-between gap-3 cursor-pointer"
                      >
                        <span>{f.question}</span>
                        <span className="text-[#0A66C2] text-[18px] leading-none">{openFaqIdx === idx ? '−' : '+'}</span>
                      </button>
                      {openFaqIdx === idx && (
                        <div className="px-4 pb-3 pt-2 border-t border-[var(--border)]/60 text-[13px] text-[var(--text-secondary)]">
                          {f.answer}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}

              {/* Discussion Composer */}
              {isAuthenticated ? (
                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    if (!discText.trim()) return;
                    setDiscBusy(true);
                    setDiscErr('');
                    try {
                      const post = await competitionApi.addDiscussion(comp._id, { text: discText.trim(), tag: discTag });
                      setComp((prev) => ({ ...prev, discussions: [post, ...(prev.discussions || [])] }));
                      setDiscText('');
                    } catch (ex) {
                      setDiscErr(errMsg(ex));
                    } finally {
                      setDiscBusy(false);
                    }
                  }}
                  className="space-y-2.5"
                >
                  <select
                    value={discTag}
                    onChange={(e) => setDiscTag(e.target.value)}
                    className="px-3 py-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface)] text-[12px] font-semibold"
                  >
                    <option value="looking_for_team">Looking for Team / Members</option>
                    <option value="question">Ask a Question</option>
                    <option value="announcement">General Discussion</option>
                  </select>
                  <textarea
                    rows={3}
                    value={discText}
                    onChange={(e) => setDiscText(e.target.value)}
                    placeholder="Ask a question (be specific) or pitch your skills to find teammates..."
                    className="w-full px-4 py-3 rounded-xl border border-[var(--border)] bg-[var(--background)] text-[13px] outline-none focus:border-[#0A66C2]"
                  />
                  <div className="flex items-center justify-between">
                    <span className="text-[12px] text-red-500">{discErr}</span>
                    <button
                      type="submit"
                      disabled={discBusy || !discText.trim()}
                      className="px-5 py-2 rounded-xl border border-[#0A66C2] text-[#0A66C2] hover:bg-[#0A66C2] hover:text-white text-[13px] font-bold inline-flex items-center gap-1.5 transition disabled:opacity-50 cursor-pointer"
                    >
                      <Send className="w-3.5 h-3.5" /> {discBusy ? 'Posting...' : 'Enter'}
                    </button>
                  </div>
                </form>
              ) : (
                <div className="p-4 rounded-xl bg-[var(--surface)] border border-[var(--border)] flex flex-wrap items-center justify-between gap-2 text-[12.5px]">
                  <span className="text-[var(--text-secondary)]">Sign in to ask a question or find teammates in discussions.</span>
                  <Link to="/login" className="px-4 py-1.5 rounded-full bg-[#0A66C2] text-white font-bold text-[12px]">
                    Sign In
                  </Link>
                </div>
              )}

              {(comp.discussions || []).length === 0 ? (
                <div className="p-6 rounded-xl bg-[var(--surface)]/50 text-center text-[12.5px] text-[var(--text-secondary)] flex flex-col items-center gap-1.5">
                  <MessageSquare className="w-5 h-5 opacity-60" />
                  <span>No post yet! Start a new discussion.</span>
                </div>
              ) : (
                <div className="space-y-3">
                  {(comp.discussions || []).map((d) => (
                    <div key={d._id} className="p-4 rounded-xl border border-[var(--border)] bg-[var(--surface)]/30 space-y-2.5">
                      <div className="flex flex-wrap items-center justify-between gap-2 text-[12px]">
                        <div className="flex items-center gap-2">
                          <span className="font-bold">{d.authorName}</span>
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase bg-[#0A66C2]/10 text-[#0A66C2]">
                            {(d.tag || 'question').replace(/_/g, ' ')}
                          </span>
                        </div>
                        <span className="text-[11px] text-[var(--text-secondary)]">{formatDate(d.createdAt)}</span>
                      </div>
                      <p className="text-[13.5px] leading-relaxed">{d.text}</p>
                      {(d.replies || []).length > 0 && (
                        <div className="pl-3 border-l-2 border-[var(--border)] space-y-1.5">
                          {d.replies.map((rep) => (
                            <div key={rep._id} className="text-[12.5px]">
                              <span className="font-bold">{rep.authorName}:</span>{' '}
                              <span className="text-[var(--text-secondary)]">{rep.text}</span>
                            </div>
                          ))}
                        </div>
                      )}
                      {isAuthenticated && (
                        <form
                          onSubmit={async (e) => {
                            e.preventDefault();
                            const txt = (replyTexts[d._id] || '').trim();
                            if (!txt) return;
                            try {
                              const rep = await competitionApi.replyDiscussion(comp._id, d._id, { text: txt });
                              setComp((prev) => ({
                                ...prev,
                                discussions: (prev.discussions || []).map((x) =>
                                  x._id === d._id ? { ...x, replies: [...(x.replies || []), rep] } : x
                                ),
                              }));
                              setReplyTexts((prev) => ({ ...prev, [d._id]: '' }));
                            } catch {
                              // ignore
                            }
                          }}
                          className="flex gap-2"
                        >
                          <input
                            value={replyTexts[d._id] || ''}
                            onChange={(e) => setReplyTexts((prev) => ({ ...prev, [d._id]: e.target.value }))}
                            placeholder="Write a reply..."
                            className="flex-1 px-3 py-1.5 rounded-lg border border-[var(--border)] bg-[var(--card)] text-[12px] outline-none"
                          />
                          <button type="submit" className="px-3 py-1.5 rounded-lg border border-[var(--border)] bg-[var(--card)] text-[11.5px] font-bold cursor-pointer">
                            Reply
                          </button>
                        </form>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </section>

            {/* Footer Metadata & Disclaimer */}
            <footer className="px-2 py-4 space-y-2.5 text-[12px] text-[var(--text-secondary)]">
              <div className="flex items-center gap-2">
                <Clock className="w-3.5 h-3.5" />
                <span>Updated On: {formatDate(comp.updatedAt || comp.createdAt)}</span>
              </div>
              <div className="flex items-start gap-2">
                <Info className="w-3.5 h-3.5 mt-0.5 shrink-0" />
                <span>
                  This opportunity has been listed by <strong>{comp.entityName || 'a verified TeamMatch organizer'}</strong>.
                  TeamMatch is not liable for external content or organizer processes.
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-4 pt-1">
                <a
                  href={`mailto:aiteammatch@gmail.com?subject=${encodeURIComponent(`Report Issue: ${comp.title}`)}`}
                  className="inline-flex items-center gap-1.5 text-rose-600 font-semibold hover:underline"
                >
                  <Flag className="w-3.5 h-3.5" /> Report An Issue
                </a>
                <Link to="/hackathons" className="text-[#0A66C2] font-semibold hover:underline">
                  ← Back to All Hackathons
                </Link>
              </div>
            </footer>
          </div>

          {/* RIGHT STICKY SIDEBAR (Unstop-Style Register Box + Featured) */}
          <aside className="space-y-4 lg:sticky lg:top-[76px]">
            {/* Slanted Tab Register Card */}
            <div className="relative pt-4">
              <div className="absolute top-0 left-0 px-4 py-1.5 rounded-t-xl bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 text-[11.5px] font-extrabold shadow-sm">
                {timeLeftLabel}
              </div>
              <div className="rounded-b-2xl rounded-tr-2xl bg-[var(--card)] border border-[var(--border)] p-5 space-y-4 shadow-[0_6px_24px_rgba(15,23,42,0.06)]">
                <div className="flex items-center gap-3">
                  <Avatar user={user || { name: 'Guest' }} size="md" />
                  <div className="min-w-0 text-[12.5px]">
                    <div className="font-bold text-[var(--text-primary)]">
                      {isAuthenticated ? 'Ready to participate?' : 'Please register below'}
                    </div>
                    <div className="text-[var(--text-secondary)] truncate">
                      {isAuthenticated ? user?.email : 'Sign in or create an account'}
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleParticipate}
                  className="w-full py-3 rounded-full bg-[#0A66C2] hover:bg-[#004182] text-white font-extrabold text-[14px] shadow-sm transition cursor-pointer"
                >
                  {isAuthenticated ? 'Form / Join Team' : 'Register'}
                </button>

                <div className="flex items-center justify-between pt-2 border-t border-[var(--border)]/70 text-[13px]">
                  <span className="inline-flex items-center gap-1.5 text-[var(--text-secondary)]">
                    <Users className="w-4 h-4" /> Registered
                  </span>
                  <span className="font-extrabold text-[var(--text-primary)]">
                    {comp.registeredCount || comp.teamCount || 0}
                  </span>
                </div>
                <div className="flex items-center justify-between text-[12px] text-[var(--text-secondary)]">
                  <span>Likes / Shares</span>
                  <span className="font-bold text-[var(--text-primary)]">
                    {comp.likesCount || 0} / {comp.sharesCount || 0}
                  </span>
                </div>
              </div>
            </div>

            {/* Featured Hackathons Card */}
            {featured.length > 0 && (
              <div className="rounded-2xl bg-[var(--card)] border border-[var(--border)] overflow-hidden">
                <div className="px-4 py-3 border-b border-[var(--border)] bg-[var(--surface)]/60">
                  <h3 className="font-extrabold text-[14.5px]">Featured</h3>
                </div>
                <div className="divide-y divide-[var(--border)]/60">
                  {featured.map((f) => {
                    const fThumb = f.bannerUrl || f.entityLogoUrl || '';
                    return (
                      <Link
                        key={f._id}
                        to={`/hackathons/${f._id}`}
                        className="flex items-center gap-3 p-3 hover:bg-[var(--surface)]/70 transition"
                      >
                        <div className="w-10 h-10 rounded-xl border border-[var(--border)] bg-[var(--surface)] overflow-hidden shrink-0 flex items-center justify-center">
                          {fThumb ? (
                            <img src={resolveFileUrl(fThumb)} alt={f.title} onError={(e) => { e.currentTarget.style.display = 'none'; }} className="w-full h-full object-cover" />
                          ) : (
                            <Trophy className="w-4 h-4 text-[#6C63FF]" />
                          )}
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="font-bold text-[12.5px] leading-snug line-clamp-2">{f.title}</div>
                          <div className="text-[11px] text-[var(--text-secondary)] truncate">{f.prizePool || f.category || 'Register Now!'}</div>
                        </div>
                      </Link>
                    );
                  })}
                </div>
              </div>
            )}
          </aside>
        </div>
      </main>

      <CreatePostModal
        open={postModalOpen}
        onClose={() => setPostModalOpen(false)}
        competition={comp}
        onCreated={(created) => {
          setComp((prev) => ({
            ...prev,
            posts: [created, ...(prev.posts || [])],
            postsCount: (prev.postsCount || 0) + 1,
          }));
        }}
      />
    </div>
  );
}
