import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  BadgeCheck,
  ArrowLeft,
  ArrowRight,
  LogIn,
  UserPlus,
  UsersRound,
  Building2,
  GraduationCap,
  Globe,
  MapPin,
  ShieldCheck,
  Sparkles,
  Users,
  Trophy,
} from 'lucide-react';
import { entityApi, errMsg, resolveFileUrl } from '../services/api';
import { useEntity } from '../context/EntityContext';
import BrandLogo from '../components/ui/BrandLogo';
import { getMediaStyle } from '../components/ui/MediaAdjuster';
import { setPageSeo } from '../utils/seo';

const VERIFIED_LABELS = {
  institute: 'Verified Institution',
  company: 'Verified Company',
  organization: 'Verified Organization',
};

const LOGIN_LABELS = {
  institute: 'Student Login',
  company: 'Employee Login',
  organization: 'Member Login',
};

const CATEGORY_ICONS = {
  institute: GraduationCap,
  company: Building2,
  organization: Globe,
};

export default function EntityWelcome() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const { selectedEntity, selectEntity } = useEntity();

  const [entity, setEntity] = useState(() =>
    selectedEntity?.slug === slug ? selectedEntity : null
  );
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState('');
  const [logoErr, setLogoErr] = useState(false);
  const [bannerErr, setBannerErr] = useState(false);

  useEffect(() => {
    setLogoErr(false);
    setBannerErr(false);
  }, [entity?.logoUrl, entity?.bannerUrl]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setErr('');
    entityApi
      .get(slug)
      .then((data) => {
        if (!active) return;
        setEntity(data);
        selectEntity(data);
        setPageSeo({
          title: `${data.name} — TeamMatch Workspace`,
          description: data.description || `Join ${data.name} on TeamMatch to connect, collaborate, and build better teams.`,
        });
      })
      .catch((e) => {
        if (!active) return;
        setErr(errMsg(e));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [slug, selectEntity]);

  if (loading && !entity) {
    return (
      <div className="min-h-screen bg-[var(--background)] flex flex-col items-center justify-center gap-3">
        <div className="w-10 h-10 rounded-full border-3 border-[var(--border)] border-t-[#6C63FF] animate-spin" />
        <span className="text-[13px] font-semibold text-[var(--text-secondary)]">
          Loading workspace portal...
        </span>
      </div>
    );
  }

  if (err && !entity) {
    return (
      <div className="min-h-screen bg-[var(--background)] flex items-center justify-center p-6">
        <div className="max-w-md w-full rounded-[24px] bg-[var(--card)] border border-[var(--border)] p-8 text-center space-y-4">
          <ShieldCheck className="w-12 h-12 text-red-500 mx-auto" />
          <h2 className="text-[20px] font-extrabold">Entity Unavailable</h2>
          <p className="text-[13px] text-[var(--text-secondary)]">{err}</p>
          <Link
            to="/"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[var(--text-primary)] text-[var(--background)] text-[13px] font-bold"
          >
            <ArrowLeft className="w-4 h-4" /> Back to Categories
          </Link>
        </div>
      </div>
    );
  }

  const isApprovedVerified = Boolean(entity?.isVerified && entity?.approvalStatus === 'approved');
  const verifiedBadgeText = VERIFIED_LABELS[entity?.category] || 'Verified Workspace';
  const loginButtonLabel = LOGIN_LABELS[entity?.category] || 'Member Login';
  const CatIcon = CATEGORY_ICONS[entity?.category] || Globe;

  return (
    <div className="min-h-screen bg-[var(--background)] text-[var(--text-primary)] flex flex-col relative overflow-hidden">
      {/* Subtle Ambient Background */}
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute -top-40 left-1/2 -translate-x-1/2 w-[1000px] h-[520px] bg-gradient-to-r from-[#6C63FF]/14 via-blue-500/10 to-emerald-500/10 blur-[80px] rounded-full" />
      </div>

      {/* Header */}
      <header className="relative z-10 max-w-[1100px] w-full mx-auto px-5 sm:px-8 h-[72px] flex items-center justify-between">
        <Link
          to={`/explore/${entity.category}`}
          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[var(--card)] border border-[var(--border)] hover:bg-[var(--surface)] text-[12px] font-semibold transition"
        >
          <ArrowLeft className="w-3.5 h-3.5" /> Change {entity.category}
        </Link>

        <div className="flex items-center gap-2 text-[12px] font-semibold text-[var(--text-secondary)]">
          <span>Powered by</span>
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[var(--card)] border border-[var(--border)] text-[var(--text-primary)] font-extrabold">
            <BrandLogo size="sm" wordmarkClassName="text-[12.5px]" />
          </span>
        </div>
      </header>

      {/* Center Welcome Card */}
      <main className="relative z-10 flex-1 flex items-center justify-center px-5 py-8">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45 }}
          className="relative max-w-[780px] w-full rounded-[28px] bg-[var(--card)] border border-[var(--border)] shadow-[0_24px_64px_rgba(0,0,0,0.08)] overflow-hidden text-center"
        >
          {/* Entity Cover Banner (or sleek branded gradient fallback) */}
          <div className="relative h-40 sm:h-52 w-full bg-gradient-to-br from-[#6C63FF]/18 via-blue-500/15 to-emerald-500/15 overflow-hidden">
            {entity.bannerUrl && !bannerErr && (
              <>
                <img
                  src={resolveFileUrl(entity.bannerUrl)}
                  alt={`${entity.name} banner`}
                  onError={() => setBannerErr(true)}
                  style={getMediaStyle(entity.bannerAdjust, 'cover')}
                  className="w-full h-full"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/45 via-black/10 to-black/15" />
              </>
            )}

            {/* Organizer Login Button — Top Right Corner of Welcome Card */}
            <div className="absolute top-4 right-4 z-10">
              <button
                type="button"
                onClick={() => navigate(`/login?entity=${entity.slug}&mode=organizer`)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-white/95 dark:bg-zinc-900/90 backdrop-blur-sm border border-[var(--border)] hover:border-[#6C63FF]/50 hover:text-[#6C63FF] text-[12px] font-bold text-[var(--text-primary)] shadow-md transition cursor-pointer"
              >
                <ShieldCheck className="w-3.5 h-3.5 text-[#6C63FF]" />
                <span>Organizer Login</span>
              </button>
            </div>
          </div>

          <div className="px-7 sm:px-11 pb-8 sm:pb-10 space-y-6">
          {/* Entity Logo floating cleanly over banner edge */}
          <div className="flex flex-col items-center gap-3 -mt-14 relative z-10">
            <div className="w-28 h-28 rounded-[26px] border-4 border-[var(--card)] bg-white dark:bg-zinc-900 shadow-xl flex items-center justify-center overflow-hidden p-1.5">
              {entity.logoUrl && !logoErr ? (
                <img
                  src={resolveFileUrl(entity.logoUrl)}
                  alt={`${entity.name} logo`}
                  onError={() => setLogoErr(true)}
                  style={getMediaStyle(entity.logoAdjust, 'contain')}
                  className="w-full h-full rounded-[18px]"
                />
              ) : (
                <span className="text-[32px] font-black bg-gradient-to-br from-[#6C63FF] to-blue-500 bg-clip-text text-transparent">
                  {entity.name?.slice(0, 2).toUpperCase()}
                </span>
              )}
            </div>

            {/* Verified Badge — Shown ONLY when approved & verified */}
            {isApprovedVerified && (
              <div className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/25 text-emerald-600 text-[12px] font-bold">
                <BadgeCheck className="w-4 h-4" />
                <span>{verifiedBadgeText}</span>
              </div>
            )}
          </div>

          {/* Entity Name & Welcome Copy */}
          <div className="space-y-2.5">
            <div className="inline-flex items-center gap-1.5 text-[11.5px] font-bold uppercase tracking-widest text-[#6C63FF]">
              <CatIcon className="w-3.5 h-3.5" /> Welcome to TeamMatch
            </div>
            <h1 className="text-[28px] sm:text-[38px] font-extrabold tracking-tight leading-tight">
              {entity.name}
            </h1>
            <p className="text-[16px] sm:text-[18px] font-semibold bg-gradient-to-r from-[#6C63FF] via-blue-500 to-emerald-500 bg-clip-text text-transparent">
              {entity.tagline || 'Connect. Collaborate. Build Better Teams.'}
            </p>
            {entity.description && (
              <p className="text-[13.5px] text-[var(--text-secondary)] max-w-xl mx-auto leading-relaxed pt-1">
                {entity.description}
              </p>
            )}
          </div>

          {/* Entity Meta Pills */}
          <div className="flex flex-wrap items-center justify-center gap-2.5 text-[12px] text-[var(--text-secondary)]">
            {(entity.city || entity.state) && (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[var(--surface)] border border-[var(--border)]">
                <MapPin className="w-3.5 h-3.5 text-[#6C63FF]" />
                {[entity.city, entity.state, entity.country].filter(Boolean).join(', ')}
              </span>
            )}
            {entity.stats && (
              <>
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[var(--surface)] border border-[var(--border)]">
                  <Users className="w-3.5 h-3.5 text-emerald-500" />
                  {entity.stats.membersCount || 0} Active Members
                </span>
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[var(--surface)] border border-[var(--border)]">
                  <Trophy className="w-3.5 h-3.5 text-amber-500" />
                  {entity.stats.competitionsCount || 0} Competitions
                </span>
              </>
            )}
          </div>

          {/* Primary Actions: Login or Create Account (NO automatic redirect!) */}
          <div className="pt-3 grid sm:grid-cols-2 gap-3.5 max-w-lg mx-auto">
            <button
              type="button"
              onClick={() => navigate(`/login?entity=${entity.slug}`)}
              className="py-3.5 px-6 rounded-2xl bg-[var(--text-primary)] text-[var(--background)] hover:opacity-90 font-bold text-[14px] flex items-center justify-center gap-2 shadow-md transition cursor-pointer"
            >
              <LogIn className="w-4 h-4" />
              <span>{loginButtonLabel}</span>
            </button>

            <button
              type="button"
              onClick={() => navigate(`/register?entity=${entity.slug}`)}
              className="py-3.5 px-6 rounded-2xl bg-gradient-to-r from-[#6C63FF] to-[#4F46E5] hover:opacity-95 text-white font-bold text-[14px] flex items-center justify-center gap-2 shadow-md transition cursor-pointer whitespace-nowrap"
            >
              <UserPlus className="w-4 h-4 shrink-0" />
              <span>Create Account / Sign Up</span>
              <ArrowRight className="w-4 h-4 shrink-0" />
            </button>
          </div>

          {/* Registration Policy Note */}
          <div className="pt-3 border-t border-[var(--border)] flex flex-col sm:flex-row items-center justify-between gap-2 text-[11.5px] text-[var(--text-secondary)]">
            <span className="flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-[#6C63FF]" />
              {entity.registrationPolicy === 'official_email_required'
                ? `Official email verification required (${entity.approvedDomains?.join(', ') || 'approved domain'})`
                : entity.registrationPolicy === 'admin_approval_required'
                ? 'New registrations require Entity Admin approval'
                : 'Open registration • Optional official email OTP verification'}
            </span>
            <span className="font-semibold text-[var(--text-primary)]">Powered by TeamMatch</span>
          </div>
          </div>
        </motion.div>
      </main>
    </div>
  );
}
