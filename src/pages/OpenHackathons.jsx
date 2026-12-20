import { useState, useEffect, useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Search,
  Trophy,
  Users,
  Calendar,
  ArrowLeft,
  ArrowRight,
  BadgeCheck,
  Sparkles,
  Globe,
  RefreshCw,
  FileText,
  Sun,
  Moon,
  ShieldCheck,
  Gift,
} from 'lucide-react';
import { competitionApi, errMsg, resolveFileUrl } from '../services/api';
import { useTheme } from '../context/ThemeContext';
import BrandLogo from '../components/ui/BrandLogo';
import { setPageSeo } from '../utils/seo';

const STATUS_BADGES = {
  published: { label: 'Open for Registration', cls: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/25' },
  ongoing: { label: 'Live / Ongoing', cls: 'bg-blue-500/15 text-blue-700 dark:text-blue-300 border-blue-500/25' },
  closed: { label: 'Completed', cls: 'bg-zinc-500/15 text-zinc-600 dark:text-zinc-300 border-zinc-500/25' },
};

const formatDate = (d) => {
  if (!d) return '';
  try {
    return new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
  } catch {
    return '';
  }
};

export default function OpenHackathons() {
  const navigate = useNavigate();
  const { isDark, toggle } = useTheme();
  const [hackathons, setHackathons] = useState([]);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState('');
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');

  const load = async () => {
    setLoading(true);
    setErr('');
    try {
      const data = await competitionApi.listOpen({ status: statusFilter !== 'all' ? statusFilter : undefined });
      setHackathons(Array.isArray(data) ? data : []);
    } catch (e) {
      setErr(errMsg(e));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    setPageSeo({
      title: 'Open Hackathons & Competitions — TeamMatch',
      description:
        'Discover live open hackathons and innovation challenges across India. Browse problem statements, form AI-matched teams, and compete on TeamMatch.',
    });
    load();
  }, [statusFilter]); // eslint-disable-line

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return hackathons;
    return hackathons.filter(
      (c) =>
        (c.title || '').toLowerCase().includes(q) ||
        (c.description || '').toLowerCase().includes(q) ||
        (c.category || '').toLowerCase().includes(q) ||
        (c.entityName || '').toLowerCase().includes(q)
    );
  }, [hackathons, query]);

  return (
    <div className="min-h-screen bg-[var(--background)] text-[var(--text-primary)] flex flex-col">
      {/* Top Navbar */}
      <header className="sticky top-0 z-40 bg-[var(--background)]/85 backdrop-blur-xl border-b border-[var(--border)]">
        <div className="max-w-[1220px] mx-auto px-5 sm:px-8 h-[68px] flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-[var(--border)] bg-[var(--card)] hover:bg-[var(--surface)] text-[12px] font-semibold transition"
            >
              <ArrowLeft className="w-3.5 h-3.5" /> Home
            </Link>
            <Link to="/" className="hidden sm:flex items-center">
              <BrandLogo size="sm" wordmarkClassName="text-[17px]" badge="Open" />
            </Link>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={toggle}
              className="w-9 h-9 rounded-full border border-[var(--border)] bg-[var(--card)] flex items-center justify-center text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition cursor-pointer"
              title="Toggle theme"
            >
              {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
            <Link
              to="/login"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[var(--text-primary)] text-[var(--background)] text-[12.5px] font-bold hover:opacity-90 transition"
            >
              <ShieldCheck className="w-3.5 h-3.5" /> Sign In / Host
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-[1220px] w-full mx-auto px-5 sm:px-8 py-10 space-y-8">
        {/* Hero Banner */}
        <section className="relative overflow-hidden rounded-[28px] bg-gradient-to-br from-[#6C63FF] via-[#4F46E5] to-[#0EA5E9] text-white p-8 sm:p-11 shadow-xl">
          <div className="relative z-10 max-w-3xl space-y-4">
            <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-white/15 backdrop-blur-sm border border-white/25 text-[11.5px] font-bold uppercase tracking-wider">
              <Globe className="w-3.5 h-3.5" /> Open Hackathons &amp; Challenges
            </div>
            <h1 className="text-[30px] sm:text-[42px] font-extrabold tracking-tight leading-[1.08]">
              Explore Live Open Hackathons
            </h1>
            <p className="text-[14.5px] sm:text-[16px] text-white/90 leading-relaxed">
              Discover public hackathons, innovation challenges, and competitions across India — browse problem statements, form AI-matched teams, and compete from anywhere.
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-2 text-[12px] font-semibold">
              <span className="px-3 py-1 rounded-full bg-white/15 border border-white/20 flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5" /> AI Team Matching Built-In
              </span>
              <span className="px-3 py-1 rounded-full bg-white/15 border border-white/20 flex items-center gap-1.5">
                <Trophy className="w-3.5 h-3.5" /> Verified Prizes &amp; Judging
              </span>
              <span className="px-3 py-1 rounded-full bg-white/15 border border-white/20 flex items-center gap-1.5">
                <Users className="w-3.5 h-3.5" /> Open to All Builders
              </span>
            </div>
          </div>
        </section>

        {/* Search & Status Filters */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="relative flex-1 max-w-lg">
            <Search className="w-4 h-4 text-[var(--text-secondary)] absolute left-4 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search hackathons, themes, colleges, or organizers..."
              className="w-full pl-11 pr-4 py-3 rounded-2xl border border-[var(--border)] bg-[var(--card)] text-[13.5px] outline-none focus:border-[#6C63FF]"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {[
              { id: 'all', label: 'All Events' },
              { id: 'published', label: 'Open' },
              { id: 'ongoing', label: 'Ongoing' },
              { id: 'closed', label: 'Closed' },
            ].map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => setStatusFilter(s.id)}
                className={`px-4 py-2 rounded-full text-[12.5px] font-bold border transition cursor-pointer ${
                  statusFilter === s.id
                    ? 'bg-[var(--text-primary)] text-[var(--background)] border-transparent'
                    : 'bg-[var(--card)] border-[var(--border)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                {s.label}
              </button>
            ))}
            <button
              type="button"
              onClick={load}
              className="p-2 rounded-full border border-[var(--border)] bg-[var(--card)] hover:bg-[var(--surface)] text-[var(--text-secondary)] cursor-pointer"
              title="Refresh hackathons"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            </button>
          </div>
        </div>

        {err && (
          <div className="p-4 rounded-2xl bg-red-500/10 border border-red-500/20 text-[13px] text-red-600">
            {err}
          </div>
        )}

        {/* Loading Skeleton */}
        {loading && (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-[340px] rounded-[24px] bg-[var(--card)] border border-[var(--border)] animate-pulse" />
            ))}
          </div>
        )}

        {/* Hackathon Cards Grid */}
        {!loading && filtered.length > 0 && (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filtered.map((c, idx) => {
              const badge = STATUS_BADGES[c.status] || STATUS_BADGES.published;
              return (
                <motion.div
                  key={c._id}
                  initial={{ opacity: 0, y: 14 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.3, delay: idx * 0.04 }}
                  onClick={() => navigate(`/hackathons/${c._id}`)}
                  className="group rounded-[24px] bg-[var(--card)] border border-[var(--border)] hover:border-[#6C63FF]/50 shadow-[0_10px_30px_rgba(0,0,0,0.04)] hover:shadow-[0_18px_44px_rgba(0,0,0,0.09)] overflow-hidden flex flex-col justify-between transition-all cursor-pointer"
                >
                  <div>
                    {/* Banner */}
                    <div className="h-44 relative bg-gradient-to-br from-[#6C63FF]/85 via-indigo-600 to-sky-500 overflow-hidden">
                      {c.bannerUrl ? (
                        <img
                          src={resolveFileUrl(c.bannerUrl)}
                          alt={c.title}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                        />
                      ) : (
                        <div className="w-full h-full flex flex-col items-center justify-center text-white/90 p-6 text-center">
                          <Trophy className="w-10 h-10 mb-2 opacity-90" />
                          <span className="text-[11px] font-bold uppercase tracking-widest opacity-80">
                            {c.category || 'Open Hackathon'}
                          </span>
                        </div>
                      )}
                      <div className="absolute top-3 left-3 flex flex-wrap gap-1.5">
                        <span className={`px-2.5 py-1 rounded-full text-[10.5px] font-bold border backdrop-blur-md bg-white/90 dark:bg-zinc-900/90 ${badge.cls}`}>
                          {badge.label}
                        </span>
                      </div>
                      <span className="absolute top-3 right-3 px-2.5 py-1 rounded-full text-[10px] font-bold uppercase bg-black/55 text-white backdrop-blur-sm">
                        Open Event
                      </span>
                    </div>

                    {/* Content */}
                    <div className="p-5 space-y-3">
                      <div className="flex items-center gap-1.5 text-[11.5px] font-semibold text-[#6C63FF]">
                        <span className="truncate">{c.entityName || 'TeamMatch Open Host'}</span>
                        {c.entityVerified && <BadgeCheck className="w-3.5 h-3.5 text-emerald-500 shrink-0" />}
                      </div>

                      <h2 className="text-[18px] font-extrabold leading-snug line-clamp-2 group-hover:text-[#6C63FF] transition-colors">
                        {c.title}
                      </h2>

                      <p className="text-[12.5px] text-[var(--text-secondary)] line-clamp-2 leading-relaxed">
                        {c.description}
                      </p>

                      <div className="grid grid-cols-2 gap-2 pt-2 border-t border-[var(--border)] text-[11.5px] text-[var(--text-secondary)]">
                        <div className="flex items-center gap-1.5">
                          <Users className="w-3.5 h-3.5 text-[#6C63FF]" />
                          <span>{c.teamSizeMin || 2}–{c.teamSizeMax || 5} Members</span>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <FileText className="w-3.5 h-3.5 text-emerald-500" />
                          <span>{c.problemCount || 0} Tracks</span>
                        </div>
                        {c.prizePool ? (
                          <div className="flex items-center gap-1.5 col-span-2 text-amber-600 font-bold">
                            <Gift className="w-3.5 h-3.5" />
                            <span>Prize Pool: {c.prizePool}</span>
                          </div>
                        ) : null}
                        {(c.registrationEnd || c.startDate) && (
                          <div className="flex items-center gap-1.5 col-span-2">
                            <Calendar className="w-3.5 h-3.5 text-sky-500" />
                            <span>
                              {c.registrationEnd
                                ? `Reg. closes ${formatDate(c.registrationEnd)}`
                                : `Starts ${formatDate(c.startDate)}`}
                            </span>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="px-5 pb-5">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        navigate(`/hackathons/${c._id}`);
                      }}
                      className="w-full py-2.5 px-4 rounded-xl bg-[var(--text-primary)] text-[var(--background)] text-[13px] font-bold flex items-center justify-center gap-2 group-hover:bg-gradient-to-r group-hover:from-[#6C63FF] group-hover:to-[#4F46E5] group-hover:text-white transition-all cursor-pointer"
                    >
                      <span>View Hackathon Details</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>
                </motion.div>
              );
            })}
          </div>
        )}

        {/* Empty State */}
        {!loading && filtered.length === 0 && (
          <div className="rounded-[24px] bg-[var(--card)] border border-dashed border-[var(--border)] p-12 text-center space-y-3">
            <Trophy className="w-10 h-10 text-[#6C63FF] mx-auto opacity-80" />
            <h3 className="text-[18px] font-extrabold">No Open Hackathons Found</h3>
            <p className="text-[13px] text-[var(--text-secondary)] max-w-md mx-auto">
              {query
                ? 'Try clearing your search or changing the status filter.'
                : 'No public open hackathons are live right now. Organizers can publish one directly from their Organizer Dashboard by enabling "Open Hackathon".'}
            </p>
            <div className="pt-2 flex flex-wrap justify-center gap-2.5">
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery('')}
                  className="px-4 py-2 rounded-full border border-[var(--border)] text-[12.5px] font-semibold cursor-pointer"
                >
                  Clear Search
                </button>
              )}
              <Link
                to="/login"
                className="px-5 py-2.5 rounded-full bg-gradient-to-r from-[#6C63FF] to-[#4F46E5] text-white text-[12.5px] font-bold"
              >
                Host a Hackathon
              </Link>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
