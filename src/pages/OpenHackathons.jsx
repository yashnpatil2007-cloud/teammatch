import { useState, useEffect, useMemo } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  Search,
  Trophy,
  Users,
  Heart,
  Share2,
  MessageCircle,
  BadgeCheck,
  MapPin,
  Globe,
  RefreshCw,
  Sun,
  Moon,
  Hourglass,
  Check,
  Plus,
  Sparkles,
  Home,
  SlidersHorizontal,
  Code2,
  Lightbulb,
  Layers,
  Award,
  Flame,
  Briefcase,
} from 'lucide-react';
import { competitionApi, errMsg, resolveFileUrl } from '../services/api';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/AuthContext';
import BrandLogo from '../components/ui/BrandLogo';
import Avatar from '../components/ui/Avatar';
import HackathonPostCard from '../components/hackathons/HackathonPostCard';
import CreatePostModal from '../components/hackathons/CreatePostModal';
import { setPageSeo } from '../utils/seo';

const CATEGORY_CHIPS = [
  { id: 'all', label: 'All Events', icon: Layers },
  { id: 'hackathon', label: 'Hackathons', icon: Code2 },
  { id: 'competition', label: 'Competitions', icon: Trophy },
  { id: 'ai', label: 'AI & ML', icon: Sparkles },
  { id: 'case', label: 'Case Studies', icon: Lightbulb },
  { id: 'innovation', label: 'Open Innovation', icon: Award },
];

const formatShortDate = (d) => {
  if (!d) return '';
  try {
    return new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
  } catch {
    return '';
  }
};

const getTimeLeftLabel = (comp) => {
  if (comp.status === 'closed') return 'Closed';
  const target = comp.registrationEnd || comp.endDate;
  if (!target) return comp.status === 'ongoing' ? 'Live Now' : 'Open';
  const diffMs = new Date(target).getTime() - Date.now();
  if (diffMs <= 0) return comp.status === 'ongoing' ? 'Ongoing' : 'Deadline Passed';
  const days = Math.ceil(diffMs / 86400000);
  if (days >= 60) return `${Math.round(days / 30)} months left`;
  if (days >= 30) return '1 month left';
  if (days === 1) return '1 day left';
  return `${days} days left`;
};

export default function OpenHackathons() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { isDark, toggle } = useTheme();
  const { user, isAuthenticated } = useAuth();

  const initialTab = searchParams.get('tab') === 'feed' ? 'feed' : 'hackathons';
  const [activeTab, setActiveTab] = useState(initialTab);

  const [hackathons, setHackathons] = useState([]);
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadingPosts, setLoadingPosts] = useState(true);
  const [err, setErr] = useState('');

  const [query, setQuery] = useState('');
  const [categoryChip, setCategoryChip] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [modeFilter, setModeFilter] = useState('all');
  const [teamSizeFilter, setTeamSizeFilter] = useState('all');
  const [paymentFilter, setPaymentFilter] = useState('all');
  const [sortBy, setSortBy] = useState('latest');

  const [copiedId, setCopiedId] = useState(null);
  const [postModalOpen, setPostModalOpen] = useState(false);

  const canPost =
    isAuthenticated &&
    user &&
    ['organizer', 'admin', 'super_admin', 'entity_admin'].includes(user.role);

  const loadHackathons = async () => {
    setLoading(true);
    setErr('');
    try {
      const data = await competitionApi.listOpen();
      setHackathons(Array.isArray(data) ? data : []);
    } catch (e) {
      setErr(errMsg(e));
    } finally {
      setLoading(false);
    }
  };

  const loadPosts = async () => {
    setLoadingPosts(true);
    try {
      const data = await competitionApi.listPostsFeed();
      setPosts(Array.isArray(data) ? data : []);
    } catch {
      // keep existing posts
    } finally {
      setLoadingPosts(false);
    }
  };

  useEffect(() => {
    setPageSeo({
      title: 'Open Hackathons & Social Feed — TeamMatch',
      description:
        'Discover live open hackathons, read organizer updates with photos, like, comment, share, and form AI-matched teams on TeamMatch.',
    });
    loadHackathons();
    loadPosts();
  }, []);

  const switchTab = (next) => {
    setActiveTab(next);
    const params = new URLSearchParams(searchParams);
    if (next === 'feed') params.set('tab', 'feed');
    else params.delete('tab');
    setSearchParams(params, { replace: true });
  };

  const filteredHackathons = useMemo(() => {
    const q = query.trim().toLowerCase();
    let list = [...hackathons];

    if (statusFilter !== 'all') {
      list = list.filter((c) => c.status === statusFilter);
    }
    if (categoryChip !== 'all') {
      list = list.filter((c) => {
        const hay = `${c.category || ''} ${c.title || ''} ${c.description || ''}`.toLowerCase();
        return hay.includes(categoryChip);
      });
    }
    if (modeFilter !== 'all') {
      list = list.filter((c) => String(c.mode || 'Online').toLowerCase() === modeFilter);
    }
    if (teamSizeFilter !== 'all') {
      list = list.filter((c) => {
        const max = Number(c.teamSizeMax) || 5;
        const min = Number(c.teamSizeMin) || 1;
        if (teamSizeFilter === 'solo') return min === 1;
        if (teamSizeFilter === '2-3') return min <= 3 && max >= 2;
        if (teamSizeFilter === '4+') return max >= 4;
        return true;
      });
    }
    if (paymentFilter !== 'all') {
      list = list.filter((c) => {
        const isFree = !c.fee || String(c.fee).toLowerCase() === 'free' || String(c.fee) === '0';
        return paymentFilter === 'free' ? isFree : !isFree;
      });
    }
    if (q) {
      list = list.filter(
        (c) =>
          (c.title || '').toLowerCase().includes(q) ||
          (c.description || '').toLowerCase().includes(q) ||
          (c.category || '').toLowerCase().includes(q) ||
          (c.entityName || '').toLowerCase().includes(q)
      );
    }

    if (sortBy === 'popular') {
      list.sort(
        (a, b) =>
          (b.likesCount || 0) + (b.teamCount || 0) * 2 - ((a.likesCount || 0) + (a.teamCount || 0) * 2)
      );
    } else if (sortBy === 'ending') {
      list.sort((a, b) => {
        const da = a.registrationEnd || a.endDate ? new Date(a.registrationEnd || a.endDate).getTime() : Infinity;
        const db = b.registrationEnd || b.endDate ? new Date(b.registrationEnd || b.endDate).getTime() : Infinity;
        return da - db;
      });
    } else {
      list.sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0));
    }

    return list;
  }, [hackathons, query, categoryChip, statusFilter, modeFilter, teamSizeFilter, paymentFilter, sortBy]);

  const filteredPosts = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return posts;
    return posts.filter(
      (p) =>
        (p.caption || '').toLowerCase().includes(q) ||
        (p.competitionTitle || '').toLowerCase().includes(q) ||
        (p.entityName || '').toLowerCase().includes(q) ||
        (p.authorName || '').toLowerCase().includes(q) ||
        (p.tags || []).some((t) => String(t).toLowerCase().includes(q))
    );
  }, [posts, query]);

  const featured = useMemo(() => {
    return [...hackathons]
      .filter((c) => c.status !== 'closed')
      .sort(
        (a, b) =>
          (b.likesCount || 0) * 2 + (b.postsCount || 0) * 2 + (b.teamCount || 0) -
          ((a.likesCount || 0) * 2 + (a.postsCount || 0) * 2 + (a.teamCount || 0))
      )
      .slice(0, 6);
  }, [hackathons]);

  const handleToggleLike = async (e, comp) => {
    e.stopPropagation();
    if (!isAuthenticated) {
      navigate('/login');
      return;
    }
    try {
      const res = await competitionApi.toggleLike(comp._id);
      setHackathons((prev) =>
        prev.map((x) => (x._id === comp._id ? { ...x, likedByMe: res.liked, likesCount: res.likesCount } : x))
      );
    } catch {
      // ignore
    }
  };

  const handleShare = async (e, comp) => {
    e.stopPropagation();
    const url = `${window.location.origin}/hackathons/${comp._id}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopiedId(comp._id);
      setTimeout(() => setCopiedId(null), 1600);
      const res = await competitionApi.recordShare(comp._id);
      setHackathons((prev) =>
        prev.map((x) => (x._id === comp._id ? { ...x, sharesCount: res.sharesCount } : x))
      );
    } catch {
      // ignore
    }
  };

  const organizerCompetitions = useMemo(() => {
    if (!canPost) return [];
    if (user?.role === 'admin' || user?.role === 'super_admin') return hackathons;
    return hackathons.filter((c) => String(c.entityId || '') === String(user?.entityId || ''));
  }, [hackathons, canPost, user]);

  return (
    <div className="min-h-screen bg-[var(--background)] text-[var(--text-primary)] flex flex-col">
      {/* Unstop-Style Sticky Top Navbar */}
      <header className="sticky top-0 z-40 bg-[var(--card)]/95 backdrop-blur-xl border-b border-[var(--border)]">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 h-[64px] flex items-center justify-between gap-3">
          {/* Left Breadcrumb / Logo */}
          <div className="flex items-center gap-2.5 shrink-0">
            <Link
              to="/"
              className="p-2 rounded-lg hover:bg-[var(--surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition"
              title="Back to Home"
            >
              <Home className="w-4 h-4" />
            </Link>
            <span className="text-[var(--border)] hidden sm:inline">/</span>
            <Link to="/" className="hidden md:flex items-center">
              <BrandLogo size="sm" wordmarkClassName="text-[16px]" />
            </Link>
            <span className="text-[13px] font-bold text-[var(--text-primary)] md:hidden">Hackathons</span>
          </div>

          {/* Center Search Bar */}
          <div className="flex-1 max-w-md mx-2">
            <div className="relative">
              <Search className="w-4 h-4 text-[var(--text-secondary)] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={activeTab === 'feed' ? 'Search posts, hashtags, events...' : 'Search Hackathons'}
                className="w-full pl-10 pr-4 py-2 rounded-full border border-[var(--border)] bg-[var(--surface)] text-[13px] outline-none focus:border-[#0A66C2] focus:bg-[var(--card)] transition"
              />
            </div>
          </div>

          {/* Right Controls */}
          <div className="flex items-center gap-2 shrink-0">
            <Link
              to={canPost ? '/dashboard' : '/login?mode=organizer'}
              className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full border border-[#0A66C2]/30 bg-[#0A66C2]/8 hover:bg-[#0A66C2]/15 text-[#0A66C2] dark:text-sky-400 text-[12px] font-bold transition"
            >
              <Briefcase className="w-3.5 h-3.5" />
              <span>For Organizers</span>
            </Link>
            <button
              type="button"
              onClick={toggle}
              className="w-9 h-9 rounded-full border border-[var(--border)] bg-[var(--surface)] flex items-center justify-center text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition cursor-pointer"
              title="Toggle theme"
            >
              {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
            {isAuthenticated && user ? (
              <Link to="/dashboard" title="Go to Dashboard" className="shrink-0">
                <Avatar user={user} size="sm" />
              </Link>
            ) : (
              <Link
                to="/login"
                className="px-4 py-1.5 rounded-full bg-[#0A66C2] hover:bg-[#004182] text-white text-[12.5px] font-bold transition"
              >
                Login
              </Link>
            )}
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-[1280px] w-full mx-auto px-4 sm:px-6 py-7 space-y-6">
        {/* Heading + Primary View Toggle */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="space-y-1">
            <h1 className="text-[28px] sm:text-[34px] font-extrabold tracking-tight leading-tight">
              {activeTab === 'feed'
                ? 'Hackathon Social Feed'
                : `${hackathons.length} Live Open Hackathons`}
            </h1>
            <p className="text-[13.5px] text-[var(--text-secondary)]">
              {activeTab === 'feed'
                ? 'Organizer photo updates, announcements, discussions — like, comment, and share like Insta & LinkedIn.'
                : 'Build, code, and innovate in public online & offline hackathons across India.'}
            </p>
          </div>

          <div className="inline-flex items-center p-1 rounded-full bg-[var(--surface)] border border-[var(--border)] self-start md:self-auto">
            <button
              type="button"
              onClick={() => switchTab('hackathons')}
              className={`px-4 py-2 rounded-full text-[12.5px] font-bold flex items-center gap-1.5 transition cursor-pointer ${
                activeTab === 'hackathons'
                  ? 'bg-[#0A66C2] text-white shadow-sm'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              <Trophy className="w-3.5 h-3.5" />
              <span>Hackathons</span>
              <span className={`px-1.5 py-0.5 rounded-full text-[10px] ${activeTab === 'hackathons' ? 'bg-white/20' : 'bg-[var(--card)]'}`}>
                {hackathons.length}
              </span>
            </button>
            <button
              type="button"
              onClick={() => switchTab('feed')}
              className={`px-4 py-2 rounded-full text-[12.5px] font-bold flex items-center gap-1.5 transition cursor-pointer ${
                activeTab === 'feed'
                  ? 'bg-[#0A66C2] text-white shadow-sm'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              <Flame className="w-3.5 h-3.5" />
              <span>Social Feed</span>
              <span className={`px-1.5 py-0.5 rounded-full text-[10px] ${activeTab === 'feed' ? 'bg-white/20' : 'bg-[var(--card)]'}`}>
                {posts.length}
              </span>
            </button>
          </div>
        </div>

        {/* Category Chips (Hackathons View) */}
        {activeTab === 'hackathons' && (
          <>
            <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar">
              {CATEGORY_CHIPS.map((chip) => {
                const Icon = chip.icon;
                const active = categoryChip === chip.id;
                return (
                  <button
                    key={chip.id}
                    type="button"
                    onClick={() => setCategoryChip(chip.id)}
                    className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-[12.5px] font-semibold border whitespace-nowrap transition cursor-pointer shrink-0 ${
                      active
                        ? 'border-[#0A66C2] bg-[#0A66C2]/10 text-[#0A66C2] dark:text-sky-400'
                        : 'border-[var(--border)] bg-[var(--card)] text-[var(--text-secondary)] hover:border-[#0A66C2]/40 hover:text-[var(--text-primary)]'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    {chip.label}
                  </button>
                );
              })}
            </div>

            {/* Filter Pills Row */}
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-[var(--border)] bg-[var(--card)] text-[12px] font-bold text-[var(--text-primary)]">
                <SlidersHorizontal className="w-3.5 h-3.5 text-[#0A66C2]" /> Filters
              </span>

              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="px-3 py-1.5 rounded-full border border-[var(--border)] bg-[var(--card)] text-[12px] font-semibold outline-none cursor-pointer"
              >
                <option value="all">Status: All</option>
                <option value="published">Open for Reg.</option>
                <option value="ongoing">Live / Ongoing</option>
                <option value="closed">Completed</option>
              </select>

              <select
                value={teamSizeFilter}
                onChange={(e) => setTeamSizeFilter(e.target.value)}
                className="px-3 py-1.5 rounded-full border border-[var(--border)] bg-[var(--card)] text-[12px] font-semibold outline-none cursor-pointer"
              >
                <option value="all">Team Size</option>
                <option value="solo">Solo Friendly</option>
                <option value="2-3">2–3 Members</option>
                <option value="4+">4+ Members</option>
              </select>

              <select
                value={modeFilter}
                onChange={(e) => setModeFilter(e.target.value)}
                className="px-3 py-1.5 rounded-full border border-[var(--border)] bg-[var(--card)] text-[12px] font-semibold outline-none cursor-pointer"
              >
                <option value="all">Mode: All</option>
                <option value="online">Online</option>
                <option value="offline">Offline</option>
                <option value="hybrid">Hybrid</option>
              </select>

              <select
                value={paymentFilter}
                onChange={(e) => setPaymentFilter(e.target.value)}
                className="px-3 py-1.5 rounded-full border border-[var(--border)] bg-[var(--card)] text-[12px] font-semibold outline-none cursor-pointer"
              >
                <option value="all">Payment</option>
                <option value="free">Free</option>
                <option value="paid">Paid</option>
              </select>

              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="px-3 py-1.5 rounded-full border border-[var(--border)] bg-[var(--card)] text-[12px] font-semibold outline-none cursor-pointer"
              >
                <option value="latest">Sort: Latest</option>
                <option value="popular">Sort: Most Liked</option>
                <option value="ending">Sort: Ending Soon</option>
              </select>

              {(query || categoryChip !== 'all' || statusFilter !== 'all' || modeFilter !== 'all' || teamSizeFilter !== 'all' || paymentFilter !== 'all' || sortBy !== 'latest') && (
                <button
                  type="button"
                  onClick={() => {
                    setQuery('');
                    setCategoryChip('all');
                    setStatusFilter('all');
                    setModeFilter('all');
                    setTeamSizeFilter('all');
                    setPaymentFilter('all');
                    setSortBy('latest');
                  }}
                  className="px-3 py-1.5 rounded-full border border-rose-500/30 bg-rose-500/10 text-rose-600 dark:text-rose-400 text-[12px] font-bold hover:bg-rose-500/15 transition cursor-pointer"
                >
                  Clear Filters
                </button>
              )}

              <button
                type="button"
                onClick={() => {
                  loadHackathons();
                  loadPosts();
                }}
                className="p-2 rounded-full border border-[var(--border)] bg-[var(--card)] hover:bg-[var(--surface)] text-[var(--text-secondary)] cursor-pointer ml-auto"
                title="Refresh"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${loading || loadingPosts ? 'animate-spin' : ''}`} />
              </button>
            </div>
          </>
        )}

        {err && (
          <div className="p-4 rounded-2xl bg-red-500/10 border border-red-500/20 text-[13px] text-red-600">
            {err}
          </div>
        )}

        {/* Unstop-Style 2-Column Content Layout */}
        <div className="grid lg:grid-cols-[1fr_320px] gap-6 items-start">
          {/* LEFT MAIN COLUMN */}
          <div className="space-y-4 min-w-0">
            {/* HACKATHONS DIRECTORY LIST */}
            {activeTab === 'hackathons' && (
              <>
                {loading && (
                  <div className="space-y-4">
                    {[1, 2, 3].map((i) => (
                      <div key={i} className="h-[180px] rounded-2xl bg-[var(--card)] border border-[var(--border)] animate-pulse" />
                    ))}
                  </div>
                )}

                {!loading && filteredHackathons.map((c) => {
                  const isFree = !c.fee || String(c.fee).toLowerCase() === 'free' || String(c.fee) === '0';
                  const timeLeft = getTimeLeftLabel(c);
                  const thumb = c.bannerUrl || c.entityLogoUrl || '';

                  return (
                    <article
                      key={c._id}
                      onClick={() => navigate(`/hackathons/${c._id}`)}
                      className="group rounded-2xl bg-[var(--card)] border border-[var(--border)] hover:border-[#0A66C2]/50 hover:shadow-[0_8px_28px_rgba(10,102,194,0.08)] p-5 transition-all cursor-pointer"
                    >
                      <div className="flex items-start justify-between gap-4">
                        <div className="min-w-0 flex-1 space-y-2.5">
                          {/* Title & Organizer */}
                          <div>
                            <h2 className="text-[18px] sm:text-[19px] font-extrabold text-[var(--text-primary)] group-hover:text-[#0A66C2] transition-colors leading-snug">
                              {c.title}
                            </h2>
                            <div className="flex flex-wrap items-center gap-1.5 mt-0.5 text-[13px] text-[var(--text-secondary)]">
                              <span className="font-medium">{c.entityName || 'TeamMatch Open Host'}</span>
                              {c.entityVerified && (
                                <BadgeCheck className="w-4 h-4 text-[#0A66C2] shrink-0" title="Verified" />
                              )}
                            </div>
                          </div>

                          {/* Meta Info Row */}
                          <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[12.5px] text-[var(--text-secondary)]">
                            <span className="inline-flex items-center gap-1.5">
                              <Users className="w-3.5 h-3.5" />
                              {c.teamSizeMin || 2} - {c.teamSizeMax || 5} Members
                            </span>
                            <span className="text-[var(--border)]">|</span>
                            <span className="inline-flex items-center gap-1.5">
                              {c.mode === 'Offline' ? <MapPin className="w-3.5 h-3.5" /> : <Globe className="w-3.5 h-3.5" />}
                              {c.mode || 'Online'}
                            </span>
                            {!isFree && (
                              <>
                                <span className="text-[var(--border)]">|</span>
                                <span className="font-semibold text-amber-600">{c.fee}</span>
                              </>
                            )}
                          </div>

                          {/* Pills + Prize Pool Highlight */}
                          <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="px-3 py-1 rounded-full text-[11.5px] font-medium bg-[var(--surface)] border border-[var(--border)] text-[var(--text-secondary)]">
                                {c.eligibility?.toLowerCase().includes('everyone') || c.isOpen
                                  ? 'Everyone can apply'
                                  : c.eligibility?.slice(0, 28) || 'Open to all'}
                              </span>
                              <span className="px-3 py-1 rounded-full text-[11.5px] font-medium bg-[var(--surface)] border border-[var(--border)] text-[var(--text-secondary)]">
                                {c.category || 'Software Development'}
                              </span>
                              {c.status === 'ongoing' && (
                                <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-emerald-500/12 text-emerald-700 dark:text-emerald-300 border border-emerald-500/25">
                                  ● Live
                                </span>
                              )}
                            </div>

                            {c.prizePool && (
                              <div className="px-3 py-1 rounded-xl bg-gradient-to-r from-emerald-500/10 to-teal-500/15 border border-emerald-500/25 text-emerald-800 dark:text-emerald-300 text-[12px] font-extrabold">
                                {c.prizePool}
                              </div>
                            )}
                          </div>
                        </div>

                        {/* Square Thumbnail Logo on Right (Unstop-style) */}
                        <div className="w-[74px] h-[74px] sm:w-[88px] sm:h-[88px] rounded-2xl border border-[var(--border)] bg-gradient-to-br from-[#6C63FF]/10 to-sky-500/15 overflow-hidden shrink-0 flex items-center justify-center">
                          {thumb ? (
                            <img
                              src={resolveFileUrl(thumb)}
                              alt={c.title}
                              onError={(e) => { e.currentTarget.style.display = 'none'; }}
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <Trophy className="w-8 h-8 text-[#6C63FF]" />
                          )}
                        </div>
                      </div>

                      {/* Bottom Footer Row: Posted Date + Time Left + Share/Like/Posts */}
                      <div className="mt-4 pt-3 border-t border-[var(--border)]/70 flex flex-wrap items-center justify-between gap-2 text-[12px] text-[var(--text-secondary)]">
                        <div className="flex flex-wrap items-center gap-3">
                          {c.createdAt && <span>Posted {formatShortDate(c.createdAt)}</span>}
                          <span className={`inline-flex items-center gap-1 font-semibold ${
                            c.status === 'closed' ? 'text-zinc-500' : 'text-[#0A66C2] dark:text-sky-400'
                          }`}>
                            <Hourglass className="w-3.5 h-3.5" />
                            {timeLeft}
                          </span>
                        </div>

                        <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              navigate(`/hackathons/${c._id}?tab=posts`);
                            }}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full hover:bg-[var(--surface)] transition cursor-pointer"
                            title="Organizer Posts & Updates"
                          >
                            <MessageCircle className="w-4 h-4" />
                            <span className="text-[11.5px] font-semibold">
                              {(c.postsCount || 0) + (c.discussionsCount || 0)}
                            </span>
                          </button>

                          <button
                            type="button"
                            onClick={(e) => handleShare(e, c)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full hover:bg-[var(--surface)] transition cursor-pointer"
                            title="Copy share link"
                          >
                            {copiedId === c._id ? (
                              <Check className="w-4 h-4 text-emerald-500" />
                            ) : (
                              <Share2 className="w-4 h-4" />
                            )}
                            <span className="text-[11.5px] font-semibold">{c.sharesCount || 0}</span>
                          </button>

                          <button
                            type="button"
                            onClick={(e) => handleToggleLike(e, c)}
                            className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full transition cursor-pointer ${
                              c.likedByMe
                                ? 'text-rose-600 bg-rose-500/10'
                                : 'hover:bg-[var(--surface)] hover:text-rose-600'
                            }`}
                            title={c.likedByMe ? 'Unlike' : 'Like hackathon'}
                          >
                            <Heart className={`w-4 h-4 ${c.likedByMe ? 'fill-rose-500 text-rose-500' : ''}`} />
                            <span className="text-[11.5px] font-semibold">{c.likesCount || 0}</span>
                          </button>
                        </div>
                      </div>
                    </article>
                  );
                })}

                {!loading && filteredHackathons.length === 0 && (
                  <div className="rounded-2xl bg-[var(--card)] border border-dashed border-[var(--border)] p-12 text-center space-y-3">
                    <Trophy className="w-10 h-10 text-[#0A66C2] mx-auto opacity-80" />
                    <h3 className="text-[18px] font-extrabold">No Hackathons Match Your Filters</h3>
                    <p className="text-[13px] text-[var(--text-secondary)] max-w-md mx-auto">
                      Try clearing your search or switching category/mode filters to explore more public hackathons.
                    </p>
                    <div className="flex flex-wrap justify-center gap-2 pt-2">
                      <button
                        type="button"
                        onClick={() => {
                          setQuery('');
                          setCategoryChip('all');
                          setStatusFilter('all');
                          setModeFilter('all');
                          setTeamSizeFilter('all');
                          setPaymentFilter('all');
                        }}
                        className="px-4 py-2 rounded-full border border-[var(--border)] text-[12.5px] font-semibold cursor-pointer"
                      >
                        Reset Filters
                      </button>
                      <Link
                        to="/login?mode=organizer"
                        className="px-5 py-2 rounded-full bg-[#0A66C2] text-white text-[12.5px] font-bold"
                      >
                        Host a Hackathon
                      </Link>
                    </div>
                  </div>
                )}
              </>
            )}

            {/* SOCIAL FEED VIEW (Instagram / Facebook / Twitter-Style) */}
            {activeTab === 'feed' && (
              <>
                {canPost && (
                  <div className="rounded-2xl bg-[var(--card)] border border-[var(--border)] p-4 flex items-center gap-3 shadow-[0_2px_10px_rgba(15,23,42,0.03)]">
                    <Avatar user={user} size="md" />
                    <button
                      type="button"
                      onClick={() => setPostModalOpen(true)}
                      className="flex-1 text-left px-4 py-2.5 rounded-full border border-[var(--border)] bg-[var(--surface)] hover:bg-[var(--card)] text-[13px] text-[var(--text-secondary)] transition cursor-pointer"
                    >
                      Share a hackathon photo, update, or announcement...
                    </button>
                    <button
                      type="button"
                      onClick={() => setPostModalOpen(true)}
                      className="px-4 py-2.5 rounded-full bg-[#0A66C2] hover:bg-[#004182] text-white text-[12.5px] font-bold inline-flex items-center gap-1.5 cursor-pointer shrink-0"
                    >
                      <Plus className="w-4 h-4" /> Post
                    </button>
                  </div>
                )}

                {loadingPosts && (
                  <div className="space-y-4">
                    {[1, 2].map((i) => (
                      <div key={i} className="h-[340px] rounded-2xl bg-[var(--card)] border border-[var(--border)] animate-pulse" />
                    ))}
                  </div>
                )}

                {!loadingPosts && filteredPosts.map((post) => (
                  <HackathonPostCard
                    key={post._id}
                    post={post}
                    onUpdated={(next) =>
                      setPosts((prev) => prev.map((p) => (p._id === next._id ? { ...p, ...next } : p)))
                    }
                    onDeleted={(deletedId) =>
                      setPosts((prev) => prev.filter((p) => p._id !== deletedId))
                    }
                  />
                ))}

                {!loadingPosts && filteredPosts.length === 0 && (
                  <div className="rounded-2xl bg-[var(--card)] border border-dashed border-[var(--border)] p-12 text-center space-y-3">
                    <Flame className="w-10 h-10 text-[#0A66C2] mx-auto opacity-80" />
                    <h3 className="text-[18px] font-extrabold">No Organizer Posts Yet</h3>
                    <p className="text-[13px] text-[var(--text-secondary)] max-w-md mx-auto">
                      {canPost
                        ? 'Be the first organizer to share a poster, announcement, or behind-the-scenes photo update!'
                        : 'Organizers haven’t shared photo updates yet. Check back soon or browse live hackathons.'}
                    </p>
                    <div className="flex flex-wrap justify-center gap-2 pt-2">
                      {canPost ? (
                        <button
                          type="button"
                          onClick={() => setPostModalOpen(true)}
                          className="px-5 py-2.5 rounded-full bg-[#0A66C2] text-white text-[12.5px] font-bold inline-flex items-center gap-1.5 cursor-pointer"
                        >
                          <Plus className="w-4 h-4" /> Create First Post
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => switchTab('hackathons')}
                          className="px-5 py-2.5 rounded-full bg-[#0A66C2] text-white text-[12.5px] font-bold cursor-pointer"
                        >
                          Browse Hackathons
                        </button>
                      )}
                    </div>
                  </div>
                )}
              </>
            )}
          </div>

          {/* RIGHT STICKY SIDEBAR (Unstop-style Featured) */}
          <aside className="space-y-4 lg:sticky lg:top-[84px]">
            <div className="rounded-2xl bg-[var(--card)] border border-[var(--border)] overflow-hidden">
              <div className="px-4 py-3.5 border-b border-[var(--border)] bg-[var(--surface)]/60 flex items-center justify-between">
                <h3 className="font-extrabold text-[15px]">Featured</h3>
                <span className="text-[11px] font-semibold text-[var(--text-secondary)]">Live</span>
              </div>
              <div className="divide-y divide-[var(--border)]/60">
                {featured.length === 0 ? (
                  <div className="p-5 text-[12px] text-[var(--text-secondary)] text-center">
                    Featured hackathons will appear here once published.
                  </div>
                ) : (
                  featured.map((f) => {
                    const thumb = f.bannerUrl || f.entityLogoUrl || '';
                    return (
                      <Link
                        key={f._id}
                        to={`/hackathons/${f._id}`}
                        className="flex items-center gap-3 p-3.5 hover:bg-[var(--surface)]/70 transition"
                      >
                        <div className="w-11 h-11 rounded-xl border border-[var(--border)] bg-gradient-to-br from-[#6C63FF]/10 to-sky-500/10 overflow-hidden shrink-0 flex items-center justify-center">
                          {thumb ? (
                            <img src={resolveFileUrl(thumb)} alt={f.title} onError={(e) => { e.currentTarget.style.display = 'none'; }} className="w-full h-full object-cover" />
                          ) : (
                            <Trophy className="w-5 h-5 text-[#6C63FF]" />
                          )}
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="font-bold text-[13px] leading-snug line-clamp-2 text-[var(--text-primary)]">
                            {f.title}
                          </div>
                          <div className="text-[11.5px] text-[var(--text-secondary)] truncate mt-0.5">
                            {f.prizePool || f.category || 'Register Now!'}
                          </div>
                        </div>
                      </Link>
                    );
                  })
                )}
              </div>
            </div>

            {/* Host / Organizer CTA Card */}
            <div className="rounded-2xl bg-gradient-to-br from-[#0A66C2] via-[#4F46E5] to-[#6C63FF] text-white p-5 space-y-3 shadow-md">
              <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/15 text-[10.5px] font-bold uppercase tracking-wider">
                <Sparkles className="w-3 h-3" /> For Organizers
              </div>
              <h4 className="text-[16px] font-extrabold leading-snug">
                Host a Hackathon &amp; Post Live Updates
              </h4>
              <p className="text-[12px] text-white/85 leading-relaxed">
                Publish rounds, AI team matching, photo posts with likes &amp; comments, and judge submissions in one place.
              </p>
              <Link
                to={canPost ? '/dashboard' : '/login?mode=organizer'}
                className="block w-full py-2.5 rounded-xl bg-white text-[#0A66C2] text-center text-[12.5px] font-extrabold hover:bg-white/90 transition"
              >
                {canPost ? 'Open Organizer Dashboard' : 'Organizer Login / Host'}
              </Link>
            </div>
          </aside>
        </div>
      </main>

      <CreatePostModal
        open={postModalOpen}
        onClose={() => setPostModalOpen(false)}
        competitions={organizerCompetitions.length ? organizerCompetitions : hackathons}
        onCreated={(created) => {
          setPosts((prev) => [created, ...prev]);
          setHackathons((prev) =>
            prev.map((c) => (c._id === created.competitionId ? { ...c, postsCount: (c.postsCount || 0) + 1 } : c))
          );
          switchTab('feed');
        }}
      />
    </div>
  );
}
