import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowRight, ArrowUpDown, Check, Download, FilePenLine, FileText, GitBranchPlus, PenLine, PlusCircle, RotateCcw, Save, Undo2, UserPen, Wand2,
} from 'lucide-react';
import { analysisApi, getErrorMessage } from '../api/client';
import ChangeList from './ChangeList';
import { Alert, Button, Card, CardTitle } from './ui';
import { useToast } from '../context/FeedbackContext';

const ACTIONS = {
  add: { icon: PlusCircle, label: 'Add', style: 'bg-emerald-50 text-emerald-800 ring-emerald-200' },
  move: { icon: ArrowUpDown, label: 'Move', style: 'bg-amber-50 text-amber-800 ring-amber-200' },
  rewrite: { icon: PenLine, label: 'Rewrite', style: 'bg-brand-50 text-brand-800 ring-brand-200' },
};

function ActionBadge({ action }) {
  const config = ACTIONS[action] || ACTIONS.rewrite;
  const Icon = config.icon;
  return (
    <span className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-bold ring-1 ring-inset ${config.style}`}>
      <Icon size={12} /> {config.label}
    </span>
  );
}

function ScoreChange({ label, before, after, suffix = '' }) {
  const diff = after - before;
  return (
    <div className="rounded-xl bg-slate-50 p-4">
      <p className="text-xs font-medium text-slate-500">{label}</p>
      <p className="mt-1 flex items-center gap-2 text-xl font-extrabold tabular-nums text-slate-900">
        <span className="text-slate-400">{before}{suffix}</span>
        <ArrowRight size={16} className="text-slate-400" />
        <span>{after}{suffix}</span>
      </p>
      <p className={`mt-0.5 text-xs font-semibold ${diff > 0 ? 'text-emerald-700' : diff < 0 ? 'text-rose-700' : 'text-slate-400'}`}>
        {diff > 0 ? `+${diff} points` : diff < 0 ? `${diff} points` : 'No change'}
      </p>
    </div>
  );
}

// A tiny drawing of each PDF design, so the choice is visual.
function TemplateThumb({ id }) {
  const line = 'h-[3px] rounded-full bg-slate-300';
  if (id === 'elegant') {
    return (
      <div className="h-[72px] w-[54px] space-y-[5px] rounded-md border border-slate-200 bg-white p-1.5">
        <div className="mx-auto h-[4px] w-7 rounded-full bg-slate-800" /><div className="h-px bg-slate-800" />
        <div className="mx-auto h-[3px] w-4 rounded-full bg-slate-700" /><div className={line} /><div className={`${line} w-8`} />
        <div className="mx-auto h-[3px] w-4 rounded-full bg-slate-700" /><div className={line} /><div className={`${line} w-6`} />
      </div>
    );
  }
  return (
    <div className="h-[72px] w-[54px] space-y-[5px] rounded-md border border-slate-200 bg-white p-1.5">
      <div className="h-[4px] w-7 rounded-full bg-slate-800" /><div className={`${line} w-9`} />
      <div className="h-[3px] w-4 rounded-full bg-blue-900" /><div className="h-px bg-slate-300" /><div className={line} /><div className={`${line} w-8`} />
      <div className="h-[3px] w-4 rounded-full bg-blue-900" /><div className="h-px bg-slate-300" /><div className={line} />
    </div>
  );
}

// One suggestion with its Apply button. Edits that add something new to the
// resume ask the user to confirm it is true before they are applied.
function Suggestion({ item, busy, onApply }) {
  const [confirming, setConfirming] = useState(false);

  return (
    <li className="py-4 first:pt-0 last:pb-0">
      <div className="flex flex-wrap items-start gap-x-3 gap-y-2">
        <ActionBadge action={item.action} />
        <p className="min-w-0 flex-1 text-sm font-bold text-slate-900">{item.title}</p>
        {item.auto && !confirming && (
          <Button
            variant="secondary"
            className="px-3 py-1.5"
            disabled={busy}
            onClick={() => (item.needsConfirm ? setConfirming(true) : onApply(item))}
          >
            <Wand2 size={14} /> Apply
          </Button>
        )}
      </div>

      {item.before ? (
        <div className="mt-2 space-y-1.5 text-sm leading-relaxed">
          <p className="rounded-lg bg-rose-50 px-3 py-2 text-rose-800 line-through decoration-rose-300">{item.before}</p>
          <p className="rounded-lg bg-emerald-50 px-3 py-2 text-emerald-800">{item.after}</p>
        </div>
      ) : (
        item.detail && <p className="mt-1.5 text-sm leading-relaxed text-slate-700">{item.detail}</p>
      )}
      {item.why && <p className="mt-1 text-xs leading-relaxed text-slate-500">{item.why}</p>}

      {confirming && (
        <div className="animate-pop mt-3 rounded-xl border border-amber-200 bg-amber-50 p-3">
          <p className="text-sm leading-relaxed text-amber-900">{item.confirmText}</p>
          <div className="mt-2.5 flex flex-wrap gap-2">
            <Button className="px-3 py-1.5" disabled={busy} onClick={() => { setConfirming(false); onApply(item); }}>
              <Check size={14} /> Yes, it is true. Add it
            </Button>
            <Button variant="secondary" className="px-3 py-1.5" onClick={() => setConfirming(false)}>Cancel</Button>
          </div>
        </div>
      )}
    </li>
  );
}

/**
 * Resume editor: apply suggestions with one click, edit the text by hand,
 * re-check the score against the same job, and download the result as a PDF.
 */
export default function ResumeEditor({ analysisId }) {
  const [data, setData] = useState(null);         // what the server last returned
  const [text, setText] = useState('');
  const [suggestions, setSuggestions] = useState([]);
  const [history, setHistory] = useState([]);     // [{ title, previousText }] for Undo
  const [busy, setBusy] = useState('');           // '', 'load', 'apply', 'save' or 'pdf'
  const [error, setError] = useState('');
  const [note, setNote] = useState('');
  const [template, setTemplate] = useState('classic'); // which PDF design to download
  const refreshTimer = useRef(null);
  const navigate = useNavigate();
  const toast = useToast();

  const dirty = data && text !== data.text;
  const automatic = suggestions.filter((item) => item.auto);
  const manual = suggestions.filter((item) => !item.auto);

  async function loadSuggestions(forText) {
    try {
      const result = await analysisApi.editSuggestions(analysisId, forText);
      setSuggestions(result.suggestions);
    } catch {
      // The list is a helper. If it cannot load, the editor still works.
    }
  }

  // When the user types by hand, refresh the list a moment after they stop.
  useEffect(() => {
    if (!data) return undefined;
    clearTimeout(refreshTimer.current);
    refreshTimer.current = setTimeout(() => loadSuggestions(text), 1200);
    return () => clearTimeout(refreshTimer.current);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [text, data]);

  async function open() {
    setBusy('load');
    setError('');
    try {
      const loaded = await analysisApi.getResume(analysisId);
      setData(loaded);
      setText(loaded.text);
      await loadSuggestions(loaded.text);
    } catch (requestError) {
      setError(getErrorMessage(requestError, 'Could not load your resume text.'));
    } finally {
      setBusy('');
    }
  }

  async function apply(item) {
    setBusy('apply');
    setError('');
    setNote('');
    try {
      const result = await analysisApi.applyEdit(analysisId, text, item.id);
      setHistory((current) => [...current, { title: result.applied, previousText: text }]);
      setText(result.text);
      setSuggestions(result.suggestions);
      setNote(`Applied: ${result.applied}. Click "Save and re-check score" to see your new score.`);
      toast.success(`Applied: ${result.applied}`);
    } catch (requestError) {
      setError(getErrorMessage(requestError, 'That change could not be applied.'));
    } finally {
      setBusy('');
    }
  }

  function undo() {
    const last = history[history.length - 1];
    if (!last) return;
    setHistory((current) => current.slice(0, -1));
    setText(last.previousText);
    setNote(`Undone: ${last.title}.`);
    toast.info(`Undone: ${last.title}`);
  }

  async function save() {
    setBusy('save');
    setError('');
    setNote('');
    try {
      const saved = await analysisApi.updateResume(analysisId, text);
      setData((current) => ({ ...current, ...saved }));
      setText(saved.text);
      setNote('Saved. Your scores have been re-checked against the same job description.');
      toast.success('Saved. Scores re-checked.');
      return true;
    } catch (requestError) {
      setError(getErrorMessage(requestError, 'Could not save your changes.'));
      return false;
    } finally {
      setBusy('');
    }
  }

  // kind is 'pdf' or 'docx'.
  async function download(kind) {
    // Save first, so the file always contains what is on screen.
    if (dirty && !(await save())) return;
    setBusy(kind);
    setError('');
    try {
      if (kind === 'docx') await analysisApi.downloadResumeDocx(analysisId, template);
      else await analysisApi.downloadResumePdf(analysisId, template);
      toast.success(kind === 'docx' ? 'Word file downloaded.' : 'PDF downloaded.');
    } catch (requestError) {
      setError(getErrorMessage(requestError, 'Could not create the file.'));
    } finally {
      setBusy('');
    }
  }

  // Saves the edited resume as a new analysis (version 2, 3...) and opens it.
  async function saveAsNewAnalysis() {
    if (dirty && !(await save())) return;
    setBusy('new');
    setError('');
    try {
      const created = await analysisApi.reanalyse(analysisId);
      toast.success('New analysis created from your updated resume.');
      navigate(`/results/${created.id}`);
    } catch (requestError) {
      setError(getErrorMessage(requestError, 'Could not create the new analysis.'));
      setBusy('');
    }
  }

  if (!data) {
    return (
      <Card>
        <CardTitle icon={FilePenLine} hint="Apply the suggestions with one click, re-check your score, then download the updated resume as a PDF.">
          Update your resume
        </CardTitle>
        <div className="space-y-3">
          {error && <Alert>{error}</Alert>}
          <Button variant="glow" onClick={open} disabled={busy === 'load'}>
            <FilePenLine size={16} />
            {busy === 'load' ? 'Loading your resume...' : 'Open the resume editor'}
          </Button>
        </div>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
    <div className="grid gap-6 lg:grid-cols-5">
      {/* Suggestions */}
      <div className="space-y-6 lg:col-span-2">
        <Card>
          <CardTitle icon={Wand2} hint="Click Apply and the change is made in your resume text on the right.">
            Changes we can make for you ({automatic.length})
          </CardTitle>
          {automatic.length ? (
            <ul className="divide-y divide-slate-100">
              {automatic.map((item) => <Suggestion key={item.id} item={item} busy={Boolean(busy)} onApply={apply} />)}
            </ul>
          ) : (
            <p className="text-sm text-slate-500">Nothing left to apply automatically.</p>
          )}
        </Card>

        {manual.length > 0 && (
          <Card>
            <CardTitle icon={UserPen} hint="These need facts only you know, so type them into the text yourself.">
              Changes only you can make ({manual.length})
            </CardTitle>
            <ul className="divide-y divide-slate-100">
              {manual.map((item) => <Suggestion key={item.id} item={item} busy={Boolean(busy)} onApply={apply} />)}
            </ul>
          </Card>
        )}
      </div>

      {/* Editor */}
      <Card className="lg:col-span-3">
        <div className="flex items-start justify-between gap-3">
          <CardTitle icon={FilePenLine} hint="You can also edit the text directly.">Your resume text</CardTitle>
          <Button variant="secondary" className="shrink-0 px-3 py-1.5" onClick={undo} disabled={Boolean(busy) || history.length === 0}>
            <Undo2 size={14} /> Undo{history.length ? ` (${history.length})` : ''}
          </Button>
        </div>

        <textarea
          aria-label="Resume text"
          rows={22}
          value={text}
          onChange={(event) => { setText(event.target.value); setNote(''); }}
          maxLength={50000}
          spellCheck
          disabled={Boolean(busy)}
          className="w-full resize-y rounded-xl border border-slate-200 bg-surface px-4 py-3 font-mono text-[13px] leading-relaxed text-slate-900 outline-none transition focus:border-brand-500 focus:ring-4 focus:ring-brand-100"
        />

        <div className="mt-4 space-y-4">
          {error && <Alert>{error}</Alert>}
          {note && <Alert tone="info">{note}</Alert>}

          <fieldset>
            <legend className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">PDF design</legend>
            <div className="grid gap-3 sm:grid-cols-2">
              {(data.templates || []).map((item) => {
                const active = template === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setTemplate(item.id)}
                    className={`flex items-center gap-3 rounded-xl border p-2.5 text-left transition duration-200 ${
                      active ? 'border-brand-500 bg-brand-50 ring-2 ring-brand-200' : 'border-slate-200 hover:border-brand-300'
                    }`}
                  >
                    <TemplateThumb id={item.id} />
                    <span className="min-w-0">
                      <span className="block text-sm font-bold text-slate-900">{item.label}</span>
                      <span className="mt-0.5 block text-xs leading-snug text-slate-500">{item.description}</span>
                    </span>
                  </button>
                );
              })}
            </div>
          </fieldset>

          <div className="flex flex-wrap items-center gap-3">
            <Button variant="glow" onClick={save} disabled={Boolean(busy) || !dirty}>
              <Save size={16} />
              {busy === 'save' ? 'Saving...' : 'Save and re-check score'}
            </Button>
            <Button onClick={() => download('pdf')} disabled={Boolean(busy)}>
              <Download size={16} />
              {busy === 'pdf' ? 'Creating PDF...' : 'Download as PDF'}
            </Button>
            <Button variant="secondary" onClick={() => download('docx')} disabled={Boolean(busy)}>
              <FileText size={16} />
              {busy === 'docx' ? 'Creating Word file...' : 'Download as Word'}
            </Button>
            <Button
              variant="secondary"
              onClick={() => { setHistory((current) => [...current, { title: 'Reset to original', previousText: text }]); setText(data.originalText); setNote(''); }}
              disabled={Boolean(busy) || text === data.originalText}
            >
              <RotateCcw size={16} />
              Reset to original
            </Button>
            {dirty && <span className="text-xs font-medium text-amber-700">Unsaved changes</span>}
          </div>

          {data.updatedScores && (
            <div>
              <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">Original resume compared with your saved version</p>
              <div className="grid gap-3 sm:grid-cols-3">
                <ScoreChange label="Job compatibility" before={data.originalScores.compatibilityScore} after={data.updatedScores.compatibilityScore} />
                <ScoreChange label="Estimated ATS" before={data.originalScores.atsScore} after={data.updatedScores.atsScore} />
                <ScoreChange label="Skill match" before={data.originalScores.skillMatchPercentage} after={data.updatedScores.skillMatchPercentage} suffix="%" />
              </div>
              {data.updatedScores.missingSkills?.length > 0 && (
                <p className="mt-3 text-xs text-slate-600">Still missing: {data.updatedScores.missingSkills.join(', ')}.</p>
              )}
            </div>
          )}

          {(data.updatedScores || dirty) && (
            <div className="flex flex-wrap items-center gap-3 rounded-xl border border-slate-200 bg-slate-50 p-3">
              <p className="min-w-0 flex-1 text-sm leading-relaxed text-slate-700">
                <span className="font-semibold text-slate-900">Happy with this version?</span>{' '}
                Save it as a new analysis to get a full new report and see your progress in History.
              </p>
              <Button onClick={saveAsNewAnalysis} disabled={Boolean(busy)}>
                <GitBranchPlus size={16} />
                {busy === 'new' ? 'Analysing... up to a minute' : 'Save as new analysis'}
              </Button>
            </div>
          )}

          <p className="text-xs leading-relaxed text-slate-500">
            Keep each section heading on its own line. The PDF and Word files use a new single-column layout in the design you pick above. Word files can be edited further.
            It cannot copy the design of the file you uploaded. To keep your own design, use the list of changes below.
          </p>
        </div>
      </Card>
    </div>

    <ChangeList originalText={data.originalText} currentText={text} />
    </div>
  );
}
