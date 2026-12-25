import { useId } from 'react';

export default function BrandLogo({ size = 'md', showWordmark = true, wordmarkClassName = '', badge = '' }) {
  const gradId = useId().replace(/:/g, '');
  const sizes = {
    sm: 'w-8 h-8 rounded-lg',
    md: 'w-9 h-9 rounded-xl',
    lg: 'w-11 h-11 rounded-2xl',
  };

  return (
    <span className="inline-flex items-center gap-2.5 shrink-0">
      <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 64 64"
        fill="none"
        className={`${sizes[size] || sizes.md} shrink-0 shadow-sm`}
        aria-hidden="true"
      >
        <defs>
          <linearGradient id={gradId} x1="6" y1="6" x2="58" y2="58" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#6C63FF" />
            <stop offset="55%" stopColor="#4F46E5" />
            <stop offset="100%" stopColor="#2563EB" />
          </linearGradient>
        </defs>
        <rect width="64" height="64" rx="16" fill={`url(#${gradId})`} />
        <circle cx="22" cy="24" r="6" fill="#FFFFFF" />
        <circle cx="42" cy="24" r="6" fill="#FFFFFF" fillOpacity="0.92" />
        <circle cx="32" cy="41" r="6.5" fill="#38BDF8" stroke="#FFFFFF" strokeWidth="2.2" />
        <path
          d="M26.5 27.5L29.5 35M37.5 27.5L34.5 35M28 24H36"
          stroke="#FFFFFF"
          strokeWidth="2.6"
          strokeLinecap="round"
        />
        <path d="M47 12L48.5 15.2L51.8 16.7L48.5 18.2L47 21.4L45.5 18.2L42.2 16.7L45.5 15.2L47 12Z" fill="#A5F3FC" />
      </svg>
      {showWordmark && (
        <span className={`font-extrabold tracking-tight ${wordmarkClassName || 'text-[17px]'}`}>
          TeamMatch
        </span>
      )}
      {badge && (
        <span className="text-[9.5px] font-bold tracking-widest uppercase px-2 py-0.5 rounded-md bg-[var(--text-primary)] text-[var(--background)]">
          {badge}
        </span>
      )}
    </span>
  );
}
