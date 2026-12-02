import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, GitCompareArrows, History as HistoryIcon, Search, Sparkles, Trash2, X } from 'lucide-react';
import { analysisApi, getErrorMessage } from '../api/client';
import Spinner from '../components/Spinner';
import { Alert, Card, CardTitle, Chip, EmptyState, PageHeader, ScoreBadge } from '../components/ui';
import { formatDate } from '../utils/format';
import { useConfirm, useToast } from '../context/FeedbackContext';

const newAnalysisLink = (
  <Link
    to="/analyze"
    className="inline-flex items-center gap-2 btn-glow rounded-xl px-4 py-2.5 text-sm font-semibold shadow-sm"
  >
    <Sparkles size={16} />
    New analysis
  </Link>
);

function CompareRow({ label, left, right }) {
  const diff = right - left;
  return (
    <tr className="border-t border-slate-100">
      <th scope="row" className="py-3 pr-4 text-left text-sm font-medium text-slate-600">{label}</th>
      <td className="py-3 pr-4"><ScoreBadge score={left} /></td>
      <td className="py-3 pr-4"><ScoreBadge score={right} /></td>
      <td className={`py-3 text-sm font-semibold tabular-nums ${diff > 0 ? 'text-emerald-700' : diff < 0 ? 'text-rose-700' : 'text-slate-500'}`}>
        {diff > 0 ? `+${diff}` : diff}
      </td>
    </tr>
  );
}

function ComparePanel({ first, second, onClose }) {
  const onlyFirst = first.matchedSkills.filter((skill) => !second.matchedSkills.includes(skill));
  const onlySecond = second.matchedSkills.filter((skill) => !first.matchedSkills.includes(skill));

  return (
    <Card className="border-brand-200">
      <div className="flex items-start justify-between">
        <CardTitle icon={GitCompareArrows} hint="The change column is B minus A.">Comparison</CardTitle>
        <button type="button" onClick={onClose} aria-label="Close comparison" className="rounded-lg p-2 text-slate-500 hover:bg-slate-100">
          <X size={16} />
        </button>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[480px]">
          <thead>
            <tr className="text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
              <th scope="col" className="pb-2 pr-4 font-semibold">Score</th>
              <th scope="col" className="max-w-40 truncate pb-2 pr-4 font-semibold">A: {first.jobTitle}</th>
              <th scope="col" className="max-w-40 truncate pb-2 pr-4 font-semibold">B: {second.jobTitle}</th>
              <th scope="col" className="pb-2 font-semibold">Change</th>
            </tr>
          </thead>
          <tbody>
            <CompareRow label="Job compatibility" left={first.compatibilityScore} right={second.compatibilityScore} />
            <CompareRow label="Estimated ATS" left={first.atsScore} right={second.atsScore} />
            <CompareRow label="Skill match %" left={first.skillMatchPercentage} right={second.skillMatchPercentage} />
          </tbody>
        </table>
      </div>
      <div className="mt-5 grid gap-5 md:grid-cols-2">
        <div>
          <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">Missing for A</p>
          <div className="flex flex-wrap gap-2">
            {first.missingSkills.length ? first.missingSkills.map((skill) => <Chip key={skill} tone="bad">{skill}</Chip>) : <span className="text-sm text-slate-500">None</span>}
          </div>
        </div>
        <div>
          <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">Missing for B</p>
          <div className="flex flex-wrap gap-2">
            {second.missingSkills.length ? second.missingSkills.map((skill) => <Chip key={skill} tone="bad">{skill}</Chip>) : <span className="text-sm text-slate-500">None</span>}
          </div>
        </div>
      </div>
      {(onlyFirst.length > 0 || onlySecond.length > 0) && (
        <p className="mt-4 text-xs text-slate-500">
          Matched only in A: {onlyFirst.join(', ') || 'none'}. Matched only in B: {onlySecond.join(', ') || 'none'}.
        </p>
      )}
    </Card>
  );
}

export default function History() {
  const [analyses, setAnalyses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState([]);
  const [deletingId, setDeletingId] = useState('');
  const confirm = useConfirm();
  const toast = useToast();

  useEffect(() => {
    analysisApi.list()
      .then(setAnalyses)
      .catch((requestError) => setError(getErrorMessage(requestError, 'Could not load your history.')))
      .finally(() => setLoading(false));
  }, []);

  const visible = useMemo(() => {
    const term = query.trim().toLowerCase();
    if (!term) return analyses;
    return analyses.filter((item) => `${item.jobTitle} ${item.resumeFileName}`.toLowerCase().includes(term));
  }, [analyses, query]);

  const compared = selected.map((id) => analyses.find((item) => item.id === id)).filter(Boolean);

  function toggle(id) {
    setSelected((current) => {
      if (current.includes(id)) return current.filter((value) => value !== id);
      // Keep at most two: selecting a third replaces the oldest choice.
      return [...current, id].slice(-2);
    });
  }

  async function handleDelete(item) {
    const agreed = await confirm({
      title: 'Delete this analysis?',
      message: `The analysis for "${item.jobTitle}" will be removed permanently. This cannot be undone.`,
      confirmLabel: 'Delete',
      danger: true,
    });
    if (!agreed) return;
    setDeletingId(item.id);
    setError('');
    try {
      await analysisApi.remove(item.id);
      setAnalyses((current) => current.filter((row) => row.id !== item.id));
      setSelected((current) => current.filter((value) => value !== item.id));
      toast.success('Analysis deleted.');
    } catch (requestError) {
      setError(getErrorMessage(requestError, 'Could not delete that analysis.'));
    } finally {
      setDeletingId('');
    }
  }

  if (loading) {
    return <div className="flex justify-center py-24"><Spinner label="Loading your history" /></div>;
  }

  return (
    <>
      <PageHeader
        title="Analysis history"
        subtitle="Every analysis you have run. Tick two rows to compare them."
        action={newAnalysisLink}
      />

      <div className="space-y-6">
        {error && <Alert>{error}</Alert>}

        {analyses.length === 0 && !error ? (
          <EmptyState
            icon={HistoryIcon}
            title="Nothing here yet"
            body="Your saved analyses will appear here after you run your first one."
            action={newAnalysisLink}
          />
        ) : (
          <>
            {compared.length === 2 && (
              <ComparePanel first={compared[0]} second={compared[1]} onClose={() => setSelected([])} />
            )}

            <Card className="p-0">
              <div className="flex flex-col gap-3 border-b border-slate-100 p-4 sm:flex-row sm:items-center sm:justify-between">
                <label className="relative block sm:w-80">
                  <span className="sr-only">Search analyses</span>
                  <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type="search"
                    value={query}
                    onChange={(event) => setQuery(event.target.value)}
                    placeholder="Search by job title or file name"
                    className="w-full rounded-xl border border-slate-200 bg-surface py-2 pl-9 pr-3 text-sm outline-none transition focus:border-brand-500 focus:ring-4 focus:ring-brand-100"
                  />
                </label>
                <p className="text-xs text-slate-500">
                  {selected.length === 1 ? 'Tick one more row to compare.' : `${visible.length} of ${analyses.length} shown`}
                </p>
              </div>

              {visible.length === 0 ? (
                <p className="px-4 py-10 text-center text-sm text-slate-500">No analyses match "{query}".</p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[720px] text-left">
                    <thead>
                      <tr className="border-b border-slate-100 text-xs font-semibold uppercase tracking-wide text-slate-500">
                        <th scope="col" className="w-12 px-4 py-3"><span className="sr-only">Compare</span></th>
                        <th scope="col" className="px-2 py-3 font-semibold">Job</th>
                        <th scope="col" className="px-2 py-3 font-semibold">Date</th>
                        <th scope="col" className="px-2 py-3 font-semibold">Compatibility</th>
                        <th scope="col" className="px-2 py-3 font-semibold">ATS</th>
                        <th scope="col" className="px-2 py-3 font-semibold">Skills</th>
                        <th scope="col" className="px-4 py-3"><span className="sr-only">Actions</span></th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {visible.map((item) => (
                        <tr key={item.id} className="transition hover:bg-slate-50">
                          <td className="px-4 py-3">
                            <input
                              type="checkbox"
                              checked={selected.includes(item.id)}
                              onChange={() => toggle(item.id)}
                              aria-label={`Select ${item.jobTitle} for comparison`}
                              className="h-4 w-4 rounded border-slate-300 accent-brand-600"
                            />
                          </td>
                          <td className="max-w-64 px-2 py-3">
                            <Link to={`/results/${item.id}`} className="block truncate text-sm font-semibold text-slate-900 hover:text-brand-700">
                              {item.jobTitle}
                            </Link>
                            <p className="truncate text-xs text-slate-500">
                              {item.version > 1 && <span className="mr-1.5 rounded bg-brand-50 px-1.5 py-0.5 font-semibold text-brand-700">v{item.version}</span>}
                              {item.resumeFileName}
                            </p>
                          </td>
                          <td className="whitespace-nowrap px-2 py-3 text-sm text-slate-600">{formatDate(item.createdAt)}</td>
                          <td className="px-2 py-3"><ScoreBadge score={item.compatibilityScore} /></td>
                          <td className="px-2 py-3"><ScoreBadge score={item.atsScore} /></td>
                          <td className="whitespace-nowrap px-2 py-3 text-sm text-slate-600">
                            {item.matchedSkills.length} of {item.matchedSkills.length + item.missingSkills.length}
                          </td>
                          <td className="px-4 py-3">
                            <div className="flex items-center justify-end gap-1">
                              <button
                                type="button"
                                onClick={() => handleDelete(item)}
                                disabled={deletingId === item.id}
                                aria-label={`Delete analysis for ${item.jobTitle}`}
                                className="rounded-lg p-2 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600 disabled:opacity-50"
                              >
                                <Trash2 size={16} />
                              </button>
                              <Link
                                to={`/results/${item.id}`}
                                aria-label={`Open analysis for ${item.jobTitle}`}
                                className="rounded-lg p-2 text-slate-400 transition hover:bg-brand-50 hover:text-brand-700"
                              >
                                <ArrowRight size={16} />
                              </Link>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </Card>
          </>
        )}
      </div>
    </>
  );
}
