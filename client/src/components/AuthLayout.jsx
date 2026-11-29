import { BarChart3, ShieldCheck, Sparkles } from 'lucide-react';
import Logo from './Logo';
import ThemeToggle from './ThemeToggle';

const points = [
  { icon: BarChart3, text: 'Three scores from a fixed, visible formula' },
  { icon: ShieldCheck, text: 'Checks which skills you prove, not just list' },
  { icon: Sparkles, text: 'AI suggestions built only from your own resume' },
];

export default function AuthLayout({ title, subtitle, children, footer }) {
  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <aside className="bg-brand-gradient relative hidden overflow-hidden p-12 text-white lg:flex lg:flex-col lg:justify-between">
        <span className="glow-blob animate-float -left-16 top-24 h-72 w-72 bg-white/40" />
        <span className="glow-blob animate-float -right-20 bottom-10 h-80 w-80 bg-fuchsia-300" style={{ animationDelay: '-3s' }} />

        <Logo light className="relative" />
        <div className="relative">
          <h2 className="max-w-md text-4xl font-extrabold leading-tight">
            See the gap between your resume and the job, before you apply.
          </h2>
          <ul className="mt-8 space-y-4">
            {points.map(({ icon: Icon, text }, index) => (
              <li
                key={text}
                className="animate-fade-up flex items-center gap-3 text-sm font-medium text-white/90"
                style={{ animationDelay: `${150 + index * 120}ms` }}
              >
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white/15 backdrop-blur">
                  <Icon size={17} />
                </span>
                {text}
              </li>
            ))}
          </ul>
        </div>
        <p className="relative text-sm text-white/75">
          Scores are estimates. They are not a promise that an employer's system will accept your resume.
        </p>
      </aside>

      <main className="relative flex items-center justify-center bg-canvas px-6 py-16">
        <ThemeToggle className="absolute right-5 top-5" />
        <div className="animate-fade-up w-full max-w-md">
          <Logo className="mb-8 lg:hidden" />
          <h1 className="text-3xl font-extrabold tracking-tight text-slate-900">{title}</h1>
          <p className="mt-2 text-sm text-slate-600">{subtitle}</p>
          <div className="mt-8">{children}</div>
          {footer && <div className="mt-6 text-sm text-slate-600">{footer}</div>}
        </div>
      </main>
    </div>
  );
}
