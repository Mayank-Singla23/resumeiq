const path = require('path');
const crypto = require('crypto');
const AppError = require('../utils/AppError');
const ResumeAnalysis = require('../models/ResumeAnalysis');
const { extractResume } = require('./resumeParser');
const { scoreResume, buildRuleFeedback, resolveJobTitle } = require('./scoringService');
const { generateFeedback } = require('./geminiService');
const { toPublicAnalysis } = require('../utils/presenter');
const { renderResumePdf } = require('./pdfService');

function wordCount(value) {
  return String(value || '').trim().split(/\s+/).filter(Boolean).length;
}

function assertValidId(id) {
  if (!id || !/^[a-f\d]{24}$/i.test(id)) {
    throw new AppError('That analysis id is not valid.', 400);
  }
}

/**
 * The full pipeline for one analysis:
 * validate -> extract text -> score (our code) -> feedback (Gemini) -> save.
 */
// A real resume is a few thousand characters. Anything far beyond that is a
// mistake or an attempt to overload the server, so it is refused.
const MAX_RESUME_CHARS = 50000;
// Each analysis can call Gemini. This cap stops one account from using up
// the whole API quota (or running up a bill).
const MAX_ANALYSES_PER_DAY = 30;
const MAX_AI_RETRIES = 5;

function auditIssuesOf(atsAudit) {
  return (atsAudit?.categories || [])
    .flatMap((category) => category.rules)
    .filter((item) => item.status !== 'pass')
    .map((item) => item.detail);
}

const SKIPPED_NOTICE = 'AI feedback was skipped for this run. Open the AI feedback tab and choose "Get AI feedback" to request it.';

async function createAnalysis({ userId, file, jobDescription, jobTitle, skipAi = false }) {
  const description = String(jobDescription || '').trim();
  if (!file) {
    throw new AppError('Please upload a PDF or DOCX resume.', 400);
  }

  const since = new Date(Date.now() - 24 * 60 * 60 * 1000);
  const recent = await ResumeAnalysis.countDocuments({ userId, createdAt: { $gt: since } });
  if (recent >= MAX_ANALYSES_PER_DAY) {
    throw new AppError(`You have reached the limit of ${MAX_ANALYSES_PER_DAY} analyses in 24 hours. Please try again tomorrow.`, 429);
  }
  if (wordCount(description) < 40) {
    throw new AppError('Paste a job description of at least 40 words. A job title alone is not enough to score a match.', 400);
  }
  if (description.length > 20000) {
    throw new AppError('That job description is too long. Keep it under 20,000 characters.', 400);
  }

  // The file exists only in memory (see middleware/upload.js). After this
  // line we keep the extracted text and the raw file is garbage collected.
  const { text: resumeText, pages, format } = await extractResume(file);
  if (resumeText.length > MAX_RESUME_CHARS) {
    throw new AppError('That resume is too long to analyse. A resume should be one or two pages.', 400);
  }
  if (resumeText.length < 80) {
    throw new AppError('We could not read enough text from that file. If it is a scanned image, export a text-based PDF or DOCX instead.', 400);
  }

  const title = resolveJobTitle(description, jobTitle);
  const resumeMeta = { pages, format };
  const scored = scoreResume(resumeText, description, { ...resumeMeta, jobTitle: title });
  const ruleFeedback = buildRuleFeedback(scored);
  const { skillEvidence } = scored;
  const listedOnlySkills = skillEvidence.filter((item) => item.status === 'listed').map((item) => item.skill);
  if (listedOnlySkills.length) {
    ruleFeedback.weaknesses.unshift(`${listedOnlySkills.length} matched skill(s) are only listed, with no project or experience line that shows them in use: ${listedOnlySkills.slice(0, 6).join(', ')}.`);
  }

  // Same resume + same job description as before? Reuse the stored AI feedback
  // and make no request to Gemini at all.
  const contentHash = crypto.createHash('sha256').update(`${resumeText}\n---\n${description}`).digest('hex');
  const earlier = await ResumeAnalysis.findOne({ userId, contentHash, aiAvailable: true }).sort({ createdAt: -1 });

  let ai;
  let aiReused = false;
  if (earlier) {
    aiReused = true;
    ai = {
      strengths: earlier.strengths,
      weaknesses: earlier.weaknesses,
      recommendations: earlier.recommendations.toObject ? earlier.recommendations.toObject() : earlier.recommendations,
      aiAvailable: true,
      modelUsed: earlier.aiModel,
    };
  } else if (skipAi) {
    ai = { strengths: [], weaknesses: [], recommendations: { notice: SKIPPED_NOTICE }, aiAvailable: false };
  } else {
    ai = await generateFeedback({
      resumeText,
      jobDescription: description,
      jobTitle: title,
      matchedSkills: scored.matchedSkills,
      missingSkills: scored.missingSkills,
      listedOnlySkills,
      auditIssues: auditIssuesOf(scored.atsAudit),
    });
  }

  const saved = await ResumeAnalysis.create({
    userId,
    resumeFileName: path.basename(file.originalname || 'resume').slice(0, 180),
    jobTitle: title,
    extractedResumeText: resumeText.slice(0, 100000),
    jobDescription: description,
    ...scored,
    resumeMeta,
    contentHash,
    aiReused,
    // Prefer Gemini's wording. Fall back to the rule-based lists so the report is never empty.
    strengths: ai.strengths.length ? ai.strengths : ruleFeedback.strengths,
    weaknesses: ai.weaknesses.length ? ai.weaknesses : ruleFeedback.weaknesses,
    recommendations: ai.recommendations,
    aiAvailable: ai.aiAvailable,
    aiModel: ai.modelUsed || '',
  });

  return toPublicAnalysis(saved, { includeJobDescription: true });
}

async function listAnalyses(userId) {
  const rows = await ResumeAnalysis.find({ userId })
    .sort({ createdAt: -1 })
    .limit(100)
    .select('resumeFileName jobTitle atsScore compatibilityScore skillMatchPercentage matchedSkills missingSkills aiAvailable createdAt');

  return rows.map((row) => ({
    id: row._id,
    resumeFileName: row.resumeFileName,
    jobTitle: row.jobTitle,
    atsScore: row.atsScore,
    compatibilityScore: row.compatibilityScore,
    skillMatchPercentage: row.skillMatchPercentage,
    matchedSkills: row.matchedSkills,
    missingSkills: row.missingSkills,
    aiAvailable: row.aiAvailable,
    createdAt: row.createdAt,
  }));
}

// Every query below filters by userId, so one user can never read or delete another user's record.
async function getAnalysis(userId, id) {
  assertValidId(id);
  const row = await ResumeAnalysis.findOne({ _id: id, userId });
  if (!row) {
    throw new AppError('Analysis not found.', 404);
  }
  return toPublicAnalysis(row, { includeJobDescription: true });
}

async function deleteAnalysis(userId, id) {
  assertValidId(id);
  const result = await ResumeAnalysis.deleteOne({ _id: id, userId });
  if (!result.deletedCount) {
    throw new AppError('Analysis not found.', 404);
  }
}

/**
 * Asks Gemini again for an analysis that has no AI feedback yet (Gemini was
 * busy, over quota, or skipped). Scores are not touched.
 */
async function retryAiFeedback(userId, id) {
  assertValidId(id);
  const row = await ResumeAnalysis.findOne({ _id: id, userId }).select('+extractedResumeText');
  if (!row) {
    throw new AppError('Analysis not found.', 404);
  }
  if (row.aiAvailable) {
    return toPublicAnalysis(row, { includeJobDescription: true });
  }
  if ((row.aiAttempts || 0) >= MAX_AI_RETRIES) {
    throw new AppError('AI feedback has been requested too many times for this analysis. Run a new analysis later.', 429);
  }
  row.aiAttempts = (row.aiAttempts || 0) + 1;

  const ai = await generateFeedback({
    resumeText: row.extractedResumeText,
    jobDescription: row.jobDescription,
    jobTitle: row.jobTitle,
    matchedSkills: row.matchedSkills,
    missingSkills: row.missingSkills,
    listedOnlySkills: (row.skillEvidence || []).filter((item) => item.status === 'listed').map((item) => item.skill),
    auditIssues: auditIssuesOf(row.atsAudit),
  });

  if (ai.aiAvailable) {
    if (ai.strengths.length) row.strengths = ai.strengths;
    if (ai.weaknesses.length) row.weaknesses = ai.weaknesses;
    row.recommendations = ai.recommendations;
    row.aiAvailable = true;
    row.aiModel = ai.modelUsed || '';
  } else {
    row.recommendations = { ...(row.recommendations?.toObject?.() || {}), notice: ai.recommendations.notice };
  }
  await row.save();
  return toPublicAnalysis(row, { includeJobDescription: true });
}

/* ---------- Resume editor: read, update and re-score, download as PDF ---------- */

async function findOwnedWithText(userId, id) {
  assertValidId(id);
  const row = await ResumeAnalysis.findOne({ _id: id, userId }).select('+extractedResumeText +updatedResumeText');
  if (!row) {
    throw new AppError('Analysis not found.', 404);
  }
  return row;
}

// The scores worth comparing before and after an edit.
function pickScores(source) {
  return {
    compatibilityScore: source.compatibilityScore,
    atsScore: source.atsScore,
    skillMatchPercentage: source.skillMatchPercentage,
    matchedSkills: source.matchedSkills,
    missingSkills: source.missingSkills,
  };
}

async function getResumeText(userId, id) {
  const row = await findOwnedWithText(userId, id);
  return {
    originalText: row.extractedResumeText,
    text: row.updatedResumeText || row.extractedResumeText,
    edited: Boolean(row.updatedResumeText),
    resumeUpdatedAt: row.resumeUpdatedAt || null,
    originalScores: pickScores(row),
    updatedScores: row.updatedScores || null,
  };
}

/**
 * Saves the edited resume text and scores it against the SAME job description
 * with the SAME formula, so the user can see whether the edit helped.
 */
async function updateResumeText(userId, id, text) {
  const cleaned = String(text || '').replace(/\r\n/g, '\n').trim();
  if (cleaned.length < 80) {
    throw new AppError('The resume text is too short to save. Keep at least a few lines.', 400);
  }
  if (cleaned.length > MAX_RESUME_CHARS) {
    throw new AppError('The resume text is too long. Keep it under 50,000 characters.', 400);
  }

  const row = await findOwnedWithText(userId, id);
  // Edited text has no page count, so page-based rules are skipped for it.
  const rescored = scoreResume(cleaned, row.jobDescription, { jobTitle: row.jobTitle, format: 'text' });
  const { skillEvidence } = rescored;

  row.updatedResumeText = cleaned;
  row.updatedScores = {
    ...pickScores(rescored),
    scoreBreakdown: rescored.scoreBreakdown,
    atsCounts: rescored.atsAudit.counts,
    listedOnlySkills: skillEvidence.filter((item) => item.status === 'listed').map((item) => item.skill),
  };
  row.resumeUpdatedAt = new Date();
  await row.save();

  return {
    text: cleaned,
    edited: true,
    resumeUpdatedAt: row.resumeUpdatedAt,
    originalScores: pickScores(row),
    updatedScores: row.updatedScores,
  };
}

// Builds a PDF from the edited text, or from the original text if nothing was edited.
async function buildResumePdf(userId, id) {
  const row = await findOwnedWithText(userId, id);
  const buffer = await renderResumePdf(row.updatedResumeText || row.extractedResumeText);
  const baseName = row.resumeFileName.replace(/\.[^.]+$/, '').replace(/[^A-Za-z0-9 _-]/g, '').trim() || 'resume';
  return { buffer, fileName: `${baseName}-updated.pdf` };
}

module.exports = {
  retryAiFeedback,
  getResumeText,
  updateResumeText,
  buildResumePdf,
  createAnalysis,
  listAnalyses,
  getAnalysis,
  deleteAnalysis,
};
