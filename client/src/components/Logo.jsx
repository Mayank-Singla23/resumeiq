import { Link } from 'react-router-dom';
import { ScanSearch } from 'lucide-react';

export default function Logo({ to = '/', light = false, className = '' }) {
  return (
    <Link to={to} className={`group inline-flex items-center gap-2.5 ${className}`}>
      <span className="bg-brand-gradient flex h-9 w-9 items-center justify-center rounded-xl text-white shadow-sm transition duration-300 group-hover:rotate-6 group-hover:scale-105">
        <ScanSearch size={18} />
      </span>
      <span className={`text-lg font-extrabold tracking-tight ${light ? 'text-white' : 'text-slate-900'}`}>
        Resume<span className={light ? 'text-white/80' : 'text-brand-600'}>IQ</span>
      </span>
    </Link>
  );
}
