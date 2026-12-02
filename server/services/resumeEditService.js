/**
 * ONE-CLICK RESUME EDITS
 *
 * Turns suggestions into changes that can be applied to the resume text
 * automatically: move a section, regroup the skills list, add a skill, add or
 * replace the summary, swap a line for a clearer version.
 *
 * Everything works on plain text and saves nothing. The browser sends the
 * current editor text, gets back the changed text, and the user decides
 * whether to save it.
 *
 * Honesty: an edit that adds something NOT already in the resume (a missing
 * skill) is marked needsConfirm. The site cannot know whether the candidate
 * really has that skill, so the user has to say so before it is added.
 */
const { findSkills, skillGroup } = require('./skillDictionary');
const { reflowParagraphs } = require('../utils/textLayout');
const { SECTION_HEADINGS } = require('./atsRules');

const STANDARD = ['summary', 'skills', 'projects', 'experience', 'education'];
const GROUP_ORDER = ['Languages', 'Frontend', 'Backend', 'Databases', 'Data and AI', 'Cloud and DevOps', 'Testing and tools', 'Concepts', 'Other'];
const OTHER_HEADING = /^(certifications?|achievements?|awards|publications|positions?( of responsibility)?|training|courses?|activities|volunteer(ing)?|leadership|languages|interests|hobbies|references|declaration|personal (details|information))\b[\s:]*$/i;

const stripBullet = (line) => line.replace(/^[\s•●▪■◦*\-–·]+/, '').trim();

// Which standard section does this line start, if any?
function standardId(line) {
  if (!line || line.length > 45) return null;
  const bare = line.replace(/[\s:|_-]+$/, '');
  const beforeColon = line.split(':')[0].trim();
  return STANDARD.find((id) => SECTION_HEADINGS[id].test(bare) || SECTION_HEADINGS[id].test(beforeColon)) || null;
}

function isOtherHeading(line) {
  if (!line || line.length > 45) return false;
  if (OTHER_HEADING.test(line)) return true;
  const letters = line.replace(/[^A-Za-z]/g, '');
  return letters.length >= 4 && line === line.toUpperCase() && !/[.@\d,|]/.test(line);
}

/**
 * Splits the resume into blocks: the header (name and contact details), then
 * one block per section. Each block keeps its own lines, so blocks can be
 * reordered without touching their content.
 */
const CONTACT = /[A-Za-z0-9._%+-]{1,64}@[A-Za-z0-9.-]{1,255}\.[A-Za-z]{2,}|\+?\d[\d\s().-]{8,}\d/;

function parseBlocks(text) {
  const blocks = [{ id: 'header', lines: [] }];
  const seen = new Set();
  String(text).replace(/\r\n?/g, '\n').split('\n').forEach((raw, index) => {
    const line = stripBullet(raw);
    const id = standardId(line);
    const current = blocks[blocks.length - 1];
    const headingOnly = current.id !== 'header' && current.lines.length === 1;

    if ((id || isOtherHeading(line)) && headingOnly) {
      // Two heading lines in a row with nothing between them are one heading
      // that the PDF split in two, such as "SUMMARY" + "PROFILE".
      current.lines[0] = `${current.lines[0].trim()} ${line}`;
    } else if (id && !seen.has(id)) {
      seen.add(id);
      blocks.push({ id, lines: [raw] });
    } else if (!id && blocks.length > 1 && isOtherHeading(line)) {
      blocks.push({ id: `other-${index}`, lines: [raw] });
    } else {
      current.lines.push(raw);
    }
  });
  return liftContactDetails(blocks);
}

/**
 * Some PDFs are read out of visual order: a section heading comes first and
 * the name and contact line land underneath it. If the top of the resume has
 * no contact details but the first section starts with them, those lines are
 * moved back above the heading, where they are on the real page.
 */
function liftContactDetails(blocks) {
  const header = blocks[0];
  const first = blocks[1];
  if (!first || header.lines.some((line) => CONTACT.test(line))) return blocks;

  const body = first.lines.slice(1);
  let lastContact = -1;
  body.slice(0, 6).forEach((line, index) => { if (CONTACT.test(line)) lastContact = index; });
  if (lastContact === -1) return blocks;

  header.lines.push(...body.slice(0, lastContact + 1));
  first.lines = [first.lines[0], ...body.slice(lastContact + 1)];
  return blocks;
}

// The resume text tidied up for editing and printing: the name and contact
// details back at the top, and sentences that the PDF broke across several
// short lines joined into paragraphs again.
function normaliseLayout(text) {
  const blocks = parseBlocks(text);
  const moved = blocks[0].lines.length && !String(text).trimStart().startsWith(blocks[0].lines[0].trim());
  return reflowParagraphs(moved ? joinBlocks(blocks) : String(text));
}

function joinBlocks(blocks) {
  return blocks
    .map((block) => block.lines.join('\n').replace(/\s+$/, ''))
    .filter((part) => part.trim())
    .join('\n\n');
}

function moveBlock(blocks, id, beforeId) {
  const moving = blocks.find((block) => block.id === id);
  const rest = blocks.filter((block) => block.id !== id);
  const target = rest.findIndex((block) => block.id === beforeId);
  if (!moving || target === -1) return blocks;
  rest.splice(target, 0, moving);
  return rest;
}

const label = (id) => id.charAt(0).toUpperCase() + id.slice(1);

// New headings copy the style already used in the resume (SKILLS or Skills).
function headingFor(blocks, word) {
  const headings = blocks.filter((block) => STANDARD.includes(block.id)).map((block) => stripBullet(block.lines[0]).split(':')[0]);
  const upper = headings.filter((heading) => heading === heading.toUpperCase()).length;
  return headings.length && upper >= headings.length / 2 ? word.toUpperCase() : word;
}

/** Reads the skills block: its heading text, and the lines that list skills. */
function readSkills(block) {
  const first = block.lines[0];
  const colon = first.indexOf(':');
  const inline = colon !== -1 && first.slice(colon + 1).trim();
  const heading = inline ? first.slice(0, colon).trim() : first.trim().replace(/[\s:]+$/, '');
  const body = [...(inline ? [first.slice(colon + 1).trim()] : []), ...block.lines.slice(1)].filter((line) => line.trim());
  const labelled = body.filter((line) => /^[\s•\-*]*[A-Za-z /&]{3,28}:\s*\S/.test(line));
  return { heading, body, labelled };
}

function splitItems(body) {
  return body
    .join('\n')
    .split(/[,|;\n•●▪·]+/)
    .map((item) => item.replace(/^[\s\-*]*[A-Za-z /&]{3,28}:\s*/, '').trim())
    .filter(Boolean);
}

/* ------------------------------------------------------------------ */
/* Suggestions for the current text                                    */
/* ------------------------------------------------------------------ */
function buildSuggestions(text, { missingSkills = [], listedOnlySkills = [], ai = {} } = {}) {
  const blocks = parseBlocks(text);
  const order = blocks.map((block) => block.id);
  const has = (id) => order.includes(id);
  const position = (id) => order.indexOf(id);
  const firstStandard = order.find((id) => STANDARD.includes(id));
  const list = [];
  const auto = (item) => list.push({ auto: true, needsConfirm: false, ...item });
  const manual = (item) => list.push({ auto: false, needsConfirm: false, ...item });

  /* --- Section order --- */
  if (has('summary') && firstStandard !== 'summary') {
    auto({
      id: 'move:summary-top', action: 'move', title: 'Move your Summary to the top',
      detail: `It will go directly under your contact details, above "${label(firstStandard)}".`,
      why: 'A summary only helps if it is the first thing read.',
    });
  }
  const aboveSkills = ['projects', 'experience'].filter((id) => has(id) && has('skills') && position(id) < position('skills'));
  if (aboveSkills.length) {
    auto({
      id: 'move:skills-up', action: 'move', title: 'Move Skills higher',
      detail: `It will go above "${label(aboveSkills[0])}".`,
      why: 'Skills are the keywords of the resume. A reader and a search should both see them early.',
    });
  }
  if (has('experience') && has('projects') && position('projects') < position('experience')) {
    auto({
      id: 'move:experience-before-projects', action: 'move', title: 'Put Experience before Projects',
      detail: 'The Experience section will move above Projects.',
      why: 'Internships and jobs carry more weight than personal projects.',
    });
  }

  /* --- Summary --- */
  const summaryText = String(ai.summarySuggestion || '').trim();
  if (summaryText) {
    auto({
      id: has('summary') ? 'summary:replace' : 'summary:add',
      action: has('summary') ? 'rewrite' : 'add',
      title: has('summary') ? 'Replace your summary with the suggested one' : 'Add the suggested summary',
      detail: summaryText,
      why: 'Written by AI from facts already in your resume. Read it and correct anything that is not accurate.',
    });
  } else if (!has('summary')) {
    manual({
      id: 'manual:summary', action: 'add', title: 'Add a Summary section',
      detail: 'Write 2 to 3 lines under your contact details saying who you are and what role you want.',
      why: 'Get AI feedback on this report and a ready summary will appear here with an Apply button.',
    });
  }

  /* --- Skills section --- */
  if (has('skills')) {
    const skills = readSkills(blocks[position('skills')]);
    const items = splitItems(skills.body);
    // Only offered for one plain list. Several lines usually means the skills
    // are already grouped in the candidate's own way, which should be left alone.
    if (items.length >= 6 && skills.labelled.length < 2 && skills.body.length === 1) {
      auto({
        id: 'skills:group', action: 'rewrite', title: 'Split your skills into labelled lines',
        detail: 'Your skills will be regrouped as Languages, Frontend, Backend, Databases and so on. Nothing is added or removed.',
        why: 'Grouped skills are faster to scan, and each label is itself a keyword.',
      });
    }
    missingSkills.filter((skill) => skillGroup(skill) !== 'Soft skills').slice(0, 10).forEach((skill) => {
      list.push({
        id: `skill:${skill}`, action: 'add', auto: true, needsConfirm: true,
        title: `Add ${skill} to your Skills`,
        detail: `"${skill}" will be added to your Skills section (${skillGroup(skill)}).`,
        why: 'The job description asks for it.',
        confirmText: `Only add ${skill} if you have really learned and used it. You should be able to answer interview questions about it.`,
      });
    });
  } else {
    manual({
      id: 'manual:skills', action: 'add', title: 'Add a Skills section',
      detail: 'Add a heading "Skills" near the top and list your technical skills under it.',
      why: 'Recruiters search by skill.',
    });
  }

  /* --- Clearer wording for existing lines (from AI) --- */
  (ai.lineEdits || []).forEach((edit, index) => {
    if (findInText(text, edit.original)) {
      auto({
        id: `line:${index}`, action: 'rewrite', title: 'Rewrite this line',
        before: edit.original, after: edit.improved,
        why: `${edit.reason || 'Clearer wording.'} Check that the new line is still true before you keep it.`,
      });
    }
  });

  /* --- Things only the candidate can do --- */
  if (listedOnlySkills.length) {
    manual({
      id: 'manual:evidence', action: 'rewrite', title: `Show ${listedOnlySkills.slice(0, 5).join(', ')} in use`,
      detail: `Mention ${listedOnlySkills.length > 1 ? 'each one' : 'it'} in the project or job line where you really used ${listedOnlySkills.length > 1 ? 'them' : 'it'}.`,
      why: 'Only you know which project used which skill.',
    });
  }
  const soft = missingSkills.filter((skill) => skillGroup(skill) === 'Soft skills');
  if (soft.length) {
    manual({
      id: 'manual:soft', action: 'rewrite', title: `Show ${soft.join(', ').toLowerCase()} through a result`,
      detail: 'Add a bullet such as "Presented the project to a panel of 3 faculty members".',
      why: 'It has to describe something that really happened.',
    });
  }
  if (!has('projects')) {
    manual({ id: 'manual:projects', action: 'add', title: 'Add a Projects section', detail: 'List 2 or 3 projects with what you built and which tools you used.', why: 'Only you know your projects.' });
  }
  if (!has('education')) {
    manual({ id: 'manual:education', action: 'add', title: 'Add an Education section', detail: 'Give your degree, institution and years.', why: 'Only you know these details.' });
  }
  manual({
    id: 'manual:numbers', action: 'add', title: 'Add real numbers to your results',
    detail: 'Where you have them: users, percentage improved, time saved, team size, marks or rank.',
    why: 'A number cannot be added for you. Never invent one.',
  });

  return list;
}

// Finds a line in the text, allowing for different spacing and line breaks.
function findInText(text, snippet) {
  const wanted = String(snippet || '').trim();
  if (wanted.length < 8) return null;
  const direct = text.indexOf(wanted);
  if (direct !== -1) return { start: direct, end: direct + wanted.length };
  const pattern = wanted.split(/\s+/).map((word) => word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('\\s+');
  const match = new RegExp(pattern).exec(text);
  return match ? { start: match.index, end: match.index + match[0].length } : null;
}

/* ------------------------------------------------------------------ */
/* Applying one suggestion                                             */
/* ------------------------------------------------------------------ */
function applySuggestion(text, id, { ai = {} } = {}) {
  let blocks = parseBlocks(text);
  const order = () => blocks.map((block) => block.id);
  const firstStandard = (except) => order().find((item) => STANDARD.includes(item) && item !== except);

  if (id === 'move:summary-top') {
    return joinBlocks(moveBlock(blocks, 'summary', firstStandard('summary')));
  }
  if (id === 'move:skills-up') {
    const target = order().find((item) => ['projects', 'experience'].includes(item));
    return joinBlocks(moveBlock(blocks, 'skills', target));
  }
  if (id === 'move:experience-before-projects') {
    return joinBlocks(moveBlock(blocks, 'experience', 'projects'));
  }

  if (id === 'summary:add' || id === 'summary:replace') {
    const summaryText = String(ai.summarySuggestion || '').trim();
    if (!summaryText) return text;
    const existing = blocks.find((block) => block.id === 'summary');
    if (existing) {
      existing.lines = [existing.lines[0].split(':')[0].trim() === existing.lines[0].trim() ? existing.lines[0] : existing.lines[0].split(':')[0], summaryText];
      return joinBlocks(blocks);
    }
    const block = { id: 'summary', lines: [headingFor(blocks, 'Summary'), summaryText] };
    const target = blocks.findIndex((item) => STANDARD.includes(item.id));
    blocks.splice(target === -1 ? blocks.length : target, 0, block);
    return joinBlocks(blocks);
  }

  if (id === 'skills:group') {
    const block = blocks.find((item) => item.id === 'skills');
    if (!block) return text;
    const skills = readSkills(block);
    const groups = {};
    splitItems(skills.body).forEach((item) => {
      const known = findSkills(item)[0];
      const group = known && skillGroup(known) !== 'Soft skills' ? skillGroup(known) : known ? 'Soft skills' : 'Other';
      (groups[group] ||= []).push(item);
    });
    const ordered = [...GROUP_ORDER, 'Soft skills'].filter((group) => groups[group]);
    block.lines = [skills.heading, ...ordered.map((group) => `${group}: ${groups[group].join(', ')}`)];
    return joinBlocks(blocks);
  }

  if (id.startsWith('skill:')) {
    const skill = id.slice(6);
    const block = blocks.find((item) => item.id === 'skills');
    if (!block || findSkills(text).includes(skill)) return text;
    const group = skillGroup(skill);
    const skills = readSkills(block);
    const sameGroup = block.lines.findIndex((line, index) => index > 0 && new RegExp(`^[\\s•\\-*]*${group.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\s*:`, 'i').test(line));

    if (sameGroup !== -1) {
      block.lines[sameGroup] = `${block.lines[sameGroup].replace(/[\s,.;]+$/, '')}, ${skill}`;
    } else if (skills.labelled.length >= 2) {
      // Grouped already, but with no line for this group: add one, keeping
      // the usual order (Languages, Frontend, Backend, Databases...).
      const rank = (name) => { const index = GROUP_ORDER.indexOf(name); return index === -1 ? GROUP_ORDER.length : index; };
      const labelOf = (line) => (/^[\s•\-*]*([A-Za-z /&]{3,28}):\s*\S/.exec(line) || [])[1]?.trim();
      let insertAt = -1;
      block.lines.forEach((line, index) => {
        if (index > 0 && insertAt === -1 && labelOf(line) && rank(labelOf(line)) > rank(group)) insertAt = index;
      });
      if (insertAt === -1) {
        insertAt = block.lines.length;
        while (insertAt > 1 && !block.lines[insertAt - 1].trim()) insertAt -= 1;
      }
      block.lines.splice(insertAt, 0, `${group}: ${skill}`);
    } else {
      // No labels we recognise. Add it to the line that already holds the most
      // skills of the same kind, or to the last skills line if none does.
      let target = -1;
      let best = 0;
      block.lines.forEach((line, index) => {
        if (index === 0 && !line.includes(':')) return;
        const same = findSkills(line).filter((name) => skillGroup(name) === group).length;
        if (same > best) { best = same; target = index; }
      });
      if (target === -1) {
        target = block.lines.length - 1;
        while (target > 0 && !block.lines[target].trim()) target -= 1;
      }
      block.lines[target] = `${block.lines[target].replace(/[\s,.;]+$/, '')}, ${skill}`;
    }
    return joinBlocks(blocks);
  }

  if (id.startsWith('line:')) {
    const edit = (ai.lineEdits || [])[Number(id.slice(5))];
    const found = edit && findInText(text, edit.original);
    if (!found) return text;
    return text.slice(0, found.start) + edit.improved + text.slice(found.end);
  }

  return text;
}

module.exports = { buildSuggestions, applySuggestion, findInText, parseBlocks, normaliseLayout };
