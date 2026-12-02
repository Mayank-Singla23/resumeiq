/**
 * ATS RULE AUDIT
 *
 * No company publishes the exact scoring formula of its Applicant Tracking
 * System, and every product (Workday, Greenhouse, Lever, Taleo, iCIMS...)
 * behaves differently. What IS well documented is how these systems work:
 *
 *   1. PARSE   - they convert the file to plain text and try to find your
 *                contact details, sections, job titles and dates.
 *   2. MATCH   - recruiters search and filter by skills, keywords and titles.
 *   3. READ    - a person finally reads what the parser produced.
 *
 * So instead of inventing one number, this file checks a resume against a
 * list of concrete rules that follow from those three steps. Every rule
 * reports pass / warn / fail, what was found, and how to fix it. The
 * "Estimated ATS score" is simply the weighted share of rules satisfied.
 *
 * Each rule: { id, label, status, score (0 to 1), weight, detail, fix, kind }
 *   kind 'add'     -> something is missing and should be added
 *   kind 'improve' -> something exists and should be improved
 */
const { ATS_CATEGORY_WEIGHTS } = require('../config/scoringWeights');

// The lookbehind and the {1,64} limit matter: without them, a long run of
// letters with no "@" makes this pattern re-scan the text from every
// position, which can freeze the server for a minute on a crafted file.
const EMAIL = /(?<![A-Za-z0-9._%+-])[A-Za-z0-9._%+-]{1,64}@[A-Za-z0-9.-]{1,255}\.[A-Za-z]{2,}/;
const PHONE = /(\+?\d[\d\s().-]{8,}\d)/;
const LINK = /(linkedin\.com\/[\w/-]+|github\.com\/[\w-]+|https?:\/\/\S+)/i;

const SECTION_HEADINGS = {
  experience: /^(work |professional |relevant |industry )?(experience|employment( history)?|work history|internships?)$/i,
  education: /^(education|academic (background|qualifications?|details)|educational qualifications?|qualifications?)$/i,
  skills: /^(technical |key |core |professional )?(skills|competencies|technologies|skills (&|and) \w+( \w+)?)$/i,
  // Also accepts two-word forms such as "Summary Profile" or "Profile Summary".
  summary: /^(professional |career |executive |personal )?(summary|objective|profile|about me)( (summary|profile|statement|objective))?$/i,
  projects: /^(academic |personal |key |major |notable )?projects?$/i,
};
// Looser check: does the topic appear anywhere at all, even without a clean heading?
const SECTION_MENTIONS = {
  experience: /experience|employment|work history|internship/i,
  education: /education|university|college|bachelor|master|b\.?\s?tech|degree/i,
  skills: /\bskills\b|competencies/i,
  summary: /summary|objective|profile|about me/i,
  projects: /\bprojects?\b/i,
};

const ACTION_VERBS = [
  'achieved', 'analyzed', 'architected', 'automated', 'built', 'collaborated', 'conducted', 'configured',
  'coordinated', 'created', 'delivered', 'deployed', 'designed', 'developed', 'engineered', 'implemented',
  'improved', 'increased', 'integrated', 'launched', 'led', 'maintained', 'managed', 'mentored', 'migrated',
  'optimized', 'organized', 'presented', 'published', 'reduced', 'refactored', 'researched', 'resolved',
  'streamlined', 'tested', 'trained', 'wrote',
];
const WEAK_PHRASES = [
  'responsible for', 'worked on', 'helped with', 'duties included', 'assisted with', 'involved in',
  'exposure to', 'familiar with',
];
const MONTH_DATE = /\b(jan|feb|mar|apr|may|jun|jul|aug|sep|sept|oct|nov|dec)[a-z]*\.?,?\s+(19|20)\d{2}\b/i;
const NUMERIC_DATE = /\b(0?[1-9]|1[0-2])[/-](19|20)\d{2}\b/;
const YEAR_RANGE = /\b(19|20)\d{2}\s*[-–—to]+\s*((19|20)\d{2}|present|current|now)\b/i;

function rule(id, label, weight, score, { detail, fix = '', kind = null, passAt = 0.99, warnAt = 0.4 }) {
  const bounded = Math.max(0, Math.min(1, score));
  const status = bounded >= passAt ? 'pass' : bounded >= warnAt ? 'warn' : 'fail';
  return { id, label, weight, score: Number(bounded.toFixed(2)), status, detail, fix: status === 'pass' ? '' : fix, kind };
}

function cleanLines(text) {
  return String(text).split('\n').map((line) => line.replace(/^[\s•●▪■◦*\-–·]+/, '').trim()).filter(Boolean);
}

function findHeading(lines, pattern) {
  return lines.some((line) => {
    if (line.length > 45) return false;
    const bare = line.replace(/[\s:|_-]+$/, '');
    // Also accept "Skills: Java, Python" where the heading shares its line with content.
    return pattern.test(bare) || pattern.test(line.split(':')[0].trim());
  });
}

function stem(word) {
  return word.toLowerCase().replace(/(ing|ed|es|s)$/, '');
}

/* ------------------------------------------------------------------ */
/* 1. Parsing: can software read the file?                             */
/* ------------------------------------------------------------------ */
function parsingRules(text, meta) {
  const rules = [];
  const words = text.split(/\s+/).filter(Boolean).length;
  const chars = text.length;

  rules.push(rule('text', 'Text can be extracted', 4, chars >= 400 ? 1 : chars >= 150 ? 0.5 : 0, {
    detail: `${chars.toLocaleString('en-IN')} characters of text were read from the file.`,
    fix: 'Very little text could be read. The resume may be a scanned image. Export it from Word or Google Docs as a text-based PDF or DOCX.',
    kind: 'improve',
  }));

  if (meta.pages) {
    const perPage = Math.round(chars / meta.pages);
    rules.push(rule('density', 'Enough real text on each page', 2, perPage >= 900 ? 1 : perPage >= 500 ? 0.5 : 0, {
      detail: `About ${perPage.toLocaleString('en-IN')} characters per page across ${meta.pages} page(s).`,
      fix: 'Little text was found per page. Text inside images, graphics or text boxes is often invisible to screening software. Put all content in normal text.',
      kind: 'improve',
    }));
  }

  const oddCharacters = (text.match(/[-�]/g) || []).length;
  rules.push(rule('symbols', 'No unreadable symbols', 2, oddCharacters === 0 ? 1 : oddCharacters <= 5 ? 0.5 : 0, {
    detail: oddCharacters === 0 ? 'No broken or icon-font characters were found.' : `${oddCharacters} character(s) could not be read as text.`,
    fix: 'Icons for phone, email or links (icon fonts) turn into unreadable symbols when parsed. Replace them with plain words such as "Phone:" and "Email:".',
    kind: 'improve',
  }));

  const hasEmail = EMAIL.test(text);
  rules.push(rule('email', 'Email address found', 3, hasEmail ? 1 : 0, {
    detail: hasEmail ? 'An email address was detected.' : 'No email address was detected.',
    fix: 'Add your email address as plain text near the top of the resume.',
    kind: 'add',
  }));

  const hasPhone = PHONE.test(text);
  rules.push(rule('phone', 'Phone number found', 2, hasPhone ? 1 : 0, {
    detail: hasPhone ? 'A phone number was detected.' : 'No phone number was detected.',
    fix: 'Add a phone number with country code, as plain text near the top.',
    kind: 'add',
  }));

  const hasLink = LINK.test(text);
  rules.push(rule('link', 'LinkedIn, GitHub or portfolio link', 1, hasLink ? 1 : 0.4, {
    detail: hasLink ? 'A profile or portfolio link was detected.' : 'No LinkedIn, GitHub or portfolio link was detected.',
    fix: 'Add your LinkedIn or GitHub address as text (for example linkedin.com/in/yourname), not as a hidden hyperlink.',
    kind: 'add',
  }));

  if (hasEmail) {
    const position = text.search(EMAIL);
    const nearTop = position < Math.max(700, chars * 0.2);
    rules.push(rule('contact-top', 'Contact details are at the top of the body', 2, nearTop ? 1 : 0.4, {
      detail: nearTop ? 'Your contact details appear at the start of the document.' : 'Your email first appears far down the document.',
      fix: 'Put your name and contact details in the first lines of the page body. Many systems skip page headers and footers.',
      kind: 'improve',
    }));
  }

  const tooLong = (meta.pages && meta.pages > 2) || words > 1100;
  const tooShort = words < 200;
  rules.push(rule('length', 'Sensible length', 2, tooLong || tooShort ? 0.5 : 1, {
    detail: `${words} words${meta.pages ? ` on ${meta.pages} page(s)` : ''}.`,
    fix: tooShort
      ? 'The resume is very short. Add detail about your projects, internships and results.'
      : 'The resume is long. For a student or early-career role, aim for one page, two at most.',
    kind: 'improve',
  }));

  const rawLines = text.split('\n').filter((line) => line.trim());
  const gappedLines = rawLines.filter((line) => /\S\s{4,}\S/.test(line.trim())).length;
  const gapShare = rawLines.length ? gappedLines / rawLines.length : 0;
  rules.push(rule('layout', 'Simple single-column layout', 2, gapShare < 0.15 ? 1 : gapShare < 0.35 ? 0.5 : 0, {
    detail: gapShare < 0.15
      ? 'The text reads in a clean top-to-bottom order.'
      : `${gappedLines} line(s) contain wide gaps, which usually means columns or tables.`,
    fix: 'Columns and tables can be read in the wrong order by parsers. Use one column, with each item on its own line.',
    kind: 'improve',
  }));

  return rules;
}

/* ------------------------------------------------------------------ */
/* 2. Structure: are the standard sections and dates there?            */
/* ------------------------------------------------------------------ */
function structureRules(text) {
  const lines = cleanLines(text);
  const rules = [];
  const sections = [
    ['experience', 'Experience section with a standard heading', 3, true, 'Experience', 'Add an "Experience" section for jobs and internships. If you have none yet, your Projects section carries this weight.'],
    ['education', 'Education section with a standard heading', 3, true, 'Education', 'Add an "Education" section with your degree, institution and years.'],
    ['skills', 'Skills section with a standard heading', 3, true, 'Skills', 'Add a "Skills" section that lists your technical skills as plain text.'],
    ['summary', 'Summary or objective', 1.5, false, 'Summary', 'Add a 2 to 3 line "Summary" at the top that states who you are and what role you want.'],
    ['projects', 'Projects section', 1.5, false, 'Projects', 'Add a "Projects" section. For students this is the best place to show skills in use.'],
  ];

  sections.forEach(([id, label, weight, required, heading, fix]) => {
    const hasHeading = findHeading(lines, SECTION_HEADINGS[id]);
    const mentioned = SECTION_MENTIONS[id].test(text);
    const score = hasHeading ? 1 : mentioned ? 0.5 : required ? 0 : 0.3;
    rules.push(rule(`section-${id}`, label, weight, score, {
      detail: hasHeading
        ? `A "${heading}" heading was found.`
        : mentioned
          ? `The topic is mentioned, but no clear "${heading}" heading on its own line was found.`
          : `No "${heading}" section was found.`,
      fix: hasHeading ? '' : mentioned
        ? `Use the plain heading "${heading}" on its own line. Creative headings are often not recognised.`
        : fix,
      kind: mentioned ? 'improve' : 'add',
    }));
  });

  const hasMonth = MONTH_DATE.test(text);
  const hasNumeric = NUMERIC_DATE.test(text);
  const hasRange = YEAR_RANGE.test(text);
  const anyDate = hasMonth || hasNumeric || hasRange;
  const mixed = hasMonth && hasNumeric;
  rules.push(rule('dates', 'Dates are present and consistent', 2, !anyDate ? 0.2 : mixed ? 0.5 : 1, {
    detail: !anyDate
      ? 'No dates were found for education or experience.'
      : mixed
        ? 'Dates are written in more than one format (for example "Jan 2024" and "01/2024").'
        : 'Dates were found in a consistent format.',
    fix: !anyDate
      ? 'Add start and end dates to each education and experience entry, for example "Jun 2024 - Aug 2024".'
      : 'Use one date format everywhere, for example "Jun 2024 - Aug 2024".',
    kind: anyDate ? 'improve' : 'add',
  }));

  return rules;
}

/* ------------------------------------------------------------------ */
/* 3. Job match: what a recruiter's search would find                  */
/* ------------------------------------------------------------------ */
function matchRules(text, ctx) {
  const rules = [];
  const { matchedSkills, missingSkills, skillSource, keywordsMatched, keywordsConsidered, skillEvidence, experienceScore, jobTitle } = ctx;
  const totalSkills = matchedSkills.length + missingSkills.length;

  if (skillSource === 'dictionary' && totalSkills) {
    rules.push(rule('skills', 'Required skills appear in the resume', 5, matchedSkills.length / totalSkills, {
      detail: `${matchedSkills.length} of ${totalSkills} skills from the job description were found.`,
      fix: `Not found: ${missingSkills.slice(0, 8).join(', ')}. Add a skill only if you really have it. Otherwise learn it first.`,
      kind: 'add',
      passAt: 0.75,
    }));
  }

  if (keywordsConsidered) {
    rules.push(rule('keywords', 'Wording matches the job description', 2, keywordsMatched / keywordsConsidered, {
      detail: `${keywordsMatched} of the ${keywordsConsidered} most frequent terms in the posting appear in your resume.`,
      fix: 'Where it is true, describe your work with the same words the posting uses.',
      kind: 'improve',
      passAt: 0.6,
      warnAt: 0.3,
    }));
  }

  const titleWords = String(jobTitle || '')
    .replace(/\(.*?\)/g, ' ')
    .toLowerCase()
    .split(/[^a-z0-9+#.]+/)
    .filter((word) => word.length >= 3 && !['senior', 'junior', 'entry', 'level', 'lead', 'the', 'and', 'for', 'untitled', 'role'].includes(word));
  if (titleWords.length) {
    const resumeStems = new Set((text.toLowerCase().match(/[a-z][a-z0-9+#.]{2,}/g) || []).map(stem));
    const found = titleWords.filter((word) => resumeStems.has(stem(word)));
    rules.push(rule('title', 'Job title words appear in the resume', 2, found.length / titleWords.length, {
      detail: `${found.length} of ${titleWords.length} words from the job title ("${titleWords.join(' ')}") appear in your resume.`,
      fix: 'Recruiters often search by job title. If it is accurate, use the target title in your summary, for example "seeking a ... role".',
      kind: 'improve',
      warnAt: 0.5,
    }));
  }

  if (skillEvidence.length) {
    const demonstrated = skillEvidence.filter((item) => item.status === 'demonstrated').length;
    const listed = skillEvidence.filter((item) => item.status !== 'demonstrated').map((item) => item.skill);
    rules.push(rule('context', 'Skills are shown in use, not only listed', 1.5, demonstrated / skillEvidence.length, {
      detail: `${demonstrated} of ${skillEvidence.length} matched skills appear in a project or experience line.`,
      fix: `Only listed: ${listed.slice(0, 6).join(', ')}. Mention each one in the project or job where you really used it.`,
      kind: 'improve',
      passAt: 0.8,
    }));
  }

  rules.push(rule('requirements', 'Education and experience requirements', 1.5, experienceScore / 100, {
    detail: `Degree, years and role wording match the posting at ${experienceScore}%.`,
    fix: 'Make your degree, graduation year and any internship titles easy to find, using the wording of the posting where accurate.',
    kind: 'improve',
    passAt: 0.75,
  }));

  return rules;
}

/* ------------------------------------------------------------------ */
/* 4. Content quality: what the human reader sees                      */
/* ------------------------------------------------------------------ */
function contentRules(text) {
  const rules = [];
  const lower = text.toLowerCase();

  const verbs = ACTION_VERBS.filter((verb) => new RegExp(`\\b${verb}\\b`).test(lower));
  rules.push(rule('verbs', 'Bullets start with action verbs', 3, verbs.length >= 5 ? 1 : verbs.length >= 2 ? 0.5 : 0, {
    detail: verbs.length ? `${verbs.length} action verb(s) found: ${verbs.slice(0, 8).join(', ')}.` : 'No strong action verbs were found.',
    fix: 'Start each bullet with a verb such as built, designed, implemented, improved, reduced or led.',
    kind: 'improve',
  }));

  // Lines that contain a number after removing years, phone numbers and emails.
  const measured = cleanLines(text).filter((line) => {
    const stripped = line.replace(EMAIL, ' ').replace(/(\+?\d[\d\s().-]{8,}\d)/g, ' ').replace(/\b(19|20)\d{2}\b/g, ' ');
    return /\d/.test(stripped);
  });
  rules.push(rule('numbers', 'Results are backed by numbers', 3, measured.length >= 3 ? 1 : measured.length >= 1 ? 0.5 : 0, {
    detail: measured.length ? `${measured.length} line(s) contain a number or measurement.` : 'No measurable results were found.',
    fix: 'Add real numbers where you have them: users, percentage improved, time saved, team size, marks or rank. Never invent a figure.',
    kind: 'add',
  }));

  const weak = WEAK_PHRASES.filter((phrase) => lower.includes(phrase));
  rules.push(rule('weak-phrases', 'No vague phrases', 2, weak.length === 0 ? 1 : weak.length <= 2 ? 0.5 : 0, {
    detail: weak.length ? `Vague phrases found: ${weak.map((phrase) => `"${phrase}"`).join(', ')}.` : 'No vague phrases such as "responsible for" were found.',
    fix: 'Replace vague phrases with what you actually did. "Responsible for testing" becomes "Wrote 40 unit tests for the payment module".',
    kind: 'improve',
  }));

  const pronouns = (text.match(/\b(I|I'm|I've)\b|\b[Mm]y\b/g) || []).length;
  rules.push(rule('pronouns', 'No first-person pronouns', 1, pronouns === 0 ? 1 : pronouns <= 2 ? 0.5 : 0, {
    detail: pronouns ? `"I" or "my" appears ${pronouns} time(s).` : 'No "I" or "my" found.',
    fix: 'Resumes are written without "I" and "my". Write "Built a ..." in place of "I built a ...".',
    kind: 'improve',
  }));

  return rules;
}

const CATEGORY_INFO = [
  { id: 'parsing', label: 'Readable by software', description: 'Can a parser turn the file into clean text and find your details?' },
  { id: 'structure', label: 'Standard structure', description: 'Are the sections and dates where a parser expects them?' },
  { id: 'match', label: 'Match with this job', description: 'Would a recruiter searching for this role find your resume?' },
  { id: 'content', label: 'Content quality', description: 'Is the writing specific, active and measurable?' },
];

function runAtsAudit(resumeText, ctx) {
  const text = String(resumeText || '');
  const meta = ctx.meta || {};
  const groups = {
    parsing: parsingRules(text, meta),
    structure: structureRules(text),
    match: matchRules(text, ctx),
    content: contentRules(text),
  };

  const categories = CATEGORY_INFO.map((info) => {
    const rules = groups[info.id];
    const totalWeight = rules.reduce((sum, item) => sum + item.weight, 0) || 1;
    const earned = rules.reduce((sum, item) => sum + item.weight * item.score, 0);
    return {
      ...info,
      weight: ATS_CATEGORY_WEIGHTS[info.id],
      score: Math.round((earned / totalWeight) * 100),
      rules,
    };
  });

  const score = Math.round(categories.reduce((sum, category) => sum + category.score * category.weight, 0));
  const all = categories.flatMap((category) => category.rules);
  return {
    score,
    categories,
    counts: {
      pass: all.filter((item) => item.status === 'pass').length,
      warn: all.filter((item) => item.status === 'warn').length,
      fail: all.filter((item) => item.status === 'fail').length,
      total: all.length,
    },
  };
}

module.exports = { runAtsAudit, SECTION_HEADINGS };
