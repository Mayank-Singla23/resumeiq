import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useState } from 'react';
import { History, LayoutDashboard, LogOut, Menu, Sparkles, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import Logo from './Logo';
import ThemeToggle from './ThemeToggle';

const links = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/analyze', label: 'New analysis', icon: Sparkles },
  { to: '/history', label: 'History', icon: History },
];

function SideLinks({ onNavigate }) {
  return (
    <nav className="space-y-1">
      {links.map((link) => {
        const Icon = link.icon;
        return (
          <NavLink
            key={link.to}
            to={link.to}
            onClick={onNavigate}
            className={({ isActive }) => `group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition duration-200 ${
              isActive
                ? 'bg-brand-50 text-brand-700 shadow-sm'
                : 'text-slate-600 hover:translate-x-1 hover:bg-slate-50 hover:text-slate-900'
            }`}
          >
            <Icon size={18} className="transition duration-200 group-hover:scale-110" />
            {link.label}
          </NavLink>
        );
      })}
    </nav>
  );
}

function initials(name = '') {
  return name.split(' ').filter(Boolean).slice(0, 2).map((part) => part[0].toUpperCase()).join('') || '?';
}

export default function AppLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [open, setOpen] = useState(false);

  function handleLogout() {
    logout();
    navigate('/');
  }

  return (
    <div className="min-h-screen bg-canvas lg:grid lg:grid-cols-[260px_1fr]">
      <aside className="sticky top-0 hidden h-screen border-r border-slate-200 bg-surface lg:flex lg:flex-col lg:justify-between lg:p-5">
        <div>
          <Logo to="/dashboard" className="px-2" />
          <p className="mt-2 px-2 text-xs text-slate-500">Estimated job fit, explained.</p>
          <div className="mt-8">
            <SideLinks />
          </div>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-slate-50 p-3">
          <div className="flex items-center gap-3">
            <span className="bg-brand-gradient flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-xs font-bold text-white">
              {initials(user?.name)}
            </span>
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-slate-900">{user?.name}</p>
              <p className="truncate text-xs text-slate-500">{user?.email}</p>
            </div>
          </div>
          <div className="mt-3 flex items-center justify-between">
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-2 rounded-lg px-2 py-1.5 text-sm font-medium text-slate-600 transition hover:bg-rose-50 hover:text-rose-700"
            >
              <LogOut size={16} />
              Log out
            </button>
            <ThemeToggle className="h-9 w-9" />
          </div>
        </div>
      </aside>

      <div className="min-w-0">
        <header className="sticky top-0 z-30 flex items-center justify-between border-b border-slate-200 bg-surface/90 px-4 py-3 backdrop-blur lg:hidden">
          <Logo to="/dashboard" />
          <div className="flex items-center gap-2">
            <ThemeToggle />
            <button
              type="button"
              className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 text-slate-700"
              onClick={() => setOpen(true)}
              aria-label="Open menu"
            >
              <Menu size={20} />
            </button>
          </div>
        </header>

        {open && (
          <div className="fixed inset-0 z-40 bg-black/50 backdrop-blur-sm lg:hidden" onClick={() => setOpen(false)}>
            <div className="animate-pop h-full w-72 bg-surface p-5" onClick={(event) => event.stopPropagation()}>
              <div className="mb-6 flex items-center justify-between">
                <Logo to="/dashboard" />
                <button type="button" onClick={() => setOpen(false)} aria-label="Close menu" className="rounded-lg p-2 text-slate-600 hover:bg-slate-50">
                  <X size={18} />
                </button>
              </div>
              <SideLinks onNavigate={() => setOpen(false)} />
              <button type="button" onClick={handleLogout} className="mt-6 inline-flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-slate-600 hover:bg-rose-50 hover:text-rose-700">
                <LogOut size={16} /> Log out
              </button>
            </div>
          </div>
        )}

        {/* The key restarts the fade-in each time the page changes. */}
        <main key={location.pathname} className="animate-fade-up mx-auto max-w-6xl px-4 py-8 sm:px-6">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
