import { useState } from 'react';
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts';
import { AlertTriangle, ChevronDown, CircleCheck, CircleX, ListChecks, ScanLine, Wrench } from 'lucide-react';
import { Card, CardTitle } from './ui';
import { scoreColor } from '../utils/format';

const STATUS = {
  pass: { icon: CircleCheck, text: 'text-emerald-600', label: 'Passed', color: '#10b981' },
  warn: { icon: AlertTriangle, text: 'text-amber-500', label: 'Needs attention', color: '#f59e0b' },
  fail: { icon: CircleX, text: 'text-rose-500', label: 'Failed', color: '#f43f5e' },
};

function RuleRow({ item }) {
  const config = STATUS[item.status] || STATUS.warn;
  const Icon = config.icon;
  return (
    <li className="flex gap-3 py-3">
      <Icon size={18} className={`mt-0.5 shrink-0 ${config.text}`} />
      <div className="min-w-0">
        <p className="text-sm font-semibold text-slate-900">{item.label}</p>
        <p className="mt-0.5 text-sm leading-relaxed text-slate-600">{item.detail}</p>
        {item.fix && (
          <p className="mt-1.5 flex gap-2 rounded-lg bg-slate-50 px-3 py-2 text-sm leading-relaxed text-slate-700">
            <Wrench size={14} className="mt-1 shrink-0 text-brand-500" />
            <span><span className="font-semibold">Fix: </span>{item.fix}</span>
          </p>
        )}
      </div>
    </li>
  );
}

function CategoryPanel({ category, defaultOpen }) {
  const [open, setOpen] = useState(defaultOpen);
  const issues = category.rules.filter((item) => item.status !== 'pass').length;

  return (
    <div className="overflow-hidden rounded-2xl border border-slate-200 bg-surface">
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
        className="flex w-full items-center gap-4 px-5 py-4 text-left transition hover:bg-slate-50"
      >
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-baseline justify-between gap-x-4">
            <p className="text-sm font-bold text-slate-900">{category.label}</p>
            <p className="text-xs text-slate-500">
              {Math.round(category.weight * 100)}% of the ATS score · {issues ? `${issues} to fix` : 'all passed'}
            </p>
          </div>
          <p className="mt-0.5 text-xs text-slate-500">{category.description}</p>
          <div className="mt-2.5 flex items-center gap-3">
            <div className="h-2 flex-1 overflow-hidden rounded-full bg-slate-100">
              <div className="bar-grow h-full rounded-full" style={{ width: `${category.score}%`, background: scoreColor(category.score) }} />
            </div>
            <span className="w-9 text-right text-sm font-bold tabular-nums text-slate-900">{category.score}</span>
          </div>
        </div>
        <ChevronDown size={18} className={`shrink-0 text-slate-400 transition duration-200 ${open ? 'rotate-180' : ''}`} />
      </button>
      {open && (
        <ul className="divide-y divide-slate-100 border-t border-slate-100 px-5">
          {/* Problems first, so the things to fix are at the top. */}
          {[...category.rules]
            .sort((a, b) => ['fail', 'warn', 'pass'].indexOf(a.status) - ['fail', 'warn', 'pass'].indexOf(b.status))
            .map((item) => <RuleRow key={item.id} item={item} />)}
        </ul>
      )}
    </div>
  );
}

export default function AtsAudit({ audit, score }) {
  if (!audit?.categories?.length) {
    return (
      <Card>
        <CardTitle icon={ScanLine}>ATS rule check</CardTitle>
        <p className="text-sm text-slate-600">
          This analysis was created before the ATS rule check existed. Run a new analysis to see it.
        </p>
      </Card>
    );
  }

  const { counts } = audit;
  const pieData = ['pass', 'warn', 'fail']
    .map((key) => ({ name: STATUS[key].label, value: counts[key], color: STATUS[key].color }))
    .filter((entry) => entry.value > 0);

  return (
    <div className="space-y-6">
      <Card>
        <CardTitle icon={ScanLine} hint="Your resume is checked against the rules that screening software and recruiters are known to follow.">
          ATS rule check
        </CardTitle>
        <div className="grid items-center gap-6 md:grid-cols-[200px_1fr]">
          <div className="relative h-44">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={pieData} dataKey="value" nameKey="name" innerRadius={56} outerRadius={78} paddingAngle={3} stroke="none">
                  {pieData.map((entry) => <Cell key={entry.name} fill={entry.color} />)}
                </Pie>
                <Tooltip contentStyle={{ borderRadius: 12, border: '1px solid var(--chart-grid)', background: 'var(--color-surface)', color: 'var(--chart-strong)', fontSize: 12 }} />
              </PieChart>
            </ResponsiveContainer>
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
              <p className="text-3xl font-extrabold tabular-nums text-slate-900">{score}</p>
              <p className="text-[11px] text-slate-500">estimated ATS</p>
            </div>
          </div>
          <div>
            <p className="text-sm leading-relaxed text-slate-700">
              Your resume passed <span className="font-bold text-slate-900">{counts.pass} of {counts.total}</span> rules.
              {counts.fail > 0 && <> <span className="font-bold text-rose-600">{counts.fail} failed</span>.</>}
              {counts.warn > 0 && <> <span className="font-bold text-amber-600">{counts.warn} need attention</span>.</>}
            </p>
            <ul className="mt-3 flex flex-wrap gap-x-5 gap-y-1.5 text-xs text-slate-600">
              {['pass', 'warn', 'fail'].map((key) => (
                <li key={key} className="flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-full" style={{ background: STATUS[key].color }} />
                  {STATUS[key].label}: <span className="font-semibold text-slate-900">{counts[key]}</span>
                </li>
              ))}
            </ul>
            <p className="mt-4 flex gap-2 text-xs leading-relaxed text-slate-500">
              <ListChecks size={14} className="mt-0.5 shrink-0" />
              The score is the weighted share of rules satisfied. Each group below shows its weight. Open a group to see every rule, what was found, and how to fix it.
            </p>
          </div>
        </div>
      </Card>

      <div className="space-y-3">
        {audit.categories.map((category) => (
          <CategoryPanel
            key={category.id}
            category={category}
            defaultOpen={category.rules.some((item) => item.status !== 'pass')}
          />
        ))}
      </div>
    </div>
  );
}
