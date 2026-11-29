/**
 * Turns plain resume text into a clean, single-column PDF.
 *
 * It does not copy the design of the file the user uploaded. It builds a new,
 * simple layout from the text: name at the top, bold section headings with a
 * rule under them, and bullet points. Simple single-column layouts are also
 * the easiest for screening software to read.
 *
 * It uses "pdf-lib", which is pure JavaScript and reads no files from disk,
 * so it behaves the same on your computer and on a serverless host (Vercel).
 */

const HEADING = /^(professional |career |technical |key |core |relevant |work |personal |academic )?(summary|objective|profile|about( me)?|skills|competencies|technologies|tools|education|projects?|experience|employment|work history|internships?|certifications?|achievements?|awards|publications|positions?( of responsibility)?|training|courses?|activities|volunteer(ing)?|leadership|languages|interests|hobbies|references|qualifications?)\b[\s:]*$/i;
const BULLET = /^[•●▪■◦*\-–·]\s+/;

const PAGE = { width: 595.28, height: 841.89, margin: 50 }; // A4, in points
const CONTENT_WIDTH = PAGE.width - PAGE.margin * 2;

// The built-in PDF fonts only cover basic Latin characters. Swap the common
// "smart" characters for plain ones and drop anything else they cannot draw.
function toPrintable(text) {
  return String(text)
    .replace(/\r\n?/g, '\n')
    .replace(/\t/g, '  ')
    .replace(/[‘’‚]/g, "'")
    .replace(/[“”„]/g, '"')
    .replace(/[–—]/g, '-')
    .replace(/…/g, '...')
    .replace(/[  -​]/g, ' ')
    .replace(/[●▪■◦‣⁃]/g, '•')
    .replace(/[^\x0A\x20-\x7E¡-ÿ•]/g, '');
}

function isHeading(line) {
  if (line.length > 45) return false;
  if (HEADING.test(line)) return true;
  // A short line in capitals, such as "TECHNICAL SKILLS".
  const letters = line.replace(/[^A-Za-z]/g, '');
  return letters.length >= 4 && line === line.toUpperCase() && !/[.@\d]/.test(line);
}

// Breaks one long line into several that fit the given width.
function wrap(text, font, size, maxWidth) {
  const lines = [];
  let current = '';
  const fits = (value) => font.widthOfTextAtSize(value, size) <= maxWidth;

  text.split(/\s+/).filter(Boolean).forEach((word) => {
    // A single word wider than the page (a long link) is cut into pieces.
    let piece = word;
    while (!fits(piece)) {
      let cut = piece.length - 1;
      while (cut > 1 && !fits(piece.slice(0, cut))) cut -= 1;
      if (current) { lines.push(current); current = ''; }
      lines.push(piece.slice(0, cut));
      piece = piece.slice(cut);
    }
    const candidate = current ? `${current} ${piece}` : piece;
    if (fits(candidate)) {
      current = candidate;
    } else {
      lines.push(current);
      current = piece;
    }
  });
  if (current) lines.push(current);
  return lines;
}

async function renderResumePdf(resumeText) {
  // Loaded here, not at the top of the file, so the rest of the API still
  // starts even if this one package has a problem on the hosting server.
  const { PDFDocument, StandardFonts, rgb } = require('pdf-lib');

  const colors = {
    text: rgb(0.12, 0.16, 0.22),
    muted: rgb(0.42, 0.45, 0.5),
    accent: rgb(0.118, 0.227, 0.541), // navy
    rule: rgb(0.82, 0.84, 0.87),
  };

  const doc = await PDFDocument.create();
  doc.setTitle('Resume');
  doc.setCreator('ResumeIQ');
  const regular = await doc.embedFont(StandardFonts.Helvetica);
  const bold = await doc.embedFont(StandardFonts.HelveticaBold);

  let page = doc.addPage([PAGE.width, PAGE.height]);
  let y = PAGE.height - PAGE.margin; // the "pen" position, moving down the page

  // Starts a new page when the next item would not fit on this one.
  function need(height) {
    if (y - height < PAGE.margin) {
      page = doc.addPage([PAGE.width, PAGE.height]);
      y = PAGE.height - PAGE.margin;
    }
  }

  function write(text, { font = regular, size = 10.5, color = colors.text, indent = 0, lineGap = 3.5 } = {}) {
    wrap(text, font, size, CONTENT_WIDTH - indent).forEach((line) => {
      need(size + lineGap);
      y -= size;
      page.drawText(line, { x: PAGE.margin + indent, y, size, font, color });
      y -= lineGap;
    });
  }

  const lines = toPrintable(resumeText).split('\n').map((line) => line.trim());
  let index = lines.findIndex((line) => line);
  if (index === -1) index = lines.length;

  // First line: the name.
  if (index < lines.length) {
    write(lines[index], { font: bold, size: 20, lineGap: 6 });
    index += 1;
  }
  // Lines directly under the name (contact details), until a blank line or a heading.
  while (index < lines.length && lines[index] && !isHeading(lines[index])) {
    write(lines[index], { size: 9.5, color: colors.muted, lineGap: 3 });
    index += 1;
  }
  y -= 4;

  let previousBlank = false;
  for (; index < lines.length; index += 1) {
    const line = lines[index];

    if (!line) {
      if (!previousBlank) y -= 4;
      previousBlank = true;
      continue;
    }
    previousBlank = false;

    if (isHeading(line)) {
      need(60); // keep a heading together with the lines under it
      y -= 8;
      write(line.replace(/[\s:]+$/, '').toUpperCase(), { font: bold, size: 11, color: colors.accent, lineGap: 3 });
      page.drawLine({
        start: { x: PAGE.margin, y },
        end: { x: PAGE.margin + CONTENT_WIDTH, y },
        thickness: 0.7,
        color: colors.rule,
      });
      y -= 6;
      continue;
    }

    if (BULLET.test(line)) {
      need(14);
      page.drawText('•', { x: PAGE.margin + 2, y: y - 10.5, size: 10.5, font: regular, color: colors.text });
      write(line.replace(BULLET, ''), { indent: 13 });
      continue;
    }

    write(line);
  }

  return Buffer.from(await doc.save());
}

module.exports = { renderResumePdf };
