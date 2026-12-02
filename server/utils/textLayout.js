/**
 * Shared helpers for laying out resume text: recognising headings and
 * bullets, and joining sentences that a PDF broke across short lines.
 */
const HEADING = /^(professional |career |technical |key |core |relevant |work |personal |academic )?(summary|objective|profile|about( me)?|skills|competencies|technologies|tools|education|projects?|experience|employment|work history|internships?|certifications?|achievements?|awards|publications|positions?( of responsibility)?|training|courses?|activities|volunteer(ing)?|leadership|languages|interests|hobbies|references|qualifications?)( (summary|profile|statement|objective))?\b[\s:]*$/i;
const BULLET = /^[•●▪■◦*\-–·]\s+/;

// Email address, web address or phone number: a line holding one of these is
// a contact line and must stay on its own.
const CONTACT = /@|https?:\/\/|www\.|linkedin\.com|github\.com|\+?\d[\d\s().-]{8,}\d|\s\|\s/i;

function isHeading(line) {
  if (line.length > 45) return false;
  if (HEADING.test(line)) return true;
  // A short line in capitals, such as "TECHNICAL SKILLS".
  const letters = line.replace(/[^A-Za-z]/g, '');
  return letters.length >= 4 && line === line.toUpperCase() && !/[.@\d]/.test(line);
}

/**
 * Text read out of a PDF keeps the line breaks of the original page, so one
 * sentence often arrives as three short lines:
 *
 *     ...passionate about software development and cloud
 *     computing. Skilled
 *     in JavaScript, Java, and Git...
 *
 * Printed again as-is, that looks ragged. This joins such fragments back into
 * one paragraph. It leaves alone: everything above the first heading (name,
 * job title, contact details), headings, bullets, contact lines, and entries
 * that start with a capital letter.
 */
function reflowParagraphs(text) {
  const out = [];
  let inBody = false; // becomes true at the first section heading

  String(text).replace(/\r\n?/g, '\n').split('\n').forEach((raw) => {
    const line = raw.trim();
    if (isHeading(line)) inBody = true;

    // Drop a blank line that follows an unfinished list.
    if (inBody && !line && out.length && /,$/.test(out[out.length - 1].trim())) return;
    const previous = out.length ? out[out.length - 1].trim() : '';

    const canJoin = inBody && line && previous
      && !BULLET.test(line)
      && !isHeading(line) && !isHeading(previous)
      && !CONTACT.test(line)
      && (
        // The next line carries on mid-sentence: it starts with a small letter
        // and the line before did not finish a sentence.
        (/^[a-z]/.test(line) && !/[.!?:]$/.test(previous))
        // Or the line before stops on a comma, so the list continues.
        || /,$/.test(previous)
      );

    if (canJoin) {
      out[out.length - 1] = `${out[out.length - 1].replace(/\s+$/, '')} ${line}`;
    } else {
      out.push(raw.replace(/\s+$/, ''));
    }
  });
  return out.join('\n');
}

module.exports = { reflowParagraphs, isHeading, BULLET };
