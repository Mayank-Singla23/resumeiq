/**
 * PLACEMENT GUIDE
 *
 * Most tools say WHAT is wrong. This says WHERE to make each change:
 * "add a Summary right after your contact details", "move Skills above
 * Projects", "add React next to JavaScript in your Skills section".
 *
 * Everything here is rule-based and works without AI.
 * Each suggestion: { action, title, where, why }
 *   action: 'add' | 'move' | 'rewrite'
 */
const { findSkills, skillGroup } = require('./skillDictionary');
const { SECTION_HEADINGS } = require('./atsRules');

const LABELS = { summary: 'Summary', skills: 'Skills', projects: 'Projects', experience: 'Experience', education: 'Education' };

// Finds each standard section and the line it starts on, in page order.
function findSections(text) {
  const lines = String(text).split('\n').map((line) => line.replace(/^[\s•●▪■◦*\-–·]+/, '').trim());
  const found = [];
  lines.forEach((line, index) => {
    if (!line || line.length > 45) return;
    const bare = line.replace(/[\s:|_-]+$/, '');
    const beforeColon = line.split(':')[0].trim();
    Object.entries(SECTION_HEADINGS).forEach(([id, pattern]) => {
      if (found.some((section) => section.id === id)) return;
      if (pattern.test(bare) || pattern.test(beforeColon)) found.push({ id, line: index });
    });
  });
  return { lines, sections: found.sort((a, b) => a.line - b.line) };
}

function buildPlacementSuggestions(resumeText, { matchedSkills = [], missingSkills = [], skillEvidence = [] } = {}) {
  const suggestions = [];
  const { lines, sections } = findSections(resumeText);
  const order = sections.map((section) => section.id);
  const has = (id) => order.includes(id);
  const position = (id) => order.indexOf(id);
  const first = order[0];
  const nameOf = (id) => `"${LABELS[id]}"`;

  /* ---------- Sections: what to add and where ---------- */
  if (!has('summary')) {
    suggestions.push({
      action: 'add',
      title: 'Add a Summary section',
      where: first ? `Directly under your name and contact details, above ${nameOf(first)}.` : 'Directly under your name and contact details.',
      why: 'The top third of the page is read first. Two or three lines there should say who you are and what role you want.',
    });
  } else if (position('summary') > 0) {
    suggestions.push({
      action: 'move',
      title: 'Move your Summary to the top',
      where: `Directly under your contact details, above ${nameOf(first)}.`,
      why: 'A summary only helps if it is the first thing read.',
    });
  }

  if (!has('skills')) {
    suggestions.push({
      action: 'add',
      title: 'Add a Skills section',
      where: has('summary') ? 'Right after your Summary.' : 'Near the top, right after your contact details or Summary.',
      why: 'Recruiters search by skill. A clearly headed list makes sure each skill is found.',
    });
  } else {
    const blockers = ['projects', 'experience'].filter((id) => has(id) && position(id) < position('skills'));
    if (blockers.length) {
      const anchor = has('summary') && position('summary') < position(blockers[0]) ? 'after your Summary' : 'after your contact details';
      suggestions.push({
        action: 'move',
        title: 'Move Skills higher',
        where: `Place it ${anchor}, above ${nameOf(blockers[0])}. It is currently below ${blockers.map(nameOf).join(' and ')}.`,
        why: 'Your skills are the keywords of the resume. Put them where a reader and a search both see them early.',
      });
    }
  }

  if (!has('projects')) {
    suggestions.push({
      action: 'add',
      title: 'Add a Projects section',
      where: has('skills') ? 'Right after your Skills section.' : 'After your Summary or Skills.',
      why: 'For students and early-career candidates, projects are the best proof that you can use your skills.',
    });
  }

  if (has('experience') && has('projects') && position('projects') < position('experience')) {
    suggestions.push({
      action: 'move',
      title: 'Put Experience before Projects',
      where: `Move ${nameOf('experience')} above ${nameOf('projects')}.`,
      why: 'Internships and jobs carry more weight than personal projects, so they should be read first.',
    });
  }

  if (!has('education')) {
    suggestions.push({
      action: 'add',
      title: 'Add an Education section',
      where: 'After your Projects and Experience, or directly after the Summary if you are still studying.',
      why: 'Most postings filter on degree. Give the degree, institution and years on separate, clear lines.',
    });
  }

  /* ---------- Skills section: layout and what to add where ---------- */
  if (has('skills')) {
    const start = sections.find((section) => section.id === 'skills').line;
    const next = sections.find((section) => section.line > start);
    const block = lines.slice(start, next ? next.line : start + 12).filter(Boolean);
    const body = block.join('\n').replace(/^[^\n:]{0,30}(skills|competencies|technologies)[^\n:]*:?/i, '');
    const listed = findSkills(body);
    const labelledLines = block.filter((line) => /^[A-Za-z /&]{3,28}:\s*\S/.test(line)).length;

    if (listed.length >= 6 && labelledLines < 2) {
      const groups = {};
      listed.filter((skill) => skillGroup(skill) !== 'Soft skills').forEach((skill) => {
        (groups[skillGroup(skill)] ||= []).push(skill);
      });
      const example = Object.entries(groups).map(([group, skills]) => `${group}: ${skills.join(', ')}`).join('  |  ');
      suggestions.push({
        action: 'rewrite',
        title: 'Split your skills into labelled lines',
        where: `Inside your Skills section, replace the single list with one line per group. For example:  ${example}`,
        why: 'Grouped skills are faster to scan, and each label ("Languages", "Databases") is itself a keyword.',
      });
    }
  }

  const softMissing = missingSkills.filter((skill) => skillGroup(skill) === 'Soft skills');
  const hardMissing = missingSkills.filter((skill) => skillGroup(skill) !== 'Soft skills');

  // Missing technical skills: say exactly where each one goes once it is learned.
  const byGroup = {};
  hardMissing.forEach((skill) => { (byGroup[skillGroup(skill)] ||= []).push(skill); });
  Object.entries(byGroup).slice(0, 4).forEach(([group, skills]) => {
    const neighbours = matchedSkills.filter((skill) => skillGroup(skill) === group);
    suggestions.push({
      action: 'add',
      title: `Once you have learned ${skills.length > 1 ? 'them' : 'it'}, add ${skills.join(', ')}`,
      where: neighbours.length
        ? `In your Skills section, right after ${neighbours[neighbours.length - 1]} (same group: ${group}). Then name ${skills.length > 1 ? 'them' : 'it'} in the project where you used ${skills.length > 1 ? 'them' : 'it'}.`
        : `In your Skills section, on a new line labelled "${group}". Then name ${skills.length > 1 ? 'them' : 'it'} in the project where you used ${skills.length > 1 ? 'them' : 'it'}.`,
      why: 'The job description asks for this. Only add a skill you can explain in an interview.',
    });
  });

  if (softMissing.length) {
    suggestions.push({
      action: 'rewrite',
      title: `Show ${softMissing.join(', ').toLowerCase()} through a result`,
      where: 'In an Experience or Projects bullet, not in the Skills list. For example: "Presented the project to a panel of 3 faculty members".',
      why: 'Soft skills in a list prove nothing. One line that shows the skill in action is believed.',
    });
  }

  // Skills that are listed but never shown in use.
  const listedOnly = skillEvidence.filter((item) => item.status === 'listed').map((item) => item.skill);
  if (listedOnly.length) {
    suggestions.push({
      action: 'rewrite',
      title: `Show ${listedOnly.slice(0, 5).join(', ')} in use`,
      where: `In the Projects or Experience bullet where you really used ${listedOnly.length > 1 ? 'them' : 'it'}. For example, end the bullet with "... using ${listedOnly[0]}".`,
      why: 'A skill that appears only in the Skills list is weaker than one tied to something you built.',
    });
  }

  return suggestions.slice(0, 10);
}

module.exports = { buildPlacementSuggestions };
