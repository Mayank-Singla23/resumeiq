import { useState } from 'react';
import { Check, Circle, Eye, EyeOff } from 'lucide-react';
import { PASSWORD_RULES } from '../utils/password';

// A password input with a show/hide button.
export function PasswordField({ label, hint, ...props }) {
  const [visible, setVisible] = useState(false);

  return (
    <label className="block">
      <span className="mb-1.5 block text-sm font-medium text-slate-700">{label}</span>
      <span className="relative block">
        <input
          type={visible ? 'text' : 'password'}
          className="w-full rounded-xl border border-slate-200 bg-surface py-2.5 pl-3.5 pr-11 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-brand-500 focus:ring-4 focus:ring-brand-100"
          {...props}
        />
        <button
          type="button"
          onClick={() => setVisible((value) => !value)}
          aria-label={visible ? 'Hide password' : 'Show password'}
          aria-pressed={visible}
          className="absolute inset-y-0 right-0 flex w-11 items-center justify-center rounded-r-xl text-slate-500 transition hover:text-slate-900"
        >
          {visible ? <EyeOff size={18} /> : <Eye size={18} />}
        </button>
      </span>
      {hint && <span className="mt-1.5 block text-xs text-slate-500">{hint}</span>}
    </label>
  );
}

// Live checklist: each rule turns green as soon as the password meets it.
export function PasswordChecklist({ password }) {
  return (
    <div className="rounded-xl border border-slate-200 bg-surface p-3.5">
      <p className="mb-2 text-xs font-semibold text-slate-700">Your password must have:</p>
      <ul className="space-y-1.5">
        {PASSWORD_RULES.map((rule) => {
          const met = rule.test(password);
          return (
            <li key={rule.id} className={`flex items-center gap-2 text-xs ${met ? 'font-medium text-emerald-700' : 'text-slate-500'}`}>
              {met ? <Check size={14} className="shrink-0" /> : <Circle size={14} className="shrink-0 text-slate-300" />}
              <span>{rule.label}</span>
              <span className="sr-only">{met ? '(met)' : '(not met yet)'}</span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
