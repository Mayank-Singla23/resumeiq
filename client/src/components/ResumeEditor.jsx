import { useState } from 'react';
import { ArrowRight, Download, FilePenLine, RotateCcw, Save } from 'lucide-react';
import { analysisApi, getErrorMessage } from '../api/client';
import { Alert, Button, Card, CardTitle } from './ui';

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

/**
 * Resume editor: edit the resume text on the results page, re-check the score
 * against the same job, and download the result as a PDF.
 */
export default function ResumeEditor({ analysisId }) {
  const [data, setData] = useState(null);   // what the server last returned
  const [text, setText] = useState('');
  const [busy, setBusy] = useState('');     // '', 'load', 'save' or 'pdf'
  const [error, setError] = useState('');
  const [savedNote, setSavedNote] = useState('');

  const dirty = data && text !== data.text;

  async function open() {
    setBusy('load');
    setError('');
    try {
      const loaded = await analysisApi.getResume(analysisId);
      setData(loaded);
      setText(loaded.text);
    } catch (requestError) {
      setError(getErrorMessage(requestError, 'Could not load your resume text.'));
    } finally {
      setBusy('');
    }
  }

  async function save() {
    setBusy('save');
    setError('');
    setSavedNote('');
    try {
      const saved = await analysisApi.updateResume(analysisId, text);
      setData((current) => ({ ...current, ...saved }));
      setText(saved.text);
      setSavedNote('Saved. Scores re-checked against the same job description.');
      return true;
    } catch (requestError) {
      setError(getErrorMessage(requestError, 'Could not save your changes.'));
      return false;
    } finally {
      setBusy('');
    }
  }

  async function download() {
    // Save first, so the PDF always contains what is on screen.
    if (dirty && !(await save())) return;
    setBusy('pdf');
    setError('');
    try {
      await analysisApi.downloadResumePdf(analysisId);
    } catch (requestError) {
      setError(getErrorMessage(requestError, 'Could not create the PDF.'));
    } finally {
      setBusy('');
    }
  }

  return (
    <Card>
      <CardTitle
        icon={FilePenLine}
        hint="Apply the suggestions above to your resume text, re-check your score, then download it as a PDF."
      >
        Update your resume
      </CardTitle>

      {!data ? (
        <div className="space-y-3">
          {error && <Alert>{error}</Alert>}
          <Button onClick={open} disabled={busy === 'load'}>
            <FilePenLine size={16} />
            {busy === 'load' ? 'Loading your resume...' : 'Open the resume editor'}
          </Button>
        </div>
      ) : (
        <div className="space-y-4">
          <textarea
            aria-label="Resume text"
            rows={18}
            value={text}
            onChange={(event) => { setText(event.target.value); setSavedNote(''); }}
            maxLength={100000}
            spellCheck
            disabled={Boolean(busy)}
            className="w-full resize-y rounded-xl border border-slate-200 bg-surface px-4 py-3 font-mono text-[13px] leading-relaxed text-slate-900 outline-none transition focus:border-brand-500 focus:ring-4 focus:ring-brand-100"
          />

          <p className="text-xs leading-relaxed text-slate-500">
            Keep each section heading (Summary, Skills, Projects, Experience, Education) on its own line, and start bullet
            points with "-". Only add things that are true. The PDF is a clean single-column layout made from this text.
            It does not copy the design of the file you uploaded.
          </p>

          {error && <Alert>{error}</Alert>}
          {savedNote && <Alert tone="info">{savedNote}</Alert>}

          <div className="flex flex-wrap items-center gap-3">
            <Button onClick={save} disabled={Boolean(busy) || !dirty}>
              <Save size={16} />
              {busy === 'save' ? 'Saving...' : 'Save and re-check score'}
            </Button>
            <Button variant="glow" onClick={download} disabled={Boolean(busy)}>
              <Download size={16} />
              {busy === 'pdf' ? 'Creating PDF...' : 'Download as PDF'}
            </Button>
            <Button
              variant="secondary"
              onClick={() => { setText(data.originalText); setSavedNote(''); }}
              disabled={Boolean(busy) || text === data.originalText}
            >
              <RotateCcw size={16} />
              Reset to original
            </Button>
            {dirty && <span className="text-xs font-medium text-amber-700">Unsaved changes</span>}
          </div>

          {data.updatedScores && (
            <div>
              <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">Original resume compared with your saved edit</p>
              <div className="grid gap-3 sm:grid-cols-3">
                <ScoreChange label="Job compatibility" before={data.originalScores.compatibilityScore} after={data.updatedScores.compatibilityScore} />
                <ScoreChange label="Estimated ATS" before={data.originalScores.atsScore} after={data.updatedScores.atsScore} />
                <ScoreChange label="Skill match" before={data.originalScores.skillMatchPercentage} after={data.updatedScores.skillMatchPercentage} suffix="%" />
              </div>
              {data.updatedScores.missingSkills?.length > 0 && (
                <p className="mt-3 text-xs text-slate-600">
                  Still missing: {data.updatedScores.missingSkills.join(', ')}.
                </p>
              )}
              {data.updatedScores.listedOnlySkills?.length > 0 && (
                <p className="mt-1 text-xs text-slate-600">
                  Listed but not shown in use: {data.updatedScores.listedOnlySkills.join(', ')}.
                </p>
              )}
            </div>
          )}
        </div>
      )}
    </Card>
  );
}
