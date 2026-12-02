import { Link } from 'react-router-dom';

// The ResumeIQ mark: a resume page with a green "checked" badge.
// The same drawing is used for the browser tab icon (public/favicon.svg).
export function LogoMark({ size = 36, className = '' }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true" className={className}>
      <defs>
        <linearGradient id="logo-gradient" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#1e3a8a" />
          <stop offset="1" stopColor="#2563eb" />
        </linearGradient>
      </defs>
      <rect width="64" height="64" rx="15" fill="url(#logo-gradient)" />
      <path d="M19 12h19l9 9v27a4 4 0 0 1-4 4H19a4 4 0 0 1-4-4V16a4 4 0 0 1 4-4z" fill="#ffffff" />
      <path d="M38 12v6a3 3 0 0 0 3 3h6z" fill="#bfdbfe" />
      <rect x="21" y="25" width="15" height="3.4" rx="1.7" fill="#93c5fd" />
      <rect x="21" y="32" width="20" height="3.4" rx="1.7" fill="#bfdbfe" />
      <circle cx="44" cy="45" r="11" fill="#10b981" stroke="#ffffff" strokeWidth="3" />
      <path d="M38.8 45.2l3.6 3.6 6.8-7.2" fill="none" stroke="#ffffff" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export default function Logo({ to = '/', light = false, className = '' }) {
  return (
    <Link to={to} className={`group inline-flex items-center gap-2.5 ${className}`}>
      <LogoMark className={`shrink-0 transition duration-300 group-hover:scale-105 ${light ? 'rounded-[9px] ring-1 ring-white/40' : ''}`} />
      <span className={`text-lg font-extrabold tracking-tight ${light ? 'text-white' : 'text-slate-900'}`}>
        Resume<span className={light ? 'text-white/80' : 'text-brand-600'}>IQ</span>
      </span>
    </Link>
  );
}
