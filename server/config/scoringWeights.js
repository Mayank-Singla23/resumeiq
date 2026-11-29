/**
 * Every weight used in scoring lives in this one file.
 * These are a transparent project method, not a published vendor formula.
 * Change them here if you compare methods in a later research paper.
 */

// Job compatibility = how well this resume fits this job.
const COMPATIBILITY_WEIGHTS = {
  skill: 0.5,
  keyword: 0.25,
  experience: 0.15,
  structure: 0.1,
};

// Estimated ATS score = weighted share of ATS rules satisfied, by category.
// The rules themselves are in services/atsRules.js.
const ATS_CATEGORY_WEIGHTS = {
  parsing: 0.25,   // can software read the file?
  structure: 0.2,  // standard sections and dates
  match: 0.4,      // skills, keywords and title for this job
  content: 0.15,   // action verbs, numbers, clear wording
};

const DISCLAIMER =
  'These scores are estimates. The ATS score checks your resume against published good-practice rules for screening software. No vendor shares its real formula, so no tool can report an official ATS score.';

module.exports = {
  COMPATIBILITY_WEIGHTS,
  ATS_CATEGORY_WEIGHTS,
  DISCLAIMER,
};
