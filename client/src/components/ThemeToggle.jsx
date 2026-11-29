import { Moon, Sun } from 'lucide-react';
import { useTheme } from '../context/ThemeContext';

export default function ThemeToggle({ className = '' }) {
  const { isDark, toggleTheme } = useTheme();

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
      title={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
      className={`group inline-flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-surface text-slate-600 transition hover:border-brand-300 hover:text-brand-500 active:scale-95 ${className}`}
    >
      {isDark
        ? <Sun size={18} className="transition duration-500 group-hover:rotate-90" />
        : <Moon size={18} className="transition duration-500 group-hover:-rotate-12" />}
    </button>
  );
}
