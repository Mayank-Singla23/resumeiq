import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  Bar, BarChart, CartesianGrid, Cell, LabelList, Pie, PieChart, PolarAngleAxis, PolarGrid, PolarRadiusAxis,
  Radar, RadarChart, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from 'recharts';
import {
  ArrowLeft, BarChart3, CircleCheck, CircleX, FilePenLine, FileText, Info, LayoutDashboard, PenLine, PlusCircle,
  Radar as RadarIcon, ScanLine, SearchX, Sparkles, Target, ThumbsDown, ThumbsUp, Trash2,
} from 'lucide-react';
import { analysisApi, getErrorMessage } from '../api/client';
import AiFeedback from '../components/AiFeedback';
import AtsAudit from '../components/AtsAudit';
import PlacementGuide from '../components/PlacementGuide';
import ResumeEditor from '../components/ResumeEditor';
import ScoreRing from '../components/ScoreRing';
import SkillEvidence from '../components/SkillEvidence';
import Spinner from '../components/Spinner';
import WhatIfSimulator from '../components/WhatIfSimulator';
import { Alert, Button, Card, CardTitle, Chip, PageHeader } from '../components/ui';
import { useConfirm, useToast } from '../context/FeedbackContext';
import { formatDate, scoreColor, scoreLabel } from '../utils/format';

const TABS = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'ats', label: 'ATS check', icon: ScanLine },
  { id: 'skills', label: 'Skills', icon: Target },
  { id: 'ai', label: 'AI feedback', icon: Sparkles },
  { id: 'edit', label: 'Update resume', icon: FilePenLine },
];

const tooltipStyle = {
  borderRadius: 12,
  border: '1px solid var(--chart-grid)',
  background: 'var(--color-surface)',
  color: 'var(--chart-strong)',
  fontSize: 12,
};
const percent = (weight) => `${Math.round((weight || 0) * 100)}%`;

function ChipGroup({ items, tone, empty }) {
  if (!items?.length) return <p className="text-sm text-slate-500">{empty}</p>;
  return (
    <div className="flex flex-wrap gap-2">
      {items.map((item) => <Chip key={item} tone={tone}>{item}</Chip>)}
    </div>
  );
}

// One block of the "at a glance" summary: a titled list in plain words.
function GlanceBlock({ icon: Icon, title, tone, items, empty, children }) {
  const tones = {
    good: 'border-emerald-200 bg-emerald-50 text-emerald-700',
    bad: 'border-rose-200 bg-rose-50 text-rose-700',
    warn: 'border-amber-200 bg-amber-50 text-amber-700',
    accent: 'border-brand-200 bg-brand-50 text-brand-700',
  };
  return (
    <section className="card-hover flex flex-col rounded-2xl border border-slate-200 bg-surface p-5 shadow-sm">
      <h3 className="flex items-center gap-2.5 text-sm font-bold text-slate-900">
        <span className={`flex h-8 w-8 items-center justify-center rounded-lg border ${tones[tone]}`}>
          <Icon size={16} />
        </span>
        {title}
        {items?.length > 0 && <span className="ml-auto text-xs font-semibold text-slate-400">{items.length}</span>}
      </h3>
      <div className="mt-3 flex-1">
        {children}
        {items?.length ? (
          <ul className="space-y-2.5">
            {items.map((item) => (
              <li key={item} className="flex gap-2.5 text-sm leading-relaxed text-slate-700">
                <span className={`mt-2 h-1.5 w-1.5 shrink-0 rounded-full ${tone === 'good' ? 'bg-emerald-500' : tone === 'bad' ? 'bg-rose-500' : tone === 'warn' ? 'bg-amber-500' : 'bg-brand-500'}`} />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        ) : !children && <p className="text-sm text-slate-500">{empty}</p>}
      </div>
    </section>
  );
}

export default function Results() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [analysis, setAnalysis] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [deleting, setDeleting] = useState(false);
  const [tab, setTab] = useState('overview');
  const [showJob, setShowJob] = useState(false);
  const confirm = useConfirm();
  const toast = useToast();

  useEffect(() => {
    setLoading(true);
    setError('');
    setTab('overview');
    analysisApi.get(id)
      .then(setAnalysis)
      .catch((requestError) => setError(getErrorMessage(requestError, 'Could not load this analysis.')))
      .finally(() => setLoading(false));
  }, [id]);

  // Plain-language lists for the "at a glance" summary, built from the ATS
  // rule audit (always available) plus the AI suggestions (when available).
  const glance = useMemo(() => {
    if (!analysis) return null;
    const rules = (analysis.atsAudit?.categories || []).flatMap((category) => category.rules);
    const open = rules.filter((item) => item.status !== 'pass' && item.fix);
    const skillsRule = open.find((item) => item.id === 'skills');
    const ai = analysis.aiAvailable ? analysis.recommendations || {} : {};

    return {
      missingNotes: open
        .filter((item) => item.kind === 'add' && item.id !== 'skills' && /^No |not detected|not found/i.test(item.detail))
        .map((item) => item.detail),
      add: [
        ...(skillsRule ? ['Learn and then add the missing skills that matter most for this job. Add a skill only once you can back it up.'] : []),
        ...open.filter((item) => item.kind === 'add' && item.id !== 'skills').map((item) => item.fix),
      ].slice(0, 6),
      improve: [
        ...open.filter((item) => item.kind === 'improve').map((item) => item.fix),
        ...(ai.contentSuggestions || []).slice(0, 2),
      ].slice(0, 7),
    };
  }, [analysis]);

  async function handleDelete() {
    const agreed = await confirm({
      title: 'Delete this analysis?',
      message: 'The report, its scores and the saved resume text will be removed permanently. This cannot be undone.',
      confirmLabel: 'Delete',
      danger: true,
    });
    if (!agreed) return;
    setDeleting(true);
    try {
      await analysisApi.remove(id);
      toast.success('Analysis deleted.');
      navigate('/history', { replace: true });
    } catch (requestError) {
      setError(getErrorMessage(requestError, 'Could not delete this analysis.'));
      setDeleting(false);
    }
  }

  if (loading) {
    return <div className="flex justify-center py-24"><Spinner label="Loading your report" /></div>;
  }

  if (!analysis) {
    return (
      <div className="space-y-4">
        <Alert>{error || 'This analysis could not be found.'}</Alert>
        <Link to="/history" className="inline-flex items-center gap-2 text-sm font-semibold text-brand-700 hover:underline">
          <ArrowLeft size={16} /> Back to history
        </Link>
      </div>
    );
  }

  const {
    scoreBreakdown = {}, weightsUsed = {}, evidence = {}, recommendations = {},
    matchedSkills = [], missingSkills = [], skillEvidence = [], atsAudit,
  } = analysis;
  const compatibilityWeights = weightsUsed.compatibility || {};
  const totalSkills = matchedSkills.length + missingSkills.length;
  const categoryScore = (categoryId) => atsAudit?.categories?.find((category) => category.id === categoryId)?.score;

  const breakdown = [
    { name: 'Skill match', value: scoreBreakdown.skillMatch ?? 0 },
    { name: 'Keywords', value: scoreBreakdown.keywordRelevance ?? 0 },
    { name: 'Experience', value: scoreBreakdown.experienceRelevance ?? 0 },
    { name: 'Structure', value: scoreBreakdown.structure ?? 0 },
  ];

  // Six sides of the resume on one chart.
  const radar = [
    { axis: 'Skills', value: scoreBreakdown.skillMatch ?? 0 },
    { axis: 'Keywords', value: scoreBreakdown.keywordRelevance ?? 0 },
    { axis: 'Experience', value: scoreBreakdown.experienceRelevance ?? 0 },
    { axis: 'Structure', value: categoryScore('structure') ?? scoreBreakdown.structure ?? 0 },
    { axis: 'Readability', value: categoryScore('parsing') ?? 0 },
    { axis: 'Writing', value: categoryScore('content') ?? 0 },
  ];

  const demonstrated = skillEvidence.filter((item) => item.status === 'demonstrated').length;
  const listedOnly = skillEvidence.length ? matchedSkills.length - demonstrated : 0;
  const skillPie = [
    { name: 'Shown in use', value: skillEvidence.length ? demonstrated : matchedSkills.length, color: '#10b981' },
    { name: 'Only listed', value: listedOnly, color: '#f59e0b' },
    { name: 'Missing', value: missingSkills.length, color: '#f43f5e' },
  ].filter((entry) => entry.value > 0);

  const issueCount = atsAudit ? atsAudit.counts.warn + atsAudit.counts.fail : 0;

  return (
    <>
      <Link to="/history" className="mb-4 inline-flex items-center gap-2 text-sm font-medium text-slate-600 transition hover:text-slate-900">
        <ArrowLeft size={16} /> All analyses
      </Link>

      <PageHeader
        title={analysis.jobTitle}
        subtitle={`${analysis.resumeFileName} · analyzed ${formatDate(analysis.createdAt)}`}
        action={(
          <div className="flex gap-2">
            <Link to="/analyze" className="btn-glow inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold shadow-sm">
              <Sparkles size={16} /> New analysis
            </Link>
            <Button variant="danger" onClick={handleDelete} disabled={deleting} aria-label="Delete this analysis">
              <Trash2 size={16} /> {deleting ? 'Deleting...' : 'Delete'}
            </Button>
          </div>
        )}
      />

      {error && <div className="mb-6"><Alert>{error}</Alert></div>}

      {/* Scores: always visible, above the tabs */}
      <div className="grid gap-4 md:grid-cols-3">
        <Card><ScoreRing score={analysis.compatibilityScore} label="Job compatibility" caption={`${scoreLabel(analysis.compatibilityScore)} match`} /></Card>
        <Card><ScoreRing score={analysis.atsScore} label="Estimated ATS score" caption={atsAudit ? `${atsAudit.counts.pass} of ${atsAudit.counts.total} rules passed` : `${scoreLabel(analysis.atsScore)} estimate`} /></Card>
        <Card>
          <ScoreRing
            score={analysis.skillMatchPercentage}
            suffix="%"
            label="Skill match"
            caption={totalSkills ? `${matchedSkills.length} of ${totalSkills} skills` : 'No listed skills found'}
          />
        </Card>
      </div>

      {/* Tabs */}
      <div role="tablist" aria-label="Report sections" className="no-scrollbar sticky top-16 z-20 -mx-4 my-6 flex gap-1 overflow-x-auto border-y border-slate-200 bg-canvas/90 px-4 py-2 backdrop-blur sm:mx-0 sm:rounded-2xl sm:border sm:bg-surface/90 sm:px-2">
        {TABS.map(({ id: tabId, label, icon: Icon }) => {
          const active = tab === tabId;
          return (
            <button
              key={tabId}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setTab(tabId)}
              className={`inline-flex shrink-0 items-center gap-2 whitespace-nowrap rounded-xl px-3.5 py-2.5 text-sm font-semibold transition duration-200 lg:flex-1 lg:justify-center ${
                active ? 'bg-brand-gradient text-white shadow-sm' : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
              }`}
            >
              <Icon size={16} />
              {label}
              {tabId === 'ats' && issueCount > 0 && (
                <span className={`rounded-full px-1.5 text-xs font-bold ${active ? 'bg-white/25' : 'bg-amber-100 text-amber-800'}`}>{issueCount}</span>
              )}
              {tabId === 'skills' && missingSkills.length > 0 && (
                <span className={`rounded-full px-1.5 text-xs font-bold ${active ? 'bg-white/25' : 'bg-rose-100 text-rose-800'}`}>{missingSkills.length}</span>
              )}
            </button>
          );
        })}
      </div>

      <div key={tab} className="animate-fade-up space-y-6">
        {/* ---------------- Overview ---------------- */}
        {tab === 'overview' && (
          <>
            {analysis.aiAvailable && recommendations.overallFeedback && (
              <Card className="border-brand-200 bg-brand-50">
                <CardTitle icon={Sparkles}>In short</CardTitle>
                <p className="text-sm leading-relaxed text-slate-800">{recommendations.overallFeedback}</p>
              </Card>
            )}

            <div>
              <h2 className="mb-3 text-lg font-extrabold tracking-tight text-slate-900">Your resume at a glance</h2>
              <div className="grid gap-4 lg:grid-cols-2">
                <GlanceBlock icon={ThumbsUp} title="Pros: what works" tone="good" items={analysis.strengths} empty="No specific strengths were detected for this job." />
                <GlanceBlock icon={ThumbsDown} title="Cons: what holds you back" tone="bad" items={analysis.weaknesses} empty="No specific weaknesses were detected." />
              </div>
              <div className="mt-4 grid gap-4 lg:grid-cols-3">
                <GlanceBlock icon={SearchX} title="What is missing" tone="warn" items={glance.missingNotes} empty="">
                  {missingSkills.length > 0 ? (
                    <div className="mb-3">
                      <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">Skills the job asks for</p>
                      <ChipGroup items={missingSkills} tone="bad" />
                    </div>
                  ) : glance.missingNotes.length === 0 && <p className="text-sm text-slate-500">Nothing important is missing.</p>}
                </GlanceBlock>
                <GlanceBlock icon={PlusCircle} title="What to add" tone="accent" items={glance.add} empty="Nothing needs to be added." />
                <GlanceBlock icon={PenLine} title="What to improve" tone="accent" items={glance.improve} empty="Nothing stands out to improve." />
              </div>
            </div>

            <PlacementGuide analysis={analysis} />

            <div className="grid gap-6 lg:grid-cols-2">
              <Card>
                <CardTitle icon={RadarIcon} hint="Six sides of your resume, each scored from 0 to 100. A fuller shape is better.">Resume profile</CardTitle>
                <div className="h-72">
                  <ResponsiveContainer width="100%" height="100%">
                    <RadarChart data={radar} outerRadius="58%" margin={{ top: 8, right: 48, bottom: 8, left: 48 }}>
                      <PolarGrid stroke="var(--chart-grid)" />
                      <PolarAngleAxis dataKey="axis" tick={{ fontSize: 12, fill: 'var(--chart-text)' }} />
                      <PolarRadiusAxis domain={[0, 100]} tick={false} axisLine={false} />
                      <Radar dataKey="value" name="Score" stroke="#2563eb" strokeWidth={2} fill="#3b82f6" fillOpacity={0.22} />
                      <Tooltip contentStyle={tooltipStyle} />
                    </RadarChart>
                  </ResponsiveContainer>
                </div>
              </Card>

              <Card>
                <CardTitle icon={BarChart3} hint="The four parts that make up job compatibility.">Job compatibility breakdown</CardTitle>
                <div className="h-52">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={breakdown} layout="vertical" margin={{ top: 0, right: 36, left: 8, bottom: 0 }}>
                      <CartesianGrid stroke="var(--chart-grid)" strokeDasharray="4 4" horizontal={false} />
                      <XAxis type="number" domain={[0, 100]} tick={{ fontSize: 12, fill: 'var(--chart-text)' }} tickLine={false} axisLine={false} />
                      <YAxis type="category" dataKey="name" width={86} tick={{ fontSize: 12, fill: 'var(--chart-text)' }} tickLine={false} axisLine={false} />
                      <Tooltip cursor={{ fill: 'var(--color-slate-100)' }} contentStyle={tooltipStyle} />
                      <Bar dataKey="value" name="Score" radius={[0, 8, 8, 0]} barSize={20}>
                        {breakdown.map((entry) => <Cell key={entry.name} fill={scoreColor(entry.value)} />)}
                        <LabelList dataKey="value" position="right" style={{ fontSize: 12, fontWeight: 700, fill: 'var(--chart-strong)' }} />
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
                <p className="mt-3 rounded-xl bg-slate-50 p-3 text-xs leading-relaxed text-slate-600">
                  <span className="font-semibold text-slate-900">Job compatibility</span> = skill match × {percent(compatibilityWeights.skill)}
                  {' '}+ keywords × {percent(compatibilityWeights.keyword)} + experience × {percent(compatibilityWeights.experience)}
                  {' '}+ structure × {percent(compatibilityWeights.structure)}
                </p>
              </Card>
            </div>

            <div className="flex gap-3 rounded-2xl border border-slate-200 bg-surface p-4 text-sm text-slate-600">
              <Info size={18} className="mt-0.5 shrink-0 text-brand-500" />
              <p>{analysis.disclaimer}</p>
            </div>
          </>
        )}

        {/* ---------------- ATS check ---------------- */}
        {tab === 'ats' && <AtsAudit audit={atsAudit} score={analysis.atsScore} />}

        {/* ---------------- Skills ---------------- */}
        {tab === 'skills' && (
          <>
            <div className="grid gap-6 lg:grid-cols-5">
              <Card className="lg:col-span-2">
                <CardTitle icon={Target} hint="Every skill the job description asks for.">Skill coverage</CardTitle>
                {skillPie.length ? (
                  <>
                    <div className="relative h-48">
                      <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                          <Pie data={skillPie} dataKey="value" nameKey="name" innerRadius={58} outerRadius={82} paddingAngle={3} stroke="none">
                            {skillPie.map((entry) => <Cell key={entry.name} fill={entry.color} />)}
                          </Pie>
                          <Tooltip contentStyle={tooltipStyle} />
                        </PieChart>
                      </ResponsiveContainer>
                      <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                        <p className="text-3xl font-extrabold tabular-nums text-slate-900">{matchedSkills.length}/{totalSkills}</p>
                        <p className="text-[11px] text-slate-500">skills matched</p>
                      </div>
                    </div>
                    <ul className="mt-3 space-y-1.5 text-sm">
                      {skillPie.map((entry) => (
                        <li key={entry.name} className="flex items-center gap-2 text-slate-600">
                          <span className="h-2.5 w-2.5 rounded-full" style={{ background: entry.color }} />
                          {entry.name}
                          <span className="ml-auto font-bold tabular-nums text-slate-900">{entry.value}</span>
                        </li>
                      ))}
                    </ul>
                  </>
                ) : <p className="text-sm text-slate-500">No known skills were found in the job description.</p>}
              </Card>

              <div className="space-y-6 lg:col-span-3">
                <Card>
                  <CardTitle icon={CircleCheck} hint="Required by the job and found in your resume.">Matched skills ({matchedSkills.length})</CardTitle>
                  <ChipGroup items={matchedSkills} tone="good" empty="None of the skills we recognise in this job were found in your resume." />
                </Card>
                <Card>
                  <CardTitle icon={CircleX} hint="Mentioned in the job but not found in your resume.">Missing skills ({missingSkills.length})</CardTitle>
                  <ChipGroup items={missingSkills} tone="bad" empty="No missing skills. Your resume covers every skill we recognised in this job." />
                </Card>
              </div>
            </div>

            <SkillEvidence items={skillEvidence} />
            <WhatIfSimulator analysis={analysis} />

            <Card>
              <CardTitle icon={FileText} hint={`The ${evidence.keywordsConsidered ?? 0} most frequent terms in the job description, apart from the skills above.`}>Job keywords</CardTitle>
              <div className="grid gap-5 md:grid-cols-2">
                <div>
                  <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">In your resume ({analysis.matchedKeywords?.length ?? 0})</p>
                  <ChipGroup items={analysis.matchedKeywords} tone="accent" empty="None found." />
                </div>
                <div>
                  <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">Not in your resume ({analysis.missingKeywords?.length ?? 0})</p>
                  <ChipGroup items={analysis.missingKeywords} tone="neutral" empty="None missing." />
                </div>
              </div>
            </Card>
          </>
        )}

        {/* ---------------- AI feedback ---------------- */}
        {tab === 'ai' && <AiFeedback analysis={analysis} onUpdate={setAnalysis} />}

        {/* ---------------- Update resume ---------------- */}
        {tab === 'edit' && (
          <>
            <ResumeEditor analysisId={id} />
            <Card>
              <button
                type="button"
                onClick={() => setShowJob((value) => !value)}
                aria-expanded={showJob}
                className="flex w-full items-center justify-between text-left text-sm font-bold text-slate-900"
              >
                Job description used for this analysis
                <span className="text-sm font-semibold text-brand-700">{showJob ? 'Hide' : 'Show'}</span>
              </button>
              {showJob && (
                <p className="mt-4 max-h-96 overflow-y-auto whitespace-pre-wrap rounded-xl bg-slate-50 p-4 text-sm leading-relaxed text-slate-700">
                  {analysis.jobDescription}
                </p>
              )}
            </Card>
          </>
        )}
      </div>
    </>
  );
}
