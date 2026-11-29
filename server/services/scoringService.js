const { findSkills } = require('./skillDictionary');
const { COMPATIBILITY_WEIGHTS, ATS_CATEGORY_WEIGHTS, DISCLAIMER } = require('../config/scoringWeights');
const { runAtsAudit } = require('./atsRules');
const { buildPlacementSuggestions } = require('./placementService');

const STOPWORDS = new Set(`
a an the and or to of in for with on at by from as is are be was were this that these those
you your we our they their will would can could should must have has been being not but if
into over under about than then so such per via using use used also including include
job role work working team teams plus ability strong preferred required requirements
responsibilities responsibility qualifications qualification candidate candidates experience
experienced skills skill years year yrs looking seek seeking position opportunity company
our will who whom what which when where how within across related relatedly good great
knowledge proficient familiar hands hands-on based using
hiring hire should know comfortable join role roles includes need needs needed want wants
like well able make makes help helps ensure both each other more most some many very
have having take takes every part time full day days daily month months three two one
them they its new all any look looks along while through understanding excellent ideal ideally minimum least etc field apply applicants
`.split(/\s+/).filter(Boolean));

const STRUCTURE_CHECKS = [
  { id: 'contact', label: 'Contact details', test: (text) => /@/.test(text) || /(\+?\d[\d\s()-]{8,})/.test(text) },
  { id: 'summary', label: 'Summary or objective', test: (text) => /summary|objective|profile|about me/i.test(text) },
  { id: 'experience', label: 'Experience section', test: (text) => /experience|employment|work history|internship|intern\b/i.test(text) },
  { id: 'education', label: 'Education section', test: (text) => /education|university|college|bachelor|master|b\.?\s?tech|degree/i.test(text) },
  { id: 'skills', label: 'Skills section', test: (text) => /\bskills\b|technical skills|competencies/i.test(text) },
  { id: 'projects', label: 'Projects section', test: (text) => /\bprojects?\b/i.test(text) },
];

const ROLE_WORDS = [
  'intern', 'internship', 'engineer', 'developer', 'analyst', 'designer', 'manager',
  'consultant', 'researcher', 'administrator', 'scientist', 'specialist', 'coordinator',
];

function clamp(value) {
  return Math.max(0, Math.min(100, Math.round(value)));
}

function labelFor(score) {
  if (score >= 80) return 'Strong estimated match';
  if (score >= 60) return 'Moderate estimated match';
  if (score >= 40) return 'Partial estimated match';
  return 'Low estimated match';
}

function containsTerm(text, term) {
  const escaped = term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return new RegExp(`(?<![A-Za-z0-9])${escaped}(?![A-Za-z0-9+#])`, 'i').test(text);
}

function extractKeywords(jobDescription, skillsInJob) {
  const skillWords = new Set(
    skillsInJob.flatMap((skill) => skill.toLowerCase().split(/[^a-z0-9+#]+/)).filter((word) => word.length > 2)
  );
  const words = jobDescription.toLowerCase().match(/[a-z][a-z0-9+#]{3,}/g) || [];
  const frequency = new Map();

  words.forEach((word) => {
    if (STOPWORDS.has(word) || skillWords.has(word)) return;
    frequency.set(word, (frequency.get(word) || 0) + 1);
  });

  return [...frequency.entries()]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, 20)
    .map(([word]) => word);
}

// Very small stemmer so "developing", "developed" and "develops" all count as "develop".
function stem(word) {
  return word.toLowerCase().replace(/(ing|ed|es|s)$/, '');
}

function buildStemSet(text) {
  const words = String(text).toLowerCase().match(/[a-z][a-z0-9+#]{2,}/g) || [];
  return new Set(words.map(stem));
}

function extractYears(text) {
  const explicit = [...text.matchAll(/(\d+)\s*\+?\s*(?:years|yrs)/gi)].map((match) => Number(match[1]));
  const ranges = [...text.matchAll(/\b(20\d{2}|19\d{2})\s*[-–]\s*(20\d{2}|19\d{2}|present|current)\b/gi)];
  const now = new Date().getFullYear();
  ranges.forEach((match) => {
    const start = Number(match[1]);
    // A range that ends in the future (an expected graduation year) only counts up to today.
    const end = /present|current/i.test(match[2]) ? now : Math.min(now, Number(match[2]));
    if (end >= start) explicit.push(end - start);
  });
  return explicit.length ? Math.max(...explicit) : 0;
}

function scoreExperience(resumeText, jobDescription) {
  const notes = [];
  let earned = 0;
  const checks = 3;

  const jobWantsDegree = /bachelor|master|degree|b\.?\s?tech|m\.?\s?tech|ph\.?\s?d|graduation|graduate/i.test(jobDescription);
  const resumeHasDegree = /bachelor|master|degree|b\.?\s?tech|m\.?\s?tech|ph\.?\s?d|university|college|bca|mca/i.test(resumeText);
  if (!jobWantsDegree) {
    earned += 1;
    notes.push('The job description does not ask for a specific degree, so education does not reduce this part.');
  } else if (resumeHasDegree) {
    earned += 1;
    notes.push('A degree or college education appears in the resume, and the job asks for one.');
  } else {
    earned += 0.2;
    notes.push('The job asks for a degree, but no degree or college line was detected in the resume.');
  }

  const yearsAsked = jobDescription.match(/(\d+)\s*\+?\s*(?:years|yrs)/i);
  const resumeYears = extractYears(resumeText);
  if (!yearsAsked) {
    const hasExperience = /experience|intern|project/i.test(resumeText);
    earned += hasExperience ? 1 : 0.35;
    notes.push(hasExperience
      ? 'The job does not demand a year count. Experience, internship, or project wording was found in the resume.'
      : 'The job does not demand a year count, and little experience wording was found.');
  } else {
    const requiredYears = Number(yearsAsked[1]);
    if (resumeYears >= requiredYears) {
      earned += 1;
      notes.push(`The resume shows about ${resumeYears} year(s). The job asks for ${requiredYears}.`);
    } else if (resumeYears > 0) {
      earned += Math.max(0.35, resumeYears / requiredYears);
      notes.push(`The resume shows about ${resumeYears} year(s). The job asks for ${requiredYears}.`);
    } else {
      earned += 0.15;
      notes.push(`The job asks for ${requiredYears} year(s), but no year count or date range was detected.`);
    }
  }

  const roles = ROLE_WORDS.filter((role) => containsTerm(jobDescription, role));
  if (!roles.length) {
    earned += 0.75;
    notes.push('No specific role title from the built-in list was detected in the job description.');
  } else {
    const hit = roles.filter((role) => containsTerm(resumeText, role)).length / roles.length;
    earned += hit;
    notes.push(`Role words checked: ${roles.join(', ')}.`);
  }

  return {
    score: clamp((earned / checks) * 100),
    notes,
  };
}

function scoreStructure(resumeText) {
  const checks = STRUCTURE_CHECKS.map((check) => ({
    id: check.id,
    label: check.label,
    present: check.test(resumeText),
  }));
  const present = checks.filter((check) => check.present).length;
  return {
    score: clamp((present / checks.length) * 100),
    checks,
  };
}

function scoreResume(resumeText, jobDescription, meta = {}) {
  const skillsInJob = findSkills(jobDescription);
  const skillsInResume = findSkills(resumeText);
  const matchedSkills = skillsInJob.filter((skill) => skillsInResume.includes(skill));
  const missingSkills = skillsInJob.filter((skill) => !skillsInResume.includes(skill));

  const keywords = extractKeywords(jobDescription, skillsInJob);
  const resumeStems = buildStemSet(resumeText);
  const matchedKeywords = keywords.filter((keyword) => resumeStems.has(stem(keyword)));
  const missingKeywords = keywords.filter((keyword) => !matchedKeywords.includes(keyword));
  const keywordScore = keywords.length ? clamp((matchedKeywords.length / keywords.length) * 100) : 0;

  let skillScore = 0;
  let skillSource = 'dictionary';
  if (skillsInJob.length) {
    skillScore = clamp((matchedSkills.length / skillsInJob.length) * 100);
  } else {
    skillScore = keywordScore;
    skillSource = 'keyword-fallback';
  }

  const experience = scoreExperience(resumeText, jobDescription);
  const structure = scoreStructure(resumeText);

  const compatibilityScore = clamp(
    skillScore * COMPATIBILITY_WEIGHTS.skill
    + keywordScore * COMPATIBILITY_WEIGHTS.keyword
    + experience.score * COMPATIBILITY_WEIGHTS.experience
    + structure.score * COMPATIBILITY_WEIGHTS.structure
  );

  // Which matched skills are proven in a project or experience line?
  const skillEvidence = buildSkillEvidence(resumeText, matchedSkills);

  // The ATS score is the weighted share of ATS rules satisfied (services/atsRules.js).
  const atsAudit = runAtsAudit(resumeText, {
    meta,
    jobTitle: meta.jobTitle,
    matchedSkills,
    missingSkills,
    skillSource,
    keywordsMatched: matchedKeywords.length,
    keywordsConsidered: keywords.length,
    skillEvidence,
    experienceScore: experience.score,
  });
  const atsScore = clamp(atsAudit.score);

  // Where to add, move or rewrite things (services/placementService.js).
  const placementSuggestions = buildPlacementSuggestions(resumeText, { matchedSkills, missingSkills, skillEvidence });

  return {
    atsScore,
    atsAudit,
    placementSuggestions,
    skillEvidence,
    compatibilityScore,
    skillMatchPercentage: skillScore,
    atsLabel: labelFor(atsScore),
    compatibilityLabel: labelFor(compatibilityScore),
    disclaimer: DISCLAIMER,
    matchedSkills,
    missingSkills,
    matchedKeywords,
    missingKeywords,
    scoreBreakdown: {
      skillMatch: skillScore,
      keywordRelevance: keywordScore,
      experienceRelevance: experience.score,
      structure: structure.score,
    },
    structureChecks: structure.checks,
    weightsUsed: {
      compatibility: COMPATIBILITY_WEIGHTS,
      ats: ATS_CATEGORY_WEIGHTS,
    },
    evidence: {
      skillsInJob: skillsInJob.length,
      skillsMatched: matchedSkills.length,
      keywordsConsidered: keywords.length,
      keywordsMatched: matchedKeywords.length,
      skillSource,
      experienceNotes: experience.notes,
    },
  };
}

/**
 * Plain-language strengths and weaknesses built only from the numbers above.
 * They are shown when Gemini is unavailable, so the report is never empty.
 */
function buildRuleFeedback(scored) {
  const strengths = [];
  const weaknesses = [];
  const { matchedSkills, missingSkills, structureChecks, scoreBreakdown, evidence } = scored;
  const totalSkills = matchedSkills.length + missingSkills.length;

  if (totalSkills && matchedSkills.length) {
    strengths.push(`Your resume shows ${matchedSkills.length} of the ${totalSkills} skills found in the job description: ${matchedSkills.slice(0, 6).join(', ')}.`);
  }
  if (scoreBreakdown.keywordRelevance >= 60) {
    strengths.push(`Your wording overlaps well with the posting (${evidence.keywordsMatched} of ${evidence.keywordsConsidered} frequent job terms appear in your resume).`);
  }
  const presentSections = structureChecks.filter((check) => check.present);
  if (presentSections.length >= 5) {
    strengths.push('Your resume has the standard sections that screening software looks for.');
  }
  if (scoreBreakdown.experienceRelevance >= 75) {
    strengths.push('Your education and experience wording lines up with what the job asks for.');
  }

  if (missingSkills.length) {
    weaknesses.push(`${missingSkills.length} skill(s) from the job description were not found in your resume: ${missingSkills.slice(0, 6).join(', ')}.`);
  }
  if (evidence.keywordsConsidered && scoreBreakdown.keywordRelevance < 40) {
    weaknesses.push('Few of the frequent terms in the job description appear in your resume. Where it is true, describe your work in the language the posting uses.');
  }
  structureChecks.filter((check) => !check.present).forEach((check) => {
    weaknesses.push(`No "${check.label}" was detected. Add a clearly headed section if you have this information.`);
  });
  if (scoreBreakdown.experienceRelevance < 50) {
    weaknesses.push('The experience or education the job asks for was not clearly detected in your resume.');
  }

  // Add what the ATS rule audit found: notable passes as pros, failures as cons.
  const auditRules = (scored.atsAudit?.categories || []).flatMap((category) => category.rules);
  const byId = Object.fromEntries(auditRules.map((item) => [item.id, item]));
  ['verbs', 'numbers', 'layout', 'dates'].forEach((id) => {
    if (byId[id]?.status === 'pass') strengths.push(byId[id].detail);
  });
  auditRules
    .filter((item) => item.status === 'fail' && !['skills', 'keywords'].includes(item.id) && !item.id.startsWith('section-'))
    .forEach((item) => weaknesses.push(`${item.detail} ${item.fix}`));
  auditRules
    .filter((item) => item.status === 'warn' && ['numbers', 'verbs', 'weak-phrases', 'pronouns', 'layout', 'symbols'].includes(item.id))
    .forEach((item) => weaknesses.push(`${item.detail} ${item.fix}`));

  return { strengths: strengths.slice(0, 6), weaknesses: weaknesses.slice(0, 8) };
}

const SKILLS_HEADING = /^(technical |key |core |professional |relevant )?(skills|competencies|technologies|tech stack|tools)\b/i;
const SUMMARY_HEADING = /^(professional |career )?(summary|objective|profile|about)\b/i;
const OTHER_HEADING = /^(education|academic|projects?|personal projects|experience|work|employment|professional experience|internships?|certifications?|achievements?|awards|publications|positions?|training|courses?|activities|volunteer|leadership)\b/i;

/**
 * Skill Evidence Check.
 *
 * A keyword matcher (and many real screening tools) treats "Docker" in a
 * skills list the same as "Deployed 3 services with Docker". A recruiter does not.
 * For every matched skill this finds whether it is only LISTED (appears only in
 * the skills or summary section) or DEMONSTRATED (used in a project, experience
 * or other line), and keeps the line that proves it.
 *
 * It does not change the scores. It tells the candidate which true skills
 * still need proof on the page.
 */
function buildSkillEvidence(resumeText, matchedSkills) {
  const wanted = new Set(matchedSkills);
  const proof = new Map();
  let section = 'body';

  String(resumeText).split('\n').slice(0, 3000).forEach((rawLine) => {
    const line = rawLine.replace(/^[\s•●▪■◦*\-–·]+/, '').trim();
    if (line.length < 2) return;

    // A short line that starts with a known heading word switches section.
    const looksLikeHeading = line.length <= 40 || /^[^:]{2,30}:/.test(line);
    if (looksLikeHeading) {
      if (SKILLS_HEADING.test(line)) section = 'skills';
      else if (SUMMARY_HEADING.test(line)) section = 'summary';
      else if (OTHER_HEADING.test(line)) section = 'body';
    }
    if (section !== 'body') return;

    findSkills(line).forEach((skill) => {
      if (wanted.has(skill) && !proof.has(skill)) {
        proof.set(skill, line.length > 180 ? `${line.slice(0, 177)}...` : line);
      }
    });
  });

  return matchedSkills.map((skill) => ({
    skill,
    status: proof.has(skill) ? 'demonstrated' : 'listed',
    snippet: proof.get(skill) || '',
  }));
}

function resolveJobTitle(jobDescription, providedTitle) {
  const given = String(providedTitle || '').trim();
  if (given) return given.slice(0, 120);

  const labeled = jobDescription.match(/job title\s*[:\-]\s*(.+)/i);
  if (labeled) return labeled[1].split('\n')[0].trim().slice(0, 120);

  const firstLine = jobDescription
    .split('\n')
    .map((line) => line.trim())
    .find((line) => line.length > 3 && line.length < 90);

  return firstLine || 'Untitled role';
}

module.exports = {
  scoreResume,
  buildRuleFeedback,
  buildSkillEvidence,
  resolveJobTitle,
};
