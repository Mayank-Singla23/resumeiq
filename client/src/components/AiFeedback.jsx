import { useState } from 'react';
import { FileText, Hammer, LayoutList, Lightbulb, ListChecks, PenLine, RefreshCw, Sparkles } from 'lucide-react';
import { analysisApi, getErrorMessage } from '../api/client';
import { Alert, Button, Card, CardTitle, Chip } from './ui';

const VERDICT = {
  strong: { label: 'Strong', tone: 'good' },
  ok: { label: 'OK', tone: 'accent' },
  weak: { label: 'Weak', tone: 'bad' },
  missing: { label: 'Missing', tone: 'bad' },
};

// Everything written by Gemini. The scores never depend on this part.
export default function AiFeedback({ analysis, onUpdate }) {
  const recommendations = analysis.recommendations || {};
  const [retrying, setRetrying] = useState(false);
  const [retryError, setRetryError] = useState('');

  // Asks Gemini again for this same report. No new upload is needed.
  async function retry() {
    setRetrying(true);
    setRetryError('');
    try {
      const updated = await analysisApi.retryAi(analysis.id);
      onUpdate?.(updated);
      if (!updated.aiAvailable) {
        setRetryError(updated.recommendations?.notice || 'Gemini is still unavailable. Try again in a minute.');
      }
    } catch (requestError) {
      setRetryError(getErrorMessage(requestError, 'Could not reach the AI service.'));
    } finally {
      setRetrying(false);
    }
  }

  if (!analysis.aiAvailable) {
    return (
      <div className="space-y-4">
        <Alert tone="warning">
          {retryError || recommendations.notice || 'AI feedback is not available for this analysis.'}
        </Alert>
        <Button variant="glow" onClick={retry} disabled={retrying}>
          <RefreshCw size={16} className={retrying ? 'animate-spin' : ''} />
          {retrying ? 'Asking Gemini... (up to 30 seconds)' : 'Get AI feedback'}
        </Button>
        <Card>
          <CardTitle icon={Sparkles}>What you still have without AI</CardTitle>
          <p className="text-sm leading-relaxed text-slate-600">
            Your scores, matched and missing skills, the ATS rule check with fixes, the skill evidence check and the
            what-if simulator are all calculated by ResumeIQ itself. Open the other tabs to see them. Use the button
            above to ask for the written AI feedback again. You do not need to upload your files again.
          </p>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {recommendations.overallFeedback && (
        <Card className="border-brand-200 bg-brand-50">
          <CardTitle icon={Sparkles}>Overall feedback</CardTitle>
          <p className="text-sm leading-relaxed text-slate-800">{recommendations.overallFeedback}</p>
        </Card>
      )}

      {recommendations.sectionFeedback?.length > 0 && (
        <Card>
          <CardTitle icon={LayoutList} hint="How each part of your resume reads for this job.">Section-by-section review</CardTitle>
          <div className="divide-y divide-slate-100">
            {recommendations.sectionFeedback.map((item) => {
              const verdict = VERDICT[item.verdict] || VERDICT.ok;
              return (
                <div key={item.section} className="grid gap-2 py-4 first:pt-0 last:pb-0 sm:grid-cols-[150px_1fr]">
                  <div className="flex items-start gap-2 sm:flex-col">
                    <p className="text-sm font-bold text-slate-900">{item.section}</p>
                    <Chip tone={verdict.tone}>{verdict.label}</Chip>
                  </div>
                  <div>
                    <p className="text-sm leading-relaxed text-slate-700">{item.comment}</p>
                    {item.suggestion && (
                      <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
                        <span className="font-semibold text-slate-900">Suggestion: </span>{item.suggestion}
                      </p>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </Card>
      )}

      {recommendations.missingSkillNotes?.length > 0 && (
        <Card>
          <CardTitle icon={Lightbulb} hint="Only add a skill to your resume after you have really learned and used it.">
            Why the missing skills matter
          </CardTitle>
          <div className="grid gap-4 md:grid-cols-2">
            {recommendations.missingSkillNotes.map((note) => (
              <article key={note.skill} className="card-hover rounded-xl border border-slate-200 p-4">
                <Chip tone="bad">{note.skill}</Chip>
                <p className="mt-3 text-sm leading-relaxed text-slate-700">{note.whyItMatters}</p>
                {note.howToAddress && (
                  <p className="mt-2 text-sm leading-relaxed text-slate-600">
                    <span className="font-semibold text-slate-900">How to close the gap: </span>{note.howToAddress}
                  </p>
                )}
              </article>
            ))}
          </div>
        </Card>
      )}

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardTitle icon={PenLine} hint="Rewrites of content you already have.">Content improvements</CardTitle>
          {recommendations.contentSuggestions?.length ? (
            <ul className="space-y-3">
              {recommendations.contentSuggestions.map((item) => (
                <li key={item} className="flex gap-3 text-sm leading-relaxed text-slate-700">
                  <PenLine size={16} className="mt-0.5 shrink-0 text-brand-500" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          ) : <p className="text-sm text-slate-500">No content suggestions were returned.</p>}
        </Card>
        <Card>
          <CardTitle icon={ListChecks} hint="Most valuable first.">Next steps</CardTitle>
          {recommendations.actionItems?.length ? (
            <ol className="space-y-3">
              {recommendations.actionItems.map((item, index) => (
                <li key={item} className="flex gap-3 text-sm leading-relaxed text-slate-700">
                  <span className="bg-brand-gradient flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-bold text-white">{index + 1}</span>
                  <span>{item}</span>
                </li>
              ))}
            </ol>
          ) : <p className="text-sm text-slate-500">No next steps were returned.</p>}
        </Card>
      </div>

      {recommendations.summarySuggestion && (
        <Card>
          <CardTitle icon={FileText} hint="Built only from facts in your resume. Check every detail before you use it.">
            Suggested professional summary
          </CardTitle>
          <blockquote className="rounded-xl border-l-4 border-brand-500 bg-slate-50 px-4 py-3 text-sm leading-relaxed text-slate-800">
            {recommendations.summarySuggestion}
          </blockquote>
        </Card>
      )}

      {recommendations.projectIdeas?.length > 0 && (
        <Card>
          <CardTitle icon={Hammer} hint="Projects you could build to learn and honestly demonstrate the missing skills.">Project ideas</CardTitle>
          <div className="grid gap-4 md:grid-cols-3">
            {recommendations.projectIdeas.map((project) => (
              <article key={project.title} className="card-hover flex flex-col rounded-xl border border-slate-200 p-4">
                <h3 className="text-sm font-bold text-slate-900">{project.title}</h3>
                <p className="mt-2 flex-1 text-sm leading-relaxed text-slate-600">{project.description}</p>
                {project.skills?.length > 0 && (
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {project.skills.map((skill) => <Chip key={skill} tone="accent">{skill}</Chip>)}
                  </div>
                )}
              </article>
            ))}
          </div>
        </Card>
      )}

      <p className="text-xs text-slate-500">
        Written by Google Gemini{analysis.aiModel ? ` (${analysis.aiModel})` : ''}{analysis.aiReused ? ', reused from your earlier analysis of the same two files,' : ''} and can contain mistakes. Your scores are calculated separately and do not depend on it.
      </p>
    </div>
  );
}
