import { useState } from 'react';
import { Loader2, Smartphone, ShieldCheck } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { errMsg } from '../../services/api';

const GOOGLE_CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID || '';
const MICROSOFT_CLIENT_ID = import.meta.env.VITE_MICROSOFT_CLIENT_ID || '';

function GoogleIcon() {
  return (
    <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"
      />
      <path
        fill="#FBBC05"
        d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"
      />
    </svg>
  );
}

function MicrosoftIcon() {
  return (
    <svg className="w-4 h-4 shrink-0" viewBox="0 0 21 21" aria-hidden="true">
      <rect x="1" y="1" width="9" height="9" fill="#F25022" />
      <rect x="11" y="1" width="9" height="9" fill="#7FBA00" />
      <rect x="1" y="11" width="9" height="9" fill="#00A4EF" />
      <rect x="11" y="11" width="9" height="9" fill="#FFB900" />
    </svg>
  );
}

const loadGoogleScript = () =>
  new Promise((resolve, reject) => {
    if (window.google?.accounts?.oauth2) return resolve(window.google);
    const existing = document.querySelector('script[data-gsi="1"]');
    if (existing) {
      existing.addEventListener('load', () => resolve(window.google));
      existing.addEventListener('error', reject);
      return;
    }
    const script = document.createElement('script');
    script.src = 'https://accounts.google.com/gsi/client';
    script.async = true;
    script.defer = true;
    script.dataset.gsi = '1';
    script.onload = () => resolve(window.google);
    script.onerror = () => reject(new Error('Failed to load Google Sign-In script.'));
    document.head.appendChild(script);
  });

export default function SocialAuthButtons({ entityId, role = 'member', onSuccess, dividerLabel = 'or continue with email' }) {
  const { oauthLogin } = useAuth();
  const [busyProvider, setBusyProvider] = useState('');
  const [notice, setNotice] = useState('');
  const [err, setErr] = useState('');

  const handleGoogle = async () => {
    setErr('');
    setNotice('');
    if (!GOOGLE_CLIENT_ID) {
      setNotice(
        'Google Sign-In is ready to go live — add VITE_GOOGLE_CLIENT_ID in Vercel and GOOGLE_CLIENT_ID in Render to enable one-click Google login.'
      );
      return;
    }
    setBusyProvider('google');
    try {
      await loadGoogleScript();
      const tokenClient = window.google.accounts.oauth2.initTokenClient({
        client_id: GOOGLE_CLIENT_ID,
        scope: 'openid email profile',
        callback: async (resp) => {
          if (resp.error) {
            setErr(resp.error_description || 'Google Sign-In was cancelled.');
            setBusyProvider('');
            return;
          }
          try {
            const data = await oauthLogin({
              provider: 'google',
              accessToken: resp.access_token,
              entityId,
              role,
            });
            onSuccess?.(data);
          } catch (ex) {
            setErr(errMsg(ex));
          } finally {
            setBusyProvider('');
          }
        },
      });
      tokenClient.requestAccessToken();
    } catch (ex) {
      setErr(errMsg(ex));
      setBusyProvider('');
    }
  };

  const handleMicrosoft = () => {
    setErr('');
    setNotice('');
    if (!MICROSOFT_CLIENT_ID) {
      setNotice(
        'Microsoft Sign-In is ready to go live — add VITE_MICROSOFT_CLIENT_ID in Vercel and MICROSOFT_CLIENT_ID in Render to enable one-click Microsoft login.'
      );
      return;
    }
    setBusyProvider('microsoft');
    const redirectUri = `${window.location.origin}/login`;
    const authUrl =
      `https://login.microsoftonline.com/common/oauth2/v2.0/authorize` +
      `?client_id=${encodeURIComponent(MICROSOFT_CLIENT_ID)}` +
      `&response_type=token` +
      `&redirect_uri=${encodeURIComponent(redirectUri)}` +
      `&scope=${encodeURIComponent('openid profile email User.Read')}` +
      `&response_mode=fragment`;

    const popup = window.open(authUrl, 'tm-ms-oauth', 'width=500,height=640');
    if (!popup) {
      setErr('Popup blocked. Please allow popups for Microsoft Sign-In.');
      setBusyProvider('');
      return;
    }

    const timer = setInterval(async () => {
      if (popup.closed) {
        clearInterval(timer);
        setBusyProvider('');
        return;
      }
      try {
        if (popup.location.origin === window.location.origin && popup.location.hash) {
          const hash = new URLSearchParams(popup.location.hash.slice(1));
          const accessToken = hash.get('access_token');
          const oauthErr = hash.get('error_description') || hash.get('error');
          popup.close();
          clearInterval(timer);
          if (oauthErr) {
            setErr(oauthErr);
            setBusyProvider('');
            return;
          }
          if (accessToken) {
            try {
              const data = await oauthLogin({
                provider: 'microsoft',
                accessToken,
                entityId,
                role,
              });
              onSuccess?.(data);
            } catch (ex) {
              setErr(errMsg(ex));
            } finally {
              setBusyProvider('');
            }
          }
        }
      } catch {
        // Cross-origin while user signs in at microsoftonline.com — ignore until redirect back
      }
    }, 400);
  };

  const handlePhone = () => {
    setErr('');
    setNotice(
      'Phone OTP Sign-In will be activated once SMS Gateway (MSG91 / Twilio / Firebase Phone Auth) is enabled. Please continue with Email, Google, or Microsoft for now.'
    );
  };

  return (
    <div className="space-y-3">
      <div className="space-y-2.5">
        <button
          type="button"
          onClick={handleGoogle}
          disabled={!!busyProvider}
          className="w-full py-3 px-4 rounded-full bg-[var(--text-primary)] text-[var(--background)] font-bold text-[13.5px] flex items-center justify-center gap-2.5 hover:opacity-90 disabled:opacity-60 transition cursor-pointer shadow-sm"
        >
          {busyProvider === 'google' ? <Loader2 className="w-4 h-4 animate-spin" /> : <GoogleIcon />}
          <span>Continue with Google</span>
        </button>

        <button
          type="button"
          onClick={handleMicrosoft}
          disabled={!!busyProvider}
          className="w-full py-3 px-4 rounded-full bg-[var(--card)] border border-[var(--border)] text-[var(--text-primary)] font-semibold text-[13.5px] flex items-center justify-center gap-2.5 hover:bg-[var(--surface)] disabled:opacity-60 transition cursor-pointer"
        >
          {busyProvider === 'microsoft' ? <Loader2 className="w-4 h-4 animate-spin" /> : <MicrosoftIcon />}
          <span>Continue with Microsoft</span>
        </button>

        <button
          type="button"
          onClick={handlePhone}
          disabled={!!busyProvider}
          className="w-full py-3 px-4 rounded-full bg-[var(--card)] border border-[var(--border)] text-[var(--text-primary)] font-semibold text-[13.5px] flex items-center justify-center gap-2.5 hover:bg-[var(--surface)] disabled:opacity-60 transition cursor-pointer"
        >
          <Smartphone className="w-4 h-4 text-[#6C63FF]" />
          <span>Continue with Phone Number</span>
          <span className="ml-1 text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/25">
            Coming Soon
          </span>
        </button>
      </div>

      {notice && (
        <div className="p-3 rounded-xl bg-[#6C63FF]/8 border border-[#6C63FF]/25 text-[11.5px] text-[var(--text-primary)] flex items-start gap-2">
          <ShieldCheck className="w-4 h-4 text-[#6C63FF] shrink-0 mt-0.5" />
          <span>{notice}</span>
        </div>
      )}

      {err && (
        <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/20 text-[12px] text-red-600">
          {err}
        </div>
      )}

      <div className="flex items-center gap-3 pt-1">
        <div className="h-px flex-1 bg-[var(--border)]" />
        <span className="text-[11.5px] text-[var(--text-secondary)] font-medium">{dividerLabel}</span>
        <div className="h-px flex-1 bg-[var(--border)]" />
      </div>
    </div>
  );
}
