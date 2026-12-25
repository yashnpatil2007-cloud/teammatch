export const Card = ({ className = '', children, hover = false, ...props }) => (
  <div
    className={`bg-[var(--card)] text-[var(--text-primary)] border border-[var(--border)] rounded-[20px] shadow-[0_1px_2px_rgba(15,23,42,0.04),0_8px_24px_rgba(15,23,42,0.03)] ${
      hover
        ? 'hover:shadow-[0_12px_32px_rgba(15,23,42,0.08)] hover:border-[#6C63FF]/35 hover:-translate-y-0.5 transition-all duration-200'
        : ''
    } ${className}`}
    {...props}
  >
    {children}
  </div>
);
