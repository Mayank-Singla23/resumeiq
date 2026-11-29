import { scoreTone } from '../utils/format';

export function Button({ children, variant = 'primary', className = '', ...props }) {
  const variants = {
    primary: 'bg-brand-600 text-white shadow-sm hover:-translate-y-0.5 hover:bg-brand-500 hover:shadow-md',
    glow: 'btn-glow shadow-sm',
    secondary: 'border border-slate-200 bg-surface text-slate-700 hover:-translate-y-0.5 hover:border-brand-300 hover:bg-slate-50',
    dark: 'bg-slate-900 text-white hover:bg-slate-800',
    danger: 'border border-rose-200 bg-surface text-rose-700 hover:bg-rose-50',
  };

  return (
    <button
      className={`inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition duration-200 active:scale-[0.98] disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-60 ${variants[variant]} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}

export function TextField({ label, hint, ...props }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-sm font-medium text-slate-700">{label}</span>
      <input
        className="w-full rounded-xl border border-slate-200 bg-surface px-3.5 py-2.5 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-brand-500 focus:ring-4 focus:ring-brand-100"
        {...props}
      />
      {hint && <span className="mt-1.5 block text-xs text-slate-500">{hint}</span>}
    </label>
  );
}

export function Alert({ children, tone = 'error' }) {
  const tones = {
    error: 'border-rose-200 bg-rose-50 text-rose-700',
    info: 'border-brand-200 bg-brand-50 text-brand-800',
    warning: 'border-amber-200 bg-amber-50 text-amber-800',
  };
  return <div role={tone === 'error' ? 'alert' : 'status'} className={`rounded-xl border px-4 py-3 text-sm ${tones[tone]}`}>{children}</div>;
}

export function Card({ children, className = '' }) {
  return (
    <section className={`rounded-2xl border border-slate-200 bg-surface p-6 shadow-sm transition duration-300 hover:shadow-md ${className}`}>
      {children}
    </section>
  );
}

export function CardTitle({ icon: Icon, children, hint }) {
  return (
    <div className="mb-4">
      <h2 className="flex items-center gap-2 text-base font-bold text-slate-900">
        {Icon && <Icon size={18} className="text-brand-500" />}
        {children}
      </h2>
      {hint && <p className="mt-1 text-sm text-slate-500">{hint}</p>}
    </div>
  );
}

export function PageHeader({ title, subtitle, action }) {
  return (
    <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">{title}</h1>
        {subtitle && <p className="mt-1.5 text-sm text-slate-600">{subtitle}</p>}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}

export function ScoreBadge({ score }) {
  return (
    <span className={`inline-flex min-w-11 justify-center rounded-lg px-2 py-1 text-sm font-bold tabular-nums ${scoreTone(score)}`}>
      {score}
    </span>
  );
}

export function Chip({ children, tone = 'neutral' }) {
  const tones = {
    good: 'bg-emerald-50 text-emerald-800 ring-emerald-200',
    bad: 'bg-rose-50 text-rose-800 ring-rose-200',
    neutral: 'bg-slate-50 text-slate-700 ring-slate-200',
    accent: 'bg-brand-50 text-brand-800 ring-brand-200',
  };
  return (
    <span className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold ring-1 ring-inset transition duration-200 hover:-translate-y-0.5 ${tones[tone]}`}>
      {children}
    </span>
  );
}

export function EmptyState({ icon: Icon, title, body, action }) {
  return (
    <div className="rounded-2xl border border-dashed border-slate-300 bg-surface px-6 py-12 text-center">
      {Icon && (
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-50 text-brand-500">
          <Icon size={22} />
        </div>
      )}
      <h3 className="mt-4 text-base font-bold text-slate-900">{title}</h3>
      <p className="mx-auto mt-1.5 max-w-md text-sm text-slate-600">{body}</p>
      {action && <div className="mt-6">{action}</div>}
    </div>
  );
}
