import { BadgeCheck, CircleDashed, ShieldCheck } from 'lucide-react';
import { Card, CardTitle } from './ui';

/**
 * Skill Evidence Check: for each matched skill, shows whether the resume only
 * lists it, or has a project or experience line that proves it.
 */
export default function SkillEvidence({ items }) {
  if (!items?.length) return null;

  const demonstrated = items.filter((item) => item.status === 'demonstrated');
  const listed = items.filter((item) => item.status !== 'demonstrated');
  const share = Math.round((demonstrated.length / items.length) * 100);

  return (
    <Card>
      <CardTitle
        icon={ShieldCheck}
        hint="A keyword scanner counts a skill the moment it appears. A recruiter looks for where you used it."
      >
        Skill evidence check
      </CardTitle>

      <div className="mb-5">
        <div className="flex items-baseline justify-between text-sm">
          <p className="font-semibold text-slate-900">
            {demonstrated.length} of {items.length} matched skills are backed by a project or experience line
          </p>
          <p className="font-bold tabular-nums text-slate-900">{share}%</p>
        </div>
        <div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-100">
          <div className="bar-grow h-full rounded-full bg-emerald-500" style={{ width: `${share}%` }} />
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <div>
          <p className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-emerald-700">
            <BadgeCheck size={15} /> Demonstrated ({demonstrated.length})
          </p>
          {demonstrated.length ? (
            <ul className="space-y-3">
              {demonstrated.map((item) => (
                <li key={item.skill} className="text-sm">
                  <span className="font-semibold text-slate-900">{item.skill}</span>
                  <span className="mt-0.5 block border-l-2 border-emerald-200 pl-3 text-xs leading-relaxed text-slate-600">
                    "{item.snippet}"
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-slate-500">None of your matched skills appear in a project or experience line yet.</p>
          )}
        </div>

        <div>
          <p className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-amber-700">
            <CircleDashed size={15} /> Only listed ({listed.length})
          </p>
          {listed.length ? (
            <>
              <ul className="space-y-2">
                {listed.map((item) => (
                  <li key={item.skill} className="rounded-lg bg-amber-50 px-3 py-2 text-sm font-semibold text-amber-900">
                    {item.skill}
                  </li>
                ))}
              </ul>
              <p className="mt-3 text-xs leading-relaxed text-slate-600">
                These appear only in your skills list or summary. If you have really used them, name them in the
                project or job line where you used them. If you have not, consider building something small with them first.
              </p>
            </>
          ) : (
            <p className="text-sm text-slate-500">Every matched skill is shown in use. Nothing to fix here.</p>
          )}
        </div>
      </div>
    </Card>
  );
}
