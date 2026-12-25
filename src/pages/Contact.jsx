import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowLeft,
  Mail,
  Phone,
  Send,
  CheckCircle2,
  Clock,
  Building2,
  Trophy,
  Sun,
  Moon,
  UsersRound,
  AlertCircle,
  MessageSquare,
} from 'lucide-react';
import { useTheme } from '../context/ThemeContext';
import BrandLogo from '../components/ui/BrandLogo';
import { setPageSeo } from '../utils/seo';

export default function Contact() {
  const { isDark, toggle } = useTheme();
  const [form, setForm] = useState({
    name: '',
    email: '',
    organization: '',
    topic: 'General Question',
    message: '',
  });
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const [err, setErr] = useState('');

  useEffect(() => {
    setPageSeo({
      title: 'Contact TeamMatch — Support & Institutional Onboarding',
      description:
        'Contact TeamMatch for college, company, or organization onboarding, open hackathon hosting, partnerships, or support.',
    });
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.name.trim() || !form.email.trim() || !form.message.trim()) return;
    setSending(true);
    setErr('');
    try {
      const formData = new FormData();
      formData.append('access_key', '70d9fbfa-9385-42fa-bf36-e9c50b2da0ec');
      formData.append('name', form.name.trim());
      formData.append('email', form.email.trim());
      formData.append(
        'subject',
        `[TeamMatch] ${form.topic} — ${form.name.trim()}${form.organization.trim() ? ` (${form.organization.trim()})` : ''}`
      );
      formData.append(
        'message',
        `Organization / College: ${form.organization.trim() || 'Not specified'}\nTopic: ${form.topic}\n\n${form.message.trim()}`
      );

      const res = await fetch('https://api.web3forms.com/submit', {
        method: 'POST',
        body: formData,
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.success) {
        setSent(true);
      } else {
        setErr(data.message || 'Could not send your message right now. Please email aiteammatch@gmail.com directly.');
      }
    } catch {
      setErr('Network error while sending message. Please try again or email aiteammatch@gmail.com directly.');
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="min-h-screen bg-[var(--background)] text-[var(--text-primary)] flex flex-col">
      {/* Top Navbar */}
      <header className="sticky top-0 z-40 bg-[var(--card)]/90 backdrop-blur-xl border-b border-[var(--border)]">
        <div className="max-w-[1220px] mx-auto px-5 sm:px-8 h-[68px] flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-[var(--border)] bg-[var(--surface)] hover:bg-[var(--card)] text-[12px] font-semibold transition"
            >
              <ArrowLeft className="w-3.5 h-3.5" /> Home
            </Link>
            <Link to="/" className="hidden sm:flex items-center">
              <BrandLogo size="sm" wordmarkClassName="text-[17px]" />
            </Link>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={toggle}
              className="w-9 h-9 rounded-full border border-[var(--border)] bg-[var(--surface)] flex items-center justify-center text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition cursor-pointer"
              title="Toggle theme"
            >
              {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
            <Link
              to="/hackathons"
              className="hidden sm:inline-flex items-center gap-1.5 text-[12.5px] font-bold px-3.5 py-2 rounded-full bg-[#6C63FF]/10 text-[#6C63FF] hover:bg-[#6C63FF]/15 transition"
            >
              <Trophy className="w-3.5 h-3.5" /> Open Hackathons
            </Link>
            <Link
              to="/login"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[var(--text-primary)] text-[var(--background)] hover:opacity-90 text-[12.5px] font-bold transition"
            >
              <UsersRound className="w-3.5 h-3.5" /> Login
            </Link>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-[1140px] w-full mx-auto px-5 sm:px-8 py-12 lg:py-16 space-y-10">
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35 }}
          className="text-center max-w-2xl mx-auto space-y-3"
        >
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[var(--card)] border border-[var(--border)] text-[11.5px] font-bold uppercase tracking-wider text-[#6C63FF] shadow-xs">
            <MessageSquare className="w-3.5 h-3.5" /> TeamMatch Support Desk
          </div>
          <h1 className="text-[32px] sm:text-[42px] font-extrabold tracking-tight leading-tight">
            Let&apos;s Build Better Teams{' '}
            <span className="bg-gradient-to-r from-[#6C63FF] to-[#0EA5E9] bg-clip-text text-transparent">
              Together
            </span>
          </h1>
          <p className="text-[14.5px] sm:text-[16px] text-[var(--text-secondary)] leading-relaxed">
            Want to onboard your college, company, or community, host an open hackathon, or ask a question? Send us a direct message and we&apos;ll get back to you promptly.
          </p>
        </motion.div>

        <div className="grid lg:grid-cols-[0.92fr_1.08fr] gap-7 items-start">
          {/* Left: Direct Contact Details */}
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.38, delay: 0.05 }}
            className="space-y-4"
          >
            <a
              href="mailto:aiteammatch@gmail.com"
              className="block p-5 rounded-2xl bg-[var(--card)] border border-[var(--border)] hover:border-[#6C63FF]/50 shadow-[0_1px_2px_rgba(15,23,42,0.04),0_8px_24px_rgba(15,23,42,0.03)] transition group"
            >
              <div className="flex items-start gap-4">
                <div className="w-11 h-11 rounded-xl bg-[#6C63FF]/10 text-[#6C63FF] flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                  <Mail className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <div className="text-[11.5px] font-bold uppercase tracking-wider text-[var(--text-secondary)]">
                    Official Email
                  </div>
                  <div className="text-[15.5px] font-extrabold text-[var(--text-primary)] group-hover:text-[#6C63FF] transition-colors break-all mt-0.5">
                    aiteammatch@gmail.com
                  </div>
                  <div className="text-[12.5px] text-[var(--text-secondary)] mt-1">
                    For partnerships, demos, onboarding &amp; official inquiries.
                  </div>
                </div>
              </div>
            </a>

            <a
              href="https://wa.me/919175315237"
              target="_blank"
              rel="noopener noreferrer"
              className="block p-5 rounded-2xl bg-[var(--card)] border border-[var(--border)] hover:border-emerald-500/50 shadow-[0_1px_2px_rgba(15,23,42,0.04),0_8px_24px_rgba(15,23,42,0.03)] transition group"
            >
              <div className="flex items-start gap-4">
                <div className="w-11 h-11 rounded-xl bg-emerald-500/10 text-emerald-600 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                  <Phone className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-[11.5px] font-bold uppercase tracking-wider text-[var(--text-secondary)]">
                    WhatsApp &amp; Helpline
                  </div>
                  <div className="text-[15.5px] font-extrabold text-[var(--text-primary)] group-hover:text-emerald-600 transition-colors mt-0.5">
                    +91 91753 15237
                  </div>
                  <div className="text-[12.5px] text-[var(--text-secondary)] mt-1">
                    Chat with us directly on WhatsApp for quick assistance.
                  </div>
                </div>
              </div>
            </a>

            <div className="p-5 rounded-2xl bg-[var(--card)] border border-[var(--border)] shadow-[0_1px_2px_rgba(15,23,42,0.04),0_8px_24px_rgba(15,23,42,0.03)] space-y-3">
              <div className="flex items-center gap-2 text-[13.5px] font-extrabold">
                <Clock className="w-4 h-4 text-[#0EA5E9]" /> Quick Response &amp; Support
              </div>
              <p className="text-[12.5px] text-[var(--text-secondary)] leading-relaxed">
                We typically reply within <strong>24 hours</strong> on business days. Messages submitted through this form arrive directly in our official Gmail inbox.
              </p>
              <div className="pt-2 border-t border-[var(--border)] flex flex-wrap gap-2">
                <Link
                  to="/explore/institute"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[var(--surface)] border border-[var(--border)] text-[11.5px] font-bold hover:border-[#6C63FF]/50 transition"
                >
                  <Building2 className="w-3.5 h-3.5 text-[#6C63FF]" /> Request Institute
                </Link>
                <Link
                  to="/hackathons"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[var(--surface)] border border-[var(--border)] text-[11.5px] font-bold hover:border-[#6C63FF]/50 transition"
                >
                  <Trophy className="w-3.5 h-3.5 text-amber-500" /> Explore Hackathons
                </Link>
              </div>
            </div>
          </motion.div>

          {/* Right: Direct Contact Form */}
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.38, delay: 0.1 }}
            className="p-6 sm:p-8 rounded-[24px] bg-[var(--card)] border border-[var(--border)] shadow-[0_1px_2px_rgba(15,23,42,0.04),0_12px_36px_rgba(15,23,42,0.05)]"
          >
            {sent ? (
              <div className="py-10 text-center space-y-4">
                <div className="w-14 h-14 rounded-2xl bg-emerald-500/12 text-emerald-600 mx-auto flex items-center justify-center">
                  <CheckCircle2 className="w-8 h-8" />
                </div>
                <div className="space-y-1.5">
                  <h2 className="text-[22px] font-extrabold">Message Sent Successfully!</h2>
                  <p className="text-[13.5px] text-[var(--text-secondary)] max-w-md mx-auto">
                    Your inquiry has been delivered directly to <strong>aiteammatch@gmail.com</strong>. We&apos;ll reply to <strong>{form.email}</strong> shortly.
                  </p>
                </div>
                <div className="flex flex-wrap justify-center gap-2.5 pt-2">
                  <button
                    type="button"
                    onClick={() => {
                      setSent(false);
                      setForm({ name: '', email: '', organization: '', topic: 'General Question', message: '' });
                    }}
                    className="px-5 py-2.5 rounded-full border border-[var(--border)] bg-[var(--surface)] text-[13px] font-bold cursor-pointer"
                  >
                    Send Another Message
                  </button>
                  <Link
                    to="/"
                    className="px-5 py-2.5 rounded-full bg-gradient-to-r from-[#6C63FF] to-[#4F46E5] text-white text-[13px] font-bold"
                  >
                    Back to Home
                  </Link>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="space-y-1 pb-2 border-b border-[var(--border)]">
                  <h2 className="text-[20px] font-extrabold">Send Us a Message</h2>
                  <p className="text-[12.5px] text-[var(--text-secondary)]">
                    Goes straight to our inbox without leaving the website.
                  </p>
                </div>

                <div className="grid sm:grid-cols-2 gap-3.5">
                  <div>
                    <label className="block text-[12px] font-bold mb-1.5">Full Name *</label>
                    <input
                      required
                      value={form.name}
                      onChange={(e) => setForm({ ...form, name: e.target.value })}
                      placeholder="Your full name"
                      className="w-full px-4 py-2.5 rounded-xl border border-[var(--border)] bg-[var(--background)] text-[13.5px]"
                    />
                  </div>
                  <div>
                    <label className="block text-[12px] font-bold mb-1.5">Email Address *</label>
                    <input
                      required
                      type="email"
                      value={form.email}
                      onChange={(e) => setForm({ ...form, email: e.target.value })}
                      placeholder="you@example.com"
                      className="w-full px-4 py-2.5 rounded-xl border border-[var(--border)] bg-[var(--background)] text-[13.5px]"
                    />
                  </div>
                </div>

                <div className="grid sm:grid-cols-2 gap-3.5">
                  <div>
                    <label className="block text-[12px] font-bold mb-1.5">College / Company (Optional)</label>
                    <input
                      value={form.organization}
                      onChange={(e) => setForm({ ...form, organization: e.target.value })}
                      placeholder="e.g. MIT Academy of Engineering"
                      className="w-full px-4 py-2.5 rounded-xl border border-[var(--border)] bg-[var(--background)] text-[13.5px]"
                    />
                  </div>
                  <div>
                    <label className="block text-[12px] font-bold mb-1.5">Inquiry Topic</label>
                    <select
                      value={form.topic}
                      onChange={(e) => setForm({ ...form, topic: e.target.value })}
                      className="w-full px-4 py-2.5 rounded-xl border border-[var(--border)] bg-[var(--background)] text-[13.5px]"
                    >
                      <option value="General Question">General Question</option>
                      <option value="Onboard College / Institute">Onboard College / Institute</option>
                      <option value="Onboard Company / Organization">Onboard Company / Organization</option>
                      <option value="Host an Open Hackathon">Host an Open Hackathon</option>
                      <option value="Technical Support">Technical Support</option>
                      <option value="Pricing / Demo Request">Pricing / Demo Request</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-[12px] font-bold mb-1.5">Message *</label>
                  <textarea
                    required
                    rows={5}
                    value={form.message}
                    onChange={(e) => setForm({ ...form, message: e.target.value })}
                    placeholder="Tell us how we can help you..."
                    className="w-full px-4 py-3 rounded-xl border border-[var(--border)] bg-[var(--background)] text-[13.5px] resize-none"
                  />
                </div>

                {err && (
                  <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/20 text-[12.5px] text-red-600 flex items-start gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>{err}</span>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={sending}
                  className="w-full py-3.5 rounded-full bg-gradient-to-r from-[#6C63FF] to-[#4F46E5] hover:brightness-105 text-white font-bold text-[14px] flex items-center justify-center gap-2 shadow-[0_8px_20px_rgba(99,102,241,0.3)] disabled:opacity-50 transition cursor-pointer"
                >
                  <Send className="w-4 h-4" />
                  <span>{sending ? 'Sending Message...' : 'Send Message to aiteammatch@gmail.com'}</span>
                </button>
              </form>
            )}
          </motion.div>
        </div>
      </main>

      {/* Footer */}
      <footer className="border-t border-[var(--border)] bg-[var(--card)] py-6">
        <div className="max-w-[1220px] mx-auto px-5 sm:px-8 flex flex-col sm:flex-row items-center justify-between gap-3 text-[12px] text-[var(--text-secondary)]">
          <div>
            © 2026 <strong className="text-[var(--text-primary)]">TeamMatch AI</strong> — AI Team Formation &amp; Hackathon Platform
          </div>
          <div className="flex items-center gap-5">
            <a href="mailto:aiteammatch@gmail.com" className="hover:text-[var(--text-primary)]">
              aiteammatch@gmail.com
            </a>
            <Link to="/" className="font-semibold text-[var(--text-primary)] hover:underline">
              Back to Home →
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
