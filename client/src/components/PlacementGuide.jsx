import { ArrowUpDown, MapPin, PenLine, PlusCircle, Sparkles } from 'lucide-react';
import { Card, CardTitle } from './ui';

const ACTIONS = {
  add: { icon: PlusCircle, label: 'Add', style: 'bg-emerald-50 text-emerald-800 ring-emerald-200' },
  move: { icon: ArrowUpDown, label: 'Move', style: 'bg-amber-50 text-amber-800 ring-amber-200' },
  rewrite: { icon: PenLine, label: 'Rewrite', style: 'bg-brand-50 text-brand-800 ring-brand-200' },
};

function Item({ action, title, where, why, fromAi }) {
  const config = ACTIONS[action] || ACTIONS.rewrite;
  const Icon = config.icon;
  return (
    <li className="py-4 first:pt-0 last:pb-0">
      <div className="flex flex-wrap items-center gap-2">
        <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-bold ring-1 ring-inset ${config.style}`}>
          <Icon size={12} /> {config.label}
        </span>
        <p className="text-sm font-bold text-slate-900">{title}</p>
        {fromAi && (
          <span className="inline-flex items-center gap-1 text-xs font-semibold text-brand-500"><Sparkles size={12} /> AI</span>
        )}
      </div>
      <p className="mt-2 flex gap-2 text-sm leading-relaxed text-slate-700">
        <MapPin size={15} className="mt-0.5 shrink-0 text-brand-500" />
        <span><span className="font-semibold text-slate-900">Where: </span>{where}</span>
      </p>
      {why && <p className="mt-1 pl-[23px] text-sm leading-relaxed text-slate-500">{why}</p>}
    </li>
  );
}

/**
 * Placement guide: says exactly WHERE on the resume each change goes.
 * The first list is rule-based and always present. AI adds line-level edits
 * when Gemini feedback is available.
 */
export default function PlacementGuide({ analysis }) {
  const rules = analysis.placementSuggestions || [];
  const ai = analysis.aiAvailable ? analysis.recommendations?.placementSuggestions || [] : [];
  if (!rules.length && !ai.length) return null;

  return (
    <Card>
      <CardTitle icon={MapPin} hint="Not just what to change, but the exact place on your resume to change it.">
        Where to make each change
      </CardTitle>
      <ul className="divide-y divide-slate-100">
        {rules.map((item) => <Item key={item.title} {...item} />)}
        {ai.map((item) => (
          <Item key={item.change} action="rewrite" title={item.change} where={item.where} why={item.reason} fromAi />
        ))}
      </ul>
    </Card>
  );
}
