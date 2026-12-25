export const Button = ({ variant = 'primary', size = 'md', className = '', children, ...props }) => {
  const base =
    'inline-flex items-center justify-center gap-1.5 font-semibold rounded-full transition-all duration-150 active:scale-[0.98] disabled:opacity-50 disabled:pointer-events-none cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--background)]';
  const variants = {
    primary:
      'bg-[var(--text-primary)] text-[var(--background)] hover:opacity-92 shadow-[0_4px_14px_rgba(15,23,42,0.14)] border border-transparent',
    ghost:
      'bg-[var(--card)] text-[var(--text-primary)] border border-[var(--border)] hover:bg-[var(--surface)] hover:border-[var(--text-secondary)]/30',
    gradient:
      'bg-gradient-to-r from-[var(--accent)] to-[var(--accent-strong)] hover:brightness-105 text-white shadow-[0_6px_18px_rgba(99,102,241,0.3)] border border-transparent',
    outline:
      'bg-transparent text-[var(--text-primary)] border border-[var(--border)] hover:bg-[var(--surface)]',
    danger:
      'bg-red-500/10 text-red-600 dark:text-red-400 border border-red-500/25 hover:bg-red-500/15',
  };
  const sizes = {
    sm: 'px-3.5 py-2 text-[12px]',
    md: 'px-5 py-2.5 text-[13px]',
    lg: 'px-7 py-3.5 text-[14px]',
  };
  return (
    <button
      className={`${base} ${variants[variant] || variants.primary} ${sizes[size] || sizes.md} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
};
