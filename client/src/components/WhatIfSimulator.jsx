import { useState } from 'react';
import { ArrowRight, FlaskConical } from 'lucide-react';
import { Card, CardTitle } from './ui';

/**
 * What-if simulator.
 *
 * Because the scores come from a fixed formula (not from an AI model), the
 * browser can recompute them exactly. Tick the missing skills you plan to learn
 * and see what your scores would become once they are honestly on your resume.
 */
function project(analysis, extraSkills) {
  const { scoreBreakdown: parts, weightsUsed: weights, matchedSkills, missingSkills } = analysis;
  const total = matchedSkills.length + missingSkills.length;
  const skill = Math.round(((matchedSkills.length + extraSkills) / total) * 100);

  const compatibility = Math.round(
    skill * weights.compatibility.skill
    + parts.keywordRelevance * weights.compatibility.keyword
    + parts.experienceRelevance * weights.compatibility.experience
    + parts.structure * weights.compatibility.structure,
  );
  return { skill, compatibility, ats: projectAts(analysis, (matchedSkills.length + extraSkills) / total) };
}

// Re-runs the ATS formula with one rule changed: "Required skills appear in the
// resume". Every other rule keeps the score it got in the real audit.
function projectAts(analysis, skillShare) {
  const categories = analysis.atsAudit?.categories;
  if (!categories) return analysis.atsScore;

  const total = categories.reduce((sum, category) => {
    const rules = category.rules.map((item) => (item.id === 'skills' ? { ...item, score: skillShare } : item));
    const weight = rules.reduce((acc, item) => acc + item.weight, 0) || 1;
    const earned = rules.reduce((acc, item) => acc + item.weight * item.score, 0);
    return sum + Math.round((earned / weight) * 100) * category.weight;
  }, 0);
  return Math.round(total);
}

function Projection({ label, from, to, suffix = '' }) {
  const gain = to - from;
  return (
    <div className="rounded-xl bg-slate-50 p-4">
      <p className="text-xs font-medium text-slate-500">{label}</p>
      <p className="mt-1 flex items-center gap-2 text-xl font-extrabold tabular-nums text-slate-900">
        <span className="text-slate-400">{from}{suffix}</span>
        <ArrowRight size={16} className="text-slate-400" />
        <span>{to}{suffix}</span>
      </p>
      <p className={`mt-0.5 text-xs font-semibold ${gain > 0 ? 'text-emerald-700' : 'text-slate-400'}`}>
        {gain > 0 ? `+${gain} points` : 'No change yet'}
      </p>
    </div>
  );
}

export default function WhatIfSimulator({ analysis }) {
  const [chosen, setChosen] = useState([]);
  const { missingSkills = [], weightsUsed, scoreBreakdown, evidence } = analysis;

  // Needs the stored formula inputs, and a skill score that came from real skills.
  const usable = missingSkills.length > 0
    && weightsUsed?.compatibility && scoreBreakdown
    && evidence?.skillSource !== 'keyword-fallback';
  if (!usable) return null;

  const projected = project(analysis, chosen.length);

  function toggle(skill) {
    setChosen((current) => (current.includes(skill) ? current.filter((value) => value !== skill) : [...current, skill]));
  }

  return (
    <Card>
      <CardTitle
        icon={FlaskConical}
        hint="Tick the missing skills you plan to learn. The scores are recalculated with the same formula used above."
      >
        What-if simulator
      </CardTitle>

      <div className="flex flex-wrap gap-2">
        {missingSkills.map((skill) => {
          const active = chosen.includes(skill);
          return (
            <button
              key={skill}
              type="button"
              aria-pressed={active}
              onClick={() => toggle(skill)}
              className={`rounded-full px-3.5 py-1.5 text-sm font-semibold ring-1 ring-inset transition ${
                active
                  ? 'bg-brand-600 text-white ring-brand-600'
                  : 'bg-surface text-slate-700 ring-slate-300 hover:bg-slate-50'
              }`}
            >
              {active ? '✓ ' : '+ '}{skill}
            </button>
          );
        })}
      </div>

      <div className="mt-5 grid gap-3 sm:grid-cols-3">
        <Projection label="Job compatibility" from={analysis.compatibilityScore} to={projected.compatibility} />
        <Projection label="Estimated ATS" from={analysis.atsScore} to={projected.ats} />
        <Projection label="Skill match" from={analysis.skillMatchPercentage} to={projected.skill} suffix="%" />
      </div>

      <p className="mt-4 text-xs leading-relaxed text-slate-500">
        This is a projection, not a shortcut. It shows what the scores would be after you have learned a skill and can
        honestly add it. Do not add a skill you cannot back up in an interview.
      </p>
    </Card>
  );
}
