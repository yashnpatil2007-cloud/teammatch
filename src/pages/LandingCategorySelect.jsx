import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  UsersRound,
  Building2,
  GraduationCap,
  Globe,
  ArrowRight,
  ShieldCheck,
  Sparkles,
  Brain,
  CheckCircle2,
  Mail,
  Phone,
  Send,
  Layers,
  Trophy,
} from 'lucide-react';
import { healthApi } from '../services/api';
import { useTheme } from '../context/ThemeContext';
import { Sun, Moon } from 'lucide-react';
import BrandLogo from '../components/ui/BrandLogo';
import { setPageSeo } from '../utils/seo';

const CATEGORIES = [
  {
    key: 'organization',
    order: 1,
    title: 'Organization',
    subtitle: 'Developer Guilds, NGOs & Innovation Communities',
    description:
      'Unite community builders, student chapters, non-profits, and civic-tech squads with AI-matched skill discovery and collaborative workspaces.',
    icon: Globe,
    gradient: 'from-violet-600 to-indigo-600',
    ringColor: 'hover:border-violet-500/50',
    badge: 'Communities & Chapters',
    highlights: ['Skill-verified member directory', 'Cohort & chapter hackathons', 'Cross-chapter team synergy'],
  },
  {
    key: 'institute',
    order: 2,
    title: 'Institute',
    subtitle: 'Universities, Engineering Colleges & Campuses',
    description:
      'Empower academic campuses like MIT Academy of Engineering with structured capstone teams, verified student credentials, and campus hackathons.',
    icon: GraduationCap,
    gradient: 'from-blue-600 to-cyan-500',
    ringColor: 'hover:border-blue-500/50',
    badge: 'Colleges & Campuses',
    highlights: ['Department & PRN metadata', 'Optional college domain OTP', 'Faculty & organizer judging'],
  },
  {
    key: 'company',
    order: 3,
    title: 'Company',
    subtitle: 'Enterprises, Startups & Product Engineering Teams',
    description:
      'Run internal innovation sprints, cross-department hackathon pods, and R&D task forces inside an isolated corporate workspace.',
    icon: Building2,
    gradient: 'from-emerald-600 to-teal-500',
    ringColor: 'hover:border-emerald-500/50',
    badge: 'Corporate & Startups',
    highlights: ['Designation & experience matching', 'Corporate email verification', 'Strict tenant data isolation'],
  },
];

export default function LandingCategorySelect() {
  const navigate = useNavigate();
  const { isDark, toggle } = useTheme();
  const [contactOpen, setContactOpen] = useState(false);
  const [sendingEmail, setSendingEmail] = useState(false);
  const [formSent, setFormSent] = useState(false);
  const [sendErr, setSendErr] = useState('');
  const [contactForm, setContactForm] = useState({ name: '', email: '', message: '' });

  useEffect(() => {
    healthApi.check().catch(() => {});
    setPageSeo({
      title: 'TeamMatch — AI-Powered Team Formation & Open Hackathons',
      description:
        'Connect. Collaborate. Build Better Teams. Choose Organization, Institute, Company, or explore live Open Hackathons powered by TeamMatch AI.',
    });
  }, []);

  const handleContactSubmit = async (e) => {
    e.preventDefault();
    if (!contactForm.name || !contactForm.email || !contactForm.message) return;
    setSendingEmail(true);
    setSendErr('');
    try {
      const formData = new FormData();
      formData.append('access_key', '70d9fbfa-9385-42fa-bf36-e9c50b2da0ec');
      formData.append('name', contactForm.name);
      formData.append('email', contactForm.email);
      formData.append('subject', `[TeamMatch SaaS] Inquiry from ${contactForm.name}`);
      formData.append('message', contactForm.message);
      const res = await fetch('https://api.web3forms.com/submit', { method: 'POST', body: formData });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.success) {
        setFormSent(true);
      } else {
        setSendErr(data.message || 'Could not dispatch message automatically.');
      }
    } catch {
      setSendErr('Network error while sending message.');
    } finally {
      setSendingEmail(false);
    }
  };

  return (
    <div className="min-h-screen bg-[var(--background)] text-[var(--text-primary)] flex flex-col">
      {/* Top SaaS Navigation */}
      <header className="sticky top-0 z-40 bg-[var(--background)]/85 backdrop-blur-xl border-b border-[var(--border)]">
        <div className="max-w-[1220px] mx-auto px-5 sm:px-8 h-[68px] flex items-center justify-between gap-4">
          <Link to="/" className="flex items-center gap-2.5">
            <BrandLogo size="md" wordmarkClassName="text-[19px]" badge="SaaS" />
          </Link>

          <div className="flex items-center gap-2.5 sm:gap-3">
            <button
              type="button"
              onClick={toggle}
              className="w-9 h-9 rounded-full border border-[var(--border)] bg-[var(--card)] flex items-center justify-center text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition cursor-pointer"
              title="Toggle theme"
            >
              {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
            <Link
              to="/hackathons"
              className="hidden sm:inline-flex items-center gap-1.5 text-[13px] font-bold px-3.5 py-2 rounded-full bg-[#6C63FF]/10 text-[#6C63FF] hover:bg-[#6C63FF]/15 transition"
            >
              <Trophy className="w-3.5 h-3.5" /> Open Hackathons
            </Link>
            <button
              type="button"
              onClick={() => setContactOpen((v) => !v)}
              className="hidden sm:inline-flex items-center gap-1.5 text-[13px] font-semibold px-3.5 py-2 rounded-full text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--surface)] transition cursor-pointer"
            >
              <Mail className="w-3.5 h-3.5" /> Contact
            </button>
            <Link
              to="/login?mode=entity_admin"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-[var(--card)] border border-[var(--border)] hover:border-[#6C63FF]/50 text-[12.5px] font-semibold transition"
            >
              <Building2 className="w-3.5 h-3.5 text-[#6C63FF]" />
              <span className="hidden sm:inline">Entity Admin</span>
            </Link>
            <Link
              to="/login?mode=admin"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[var(--text-primary)] text-[var(--background)] hover:opacity-90 text-[12.5px] font-bold transition"
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>Super Admin</span>
            </Link>
          </div>
        </div>
      </header>

      {/* Main Category Selection Hero */}
      <main className="flex-1 relative overflow-hidden">
        <div className="absolute inset-0 pointer-events-none">
          <div className="absolute -top-36 left-1/2 -translate-x-1/2 w-[1100px] h-[550px] bg-gradient-to-r from-[#6C63FF]/12 via-blue-500/10 to-emerald-500/10 blur-[80px] rounded-full" />
        </div>

        <div className="relative max-w-[1220px] mx-auto px-5 sm:px-8 py-12 lg:py-16">
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45 }}
            className="text-center max-w-[740px] mx-auto"
          >
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[var(--card)] border border-[var(--border)] shadow-sm text-[12px] font-semibold text-[var(--text-secondary)]">
              <Sparkles className="w-3.5 h-3.5 text-[#6C63FF]" />
              <span>Multi-Tenant AI Team Formation Platform</span>
            </div>

            <h1 className="mt-5 text-[34px] sm:text-[46px] lg:text-[52px] font-extrabold tracking-[-0.03em] leading-[1.06]">
              Select Your{' '}
              <span className="bg-gradient-to-r from-[#6C63FF] via-blue-500 to-emerald-500 bg-clip-text text-transparent">
                Workspace Category
              </span>
            </h1>

            <p className="mt-4 text-[15px] sm:text-[17px] text-[var(--text-secondary)] leading-relaxed">
              Connect. Collaborate. Build Better Teams. Choose whether you belong to an{' '}
              <strong className="text-[var(--text-primary)]">Organization</strong>,{' '}
              <strong className="text-[var(--text-primary)]">Institute</strong>, or{' '}
              <strong className="text-[var(--text-primary)]">Company</strong> to enter your dedicated portal.
            </p>
          </motion.div>

          {/* 3 Category Selection Cards in Exact Order: 1. Organization, 2. Institute, 3. Company */}
          <div className="mt-12 grid md:grid-cols-3 gap-6">
            {CATEGORIES.map((cat, idx) => {
              const Icon = cat.icon;
              return (
                <motion.div
                  key={cat.key}
                  initial={{ opacity: 0, y: 18 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.4, delay: idx * 0.08 }}
                  onClick={() => navigate(`/explore/${cat.key}`)}
                  className={`group relative rounded-[24px] bg-[var(--card)] border-2 border-[var(--border)] ${cat.ringColor} p-7 shadow-[0_12px_36px_rgba(0,0,0,0.04)] hover:shadow-[0_20px_48px_rgba(0,0,0,0.09)] transition-all duration-200 cursor-pointer flex flex-col justify-between`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-5">
                      <div
                        className={`w-13 h-13 rounded-2xl bg-gradient-to-br ${cat.gradient} flex items-center justify-center text-white shadow-md group-hover:scale-105 transition-transform`}
                      >
                        <Icon className="w-6 h-6" />
                      </div>
                      <span className="text-[11px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full bg-[var(--surface)] border border-[var(--border)] text-[var(--text-secondary)]">
                        {cat.badge}
                      </span>
                    </div>

                    <div className="text-[11px] font-bold uppercase tracking-widest text-[var(--text-secondary)]">
                      0{cat.order} • Workspace
                    </div>
                    <h2 className="mt-1 text-[24px] font-extrabold tracking-tight text-[var(--text-primary)] group-hover:text-[#6C63FF] transition-colors">
                      {cat.title}
                    </h2>
                    <div className="text-[12.5px] font-semibold text-[#6C63FF] mt-0.5">{cat.subtitle}</div>

                    <p className="mt-3.5 text-[13.5px] leading-relaxed text-[var(--text-secondary)]">
                      {cat.description}
                    </p>

                    <ul className="mt-5 space-y-2 pt-4 border-t border-[var(--border)]">
                      {cat.highlights.map((item) => (
                        <li key={item} className="flex items-center gap-2 text-[12.5px] text-[var(--text-secondary)]">
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      navigate(`/explore/${cat.key}`);
                    }}
                    className="mt-7 w-full py-3.5 px-5 rounded-2xl bg-[var(--text-primary)] text-[var(--background)] font-bold text-[13.5px] flex items-center justify-center gap-2 group-hover:bg-gradient-to-r group-hover:from-[#6C63FF] group-hover:to-[#4F46E5] group-hover:text-white transition-all cursor-pointer"
                  >
                    <span>Continue as {cat.title}</span>
                    <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
                  </button>
                </motion.div>
              );
            })}
          </div>

          {/* 4th Option: Open Hackathons & Public Events (Unstop-style) */}
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: 0.24 }}
            onClick={() => navigate('/hackathons')}
            className="mt-6 group relative overflow-hidden rounded-[24px] bg-gradient-to-r from-[#6C63FF] via-[#4F46E5] to-[#0EA5E9] text-white p-6 sm:p-8 shadow-[0_14px_40px_rgba(79,70,229,0.22)] hover:shadow-[0_20px_50px_rgba(79,70,229,0.34)] transition-all cursor-pointer flex flex-col lg:flex-row lg:items-center justify-between gap-6"
          >
            <div className="space-y-2.5 max-w-2xl">
              <div className="flex flex-wrap items-center gap-2 text-[11px] font-bold uppercase tracking-wider">
                <span className="px-2.5 py-1 rounded-full bg-white/20 backdrop-blur-sm border border-white/25">
                  04 • Public Events
                </span>
                <span className="px-2.5 py-1 rounded-full bg-emerald-400/25 border border-emerald-200/30">
                  Open to Everyone • Like Unstop
                </span>
              </div>
              <h2 className="text-[24px] sm:text-[28px] font-extrabold tracking-tight flex items-center gap-2.5">
                <Trophy className="w-6 h-6 shrink-0" />
                Open Hackathons &amp; Competitions
              </h2>
              <p className="text-[13.5px] sm:text-[14.5px] text-white/90 leading-relaxed">
                Don&apos;t need a private workspace? Browse live public hackathons across colleges, organizations, and companies — explore problem statements, form AI-matched teams, and compete from anywhere.
              </p>
              <div className="flex flex-wrap gap-x-5 gap-y-1.5 pt-1 text-[12px] font-semibold text-white/90">
                <span className="flex items-center gap-1.5"><CheckCircle2 className="w-3.5 h-3.5 text-emerald-300" /> Public microsite pages</span>
                <span className="flex items-center gap-1.5"><CheckCircle2 className="w-3.5 h-3.5 text-emerald-300" /> Cross-campus team formation</span>
                <span className="flex items-center gap-1.5"><CheckCircle2 className="w-3.5 h-3.5 text-emerald-300" /> Verified prizes &amp; results</span>
              </div>
            </div>

            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                navigate('/hackathons');
              }}
              className="px-7 py-3.5 rounded-2xl bg-white text-[#4F46E5] font-extrabold text-[14px] flex items-center justify-center gap-2 shadow-md group-hover:scale-[1.02] transition-transform shrink-0 cursor-pointer"
            >
              <span>Explore Open Hackathons</span>
              <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
            </button>
          </motion.div>

          {/* Enterprise Capability Strip */}
          <div className="mt-14 grid sm:grid-cols-3 gap-4">
            <div className="p-4 rounded-2xl bg-[var(--card)] border border-[var(--border)] flex items-center gap-3.5">
              <div className="w-10 h-10 rounded-xl bg-[#6C63FF]/10 text-[#6C63FF] flex items-center justify-center shrink-0">
                <Brain className="w-5 h-5" />
              </div>
              <div>
                <div className="text-[13px] font-bold">Explainable AI Matching</div>
                <div className="text-[11.5px] text-[var(--text-secondary)]">
                  6-factor skill, gap, aptitude &amp; working-style synergy
                </div>
              </div>
            </div>
            <div className="p-4 rounded-2xl bg-[var(--card)] border border-[var(--border)] flex items-center gap-3.5">
              <div className="w-10 h-10 rounded-xl bg-emerald-500/10 text-emerald-600 flex items-center justify-center shrink-0">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <div>
                <div className="text-[13px] font-bold">Multi-Tenant Data Isolation</div>
                <div className="text-[11.5px] text-[var(--text-secondary)]">
                  Each entity operates inside a secure private environment
                </div>
              </div>
            </div>
            <div className="p-4 rounded-2xl bg-[var(--card)] border border-[var(--border)] flex items-center gap-3.5">
              <div className="w-10 h-10 rounded-xl bg-blue-500/10 text-blue-600 flex items-center justify-center shrink-0">
                <Layers className="w-5 h-5" />
              </div>
              <div>
                <div className="text-[13px] font-bold">Built-In Agile Workspace</div>
                <div className="text-[11.5px] text-[var(--text-secondary)]">
                  Kanban boards, milestones, chat, judging &amp; submissions
                </div>
              </div>
            </div>
          </div>

          {/* Collapsible Contact & Support Drawer */}
          {contactOpen && (
            <div className="mt-10 p-6 sm:p-8 rounded-[24px] bg-[var(--card)] border border-[var(--border)] shadow-lg grid md:grid-cols-2 gap-6 items-start">
              <div className="space-y-3">
                <div className="text-[11px] font-bold uppercase tracking-widest text-[#6C63FF]">
                  TeamMatch Support Desk
                </div>
                <h3 className="text-[22px] font-extrabold">Need help onboarding your Institution or Company?</h3>
                <p className="text-[13px] text-[var(--text-secondary)]">
                  Reach out directly to our platform team or send a quick message using the form.
                </p>
                <div className="pt-2 space-y-2 text-[13px]">
                  <a href="mailto:aiteammatch@gmail.com" className="flex items-center gap-2 font-semibold text-[#6C63FF] hover:underline">
                    <Mail className="w-4 h-4" /> aiteammatch@gmail.com
                  </a>
                  <a href="https://wa.me/919175315237" target="_blank" rel="noreferrer" className="flex items-center gap-2 font-semibold text-emerald-600 hover:underline">
                    <Phone className="w-4 h-4" /> +91 91753 15237 (WhatsApp &amp; Helpline)
                  </a>
                </div>
              </div>

              <div>
                {formSent ? (
                  <div className="p-6 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 text-center space-y-2">
                    <CheckCircle2 className="w-8 h-8 text-emerald-600 mx-auto" />
                    <div className="font-bold text-[15px]">Message Sent to aiteammatch@gmail.com!</div>
                    <button
                      type="button"
                      onClick={() => {
                        setFormSent(false);
                        setContactForm({ name: '', email: '', message: '' });
                      }}
                      className="text-[12px] font-semibold underline cursor-pointer"
                    >
                      Send another message
                    </button>
                  </div>
                ) : (
                  <form onSubmit={handleContactSubmit} className="space-y-3">
                    <div className="grid sm:grid-cols-2 gap-3">
                      <input
                        required
                        placeholder="Your Name"
                        value={contactForm.name}
                        onChange={(e) => setContactForm({ ...contactForm, name: e.target.value })}
                        className="px-3.5 py-2.5 rounded-xl border border-[var(--border)] bg-[var(--background)] text-[13px] outline-none"
                      />
                      <input
                        required
                        type="email"
                        placeholder="Your Email"
                        value={contactForm.email}
                        onChange={(e) => setContactForm({ ...contactForm, email: e.target.value })}
                        className="px-3.5 py-2.5 rounded-xl border border-[var(--border)] bg-[var(--background)] text-[13px] outline-none"
                      />
                    </div>
                    <textarea
                      required
                      rows={3}
                      placeholder="How can we help you?"
                      value={contactForm.message}
                      onChange={(e) => setContactForm({ ...contactForm, message: e.target.value })}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-[var(--border)] bg-[var(--background)] text-[13px] outline-none resize-none"
                    />
                    {sendErr && <div className="text-[12px] text-red-600">{sendErr}</div>}
                    <button
                      type="submit"
                      disabled={sendingEmail}
                      className="w-full py-2.5 rounded-xl bg-gradient-to-r from-[#6C63FF] to-[#4F46E5] text-white font-bold text-[13px] flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <Send className="w-3.5 h-3.5" /> {sendingEmail ? 'Sending...' : 'Send to aiteammatch@gmail.com'}
                    </button>
                  </form>
                )}
              </div>
            </div>
          )}
        </div>
      </main>

      {/* Footer */}
      <footer className="border-t border-[var(--border)] bg-[var(--card)] py-6">
        <div className="max-w-[1220px] mx-auto px-5 sm:px-8 flex flex-col sm:flex-row items-center justify-between gap-3 text-[12px] text-[var(--text-secondary)]">
          <div>
            © 2026 <strong className="text-[var(--text-primary)]">TeamMatch AI</strong> — Multi-Tenant SaaS Platform
          </div>
          <div className="flex items-center gap-5">
            <a href="mailto:aiteammatch@gmail.com" className="hover:text-[var(--text-primary)]">
              aiteammatch@gmail.com
            </a>
            <Link to="/login" className="font-semibold text-[var(--text-primary)] hover:underline">
              Platform Login →
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
