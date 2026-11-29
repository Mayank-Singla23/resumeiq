import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Briefcase, FileText, GitCompareArrows, Lock, Sparkles } from 'lucide-react';
import { analysisApi, getErrorMessage } from '../api/client';
import Dropzone from '../components/Dropzone';
import { Alert, Button, Card, CardTitle, PageHeader, TextField } from '../components/ui';

// Vercel accepts requests up to 4.5 MB, so uploads are capped just below that.
const MAX_FILE_MB = 4;
const MIN_WORDS = 40;
// Both documents are uploaded as files. Nothing is pasted.
const FILE_TYPES = ['.pdf', '.docx'];
const ACCEPT = '.pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document';

function countWords(text) {
  return text.trim().split(/\s+/).filter(Boolean).length;
}

// Same checks the server runs. Doing them here too gives instant feedback.
function validateFile(file, what) {
  const name = file.name.toLowerCase();
  if (!FILE_TYPES.some((extension) => name.endsWith(extension))) {
    return `The ${what} must be a PDF or DOCX file.`;
  }
  if (file.size === 0) {
    return 'That file is empty.';
  }
  if (file.size > MAX_FILE_MB * 1024 * 1024) {
    return `That file is too large. The maximum size is ${MAX_FILE_MB} MB.`;
  }
  return '';
}

export default function Analyze() {
  const navigate = useNavigate();
  const [resume, setResume] = useState(null);
  const [jobFile, setJobFile] = useState(null);
  const [jobText, setJobText] = useState('');       // text read from the job file
  const [readingJob, setReadingJob] = useState(false);
  const [jobTitle, setJobTitle] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const words = countWords(jobText);
  const jobReady = Boolean(jobFile) && words >= MIN_WORDS && !readingJob;
  const ready = resume && jobReady && !submitting;

  function chooseResume(file) {
    const problem = validateFile(file, 'resume');
    if (problem) {
      setError(problem);
      return;
    }
    setError('');
    setResume(file);
  }

  // The job description file is read on the server straight away, so we can
  // confirm it contains real text before the comparison starts.
  async function chooseJobFile(file) {
    const problem = validateFile(file, 'job description');
    if (problem) {
      setError(problem);
      return;
    }

    setError('');
    setJobFile(file);
    setJobText('');
    setReadingJob(true);
    try {
      const text = (await analysisApi.extractText(file)).trim();
      if (countWords(text) < MIN_WORDS) {
        setJobFile(null);
        setError(`That job description has only ${countWords(text)} words. Upload the full posting (at least ${MIN_WORDS} words).`);
        return;
      }
      setJobText(text.slice(0, 20000));
    } catch (requestError) {
      setJobFile(null);
      setError(getErrorMessage(requestError, 'Could not read that job description file.'));
    } finally {
      setReadingJob(false);
    }
  }

  function clearJobFile() {
    setJobFile(null);
    setJobText('');
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (!resume) {
      setError('Upload your resume first.');
      return;
    }
    if (!jobReady) {
      setError('Upload the job description file.');
      return;
    }

    const formData = new FormData();
    formData.append('resume', resume);
    formData.append('jobTitle', jobTitle.trim());
    formData.append('jobDescription', jobText);

    setSubmitting(true);
    setError('');
    try {
      const analysis = await analysisApi.create(formData);
      navigate(`/results/${analysis.id}`);
    } catch (requestError) {
      setError(getErrorMessage(requestError, 'The analysis could not be completed.'));
      setSubmitting(false);
    }
  }

  return (
    <>
      <PageHeader
        title="New analysis"
        subtitle="Upload your resume and the job description. ResumeIQ compares the two files."
      />

      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="relative grid gap-6 lg:grid-cols-2">
          <Card>
            <CardTitle icon={FileText} hint={`PDF or DOCX, up to ${MAX_FILE_MB} MB.`}>1. Your resume</CardTitle>
            <Dropzone
              id="resume-file"
              file={resume}
              onSelect={chooseResume}
              onClear={() => setResume(null)}
              accept={ACCEPT}
              title="Drop your resume here"
              hint="PDF or DOCX"
              disabled={submitting}
            />
          </Card>

          {/* The "compare" badge between the two cards */}
          <span
            aria-hidden="true"
            className="bg-brand-gradient absolute left-1/2 top-1/2 z-10 hidden h-11 w-11 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full text-white shadow-lg ring-4 ring-canvas lg:flex"
          >
            <GitCompareArrows size={18} />
          </span>

          <Card>
            <CardTitle icon={Briefcase} hint={`PDF or DOCX, up to ${MAX_FILE_MB} MB.`}>2. The job description</CardTitle>
            <Dropzone
              id="job-file"
              file={jobFile}
              onSelect={chooseJobFile}
              onClear={clearJobFile}
              accept={ACCEPT}
              title="Drop the job description here"
              hint="PDF or DOCX"
              busy={readingJob}
              disabled={submitting}
              note={`${words} words read`}
            />
            {jobFile && !readingJob && jobText && (
              <details className="mt-3 rounded-xl border border-slate-200">
                <summary className="cursor-pointer px-3.5 py-2.5 text-sm font-semibold text-slate-700 transition hover:text-brand-700">
                  See the text we read from this file
                </summary>
                <p className="max-h-56 overflow-y-auto whitespace-pre-wrap border-t border-slate-200 px-3.5 py-3 text-sm leading-relaxed text-slate-600">
                  {jobText}
                </p>
              </details>
            )}
          </Card>
        </div>

        <Card>
          <div className="grid gap-5 lg:grid-cols-[1fr_auto] lg:items-end">
            <TextField
              label="Job title (optional)"
              placeholder="For example: Frontend Developer Intern"
              hint="Names this analysis in your history. If empty, the first line of the job description is used."
              value={jobTitle}
              onChange={(event) => setJobTitle(event.target.value)}
              maxLength={120}
              disabled={submitting}
            />
            <Button type="submit" variant="glow" disabled={!ready} className="h-12 px-6 lg:mb-6 lg:min-w-52">
              {submitting ? (
                <>
                  <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />
                  Analyzing...
                </>
              ) : (
                <>
                  <Sparkles size={16} />
                  Compare and analyze
                </>
              )}
            </Button>
          </div>

          {error && <div className="mt-4"><Alert>{error}</Alert></div>}

          <p className="mt-4 text-xs text-slate-500">
            {submitting
              ? 'Reading your resume, comparing it with the job, and writing feedback. This can take up to a minute.'
              : !resume
                ? 'Step 1: upload your resume.'
                : !jobReady
                  ? 'Step 2: upload the job description.'
                  : 'Both files are ready. Analysis usually takes 10 to 30 seconds.'}
          </p>
        </Card>

        <div className="flex gap-3 rounded-2xl border border-slate-200 bg-surface p-4 text-sm text-slate-600">
          <Lock size={18} className="mt-0.5 shrink-0 text-slate-400" />
          <p>
            Your files are read in memory and are never saved on the server. Only the extracted text and your
            results are stored, under your account. You can delete any analysis later.
          </p>
        </div>
      </form>
    </>
  );
}
