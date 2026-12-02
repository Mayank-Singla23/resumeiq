/**
 * Turns plain resume text into a clean, single-column PDF, in one of two
 * designs ("templates").
 *
 * It does not copy the design of the file the user uploaded. A PDF stores
 * every letter at a fixed position, so text inside an existing PDF cannot be
 * edited and re-flowed reliably. Instead a new layout is built from the text.
 * Simple single-column layouts are also the easiest for screening software
 * to read.
 *
 * It uses "pdf-lib", which is pure JavaScript and reads no files from disk,
 * so it behaves the same on your computer and on a serverless host (Vercel).
 */

const { reflowParagraphs, isHeading, BULLET } = require('../utils/textLayout');

const PAGE = { width: 595.28, height: 841.89 }; // A4, in points

/**
 * The two designs. Both are plain, single-column and black-on-white, so they
 * suit any resume and any field. To add another, copy one entry and change its values.
 *   fonts:   'sans' (Helvetica) or 'serif' (Times)
 *   header:  how the name and contact lines are drawn
 *   heading: how section headings are drawn
 */
const TEMPLATES = {
  classic: {
    label: 'Classic',
    description: 'Navy headings with a thin rule. A safe choice for any role.',
    fonts: 'sans', margin: 50, body: 10.5, lineGap: 3.5,
    header: 'left', nameSize: 20,
    heading: 'rule', headingSize: 11,
    accent: [0.118, 0.227, 0.541],
  },
  elegant: {
    label: 'Elegant',
    description: 'Serif type, centred name, black and white. Traditional and formal.',
    fonts: 'serif', margin: 54, body: 11, lineGap: 3.5,
    header: 'center', nameSize: 22,
    heading: 'double', headingSize: 11.5,
    accent: [0.1, 0.1, 0.1],
  },
};

function listTemplates() {
  return Object.entries(TEMPLATES).map(([id, template]) => ({ id, label: template.label, description: template.description }));
}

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

// Draws the resume once with the given design values.
async function drawResume(resumeText, design) {
  // Loaded here, not at the top of the file, so the rest of the API still
  // starts even if this one package has a problem on the hosting server.
  const { PDFDocument, StandardFonts, rgb } = require('pdf-lib');

  const colors = {
    text: rgb(0.12, 0.16, 0.22),
    muted: rgb(0.4, 0.43, 0.48),
    accent: rgb(...design.accent),
    rule: rgb(0.8, 0.82, 0.85),
  };

  const doc = await PDFDocument.create();
  doc.setTitle('Resume');
  doc.setCreator('ResumeIQ');
  const serif = design.fonts === 'serif';
  const regular = await doc.embedFont(serif ? StandardFonts.TimesRoman : StandardFonts.Helvetica);
  const bold = await doc.embedFont(serif ? StandardFonts.TimesRomanBold : StandardFonts.HelveticaBold);

  const { margin } = design;
  const contentWidth = PAGE.width - margin * 2;
  let page = doc.addPage([PAGE.width, PAGE.height]);
  let y = PAGE.height - margin; // the "pen" position, moving down the page

  // Starts a new page when the next item would not fit on this one.
  function need(height) {
    if (y - height < margin) {
      page = doc.addPage([PAGE.width, PAGE.height]);
      y = PAGE.height - margin;
    }
  }

  function write(text, { font = regular, size = design.body, color = colors.text, indent = 0, lineGap = design.lineGap, center = false } = {}) {
    wrap(text, font, size, contentWidth - indent).forEach((line) => {
      need(size + lineGap);
      y -= size;
      const x = center ? margin + (contentWidth - font.widthOfTextAtSize(line, size)) / 2 : margin + indent;
      page.drawText(line, { x, y, size, font, color });
      y -= lineGap;
    });
  }

  function rule(thickness = 0.7, color = colors.rule, from = margin, to = margin + contentWidth) {
    page.drawLine({ start: { x: from, y }, end: { x: to, y }, thickness, color });
  }

  // Join sentences that were broken across short lines, so paragraphs fill the page width.
  const lines = reflowParagraphs(toPrintable(resumeText)).split('\n').map((line) => line.trim());
  let index = lines.findIndex((line) => line);
  if (index === -1) index = lines.length;

  // Name, then the lines directly under it (contact details) up to the first heading.
  const name = index < lines.length ? lines[index] : '';
  index += name ? 1 : 0;
  const contact = [];
  while (index < lines.length && lines[index] && !isHeading(lines[index])) {
    contact.push(lines[index]);
    index += 1;
  }

  /* ---------- Header ---------- */
  {
    const center = design.header === 'center';
    if (name) write(name, { font: bold, size: design.nameSize, lineGap: 6, center });
    contact.forEach((line) => write(line, { size: 9.5, color: colors.muted, lineGap: 3, center }));
    if (center) {
      y -= 6;
      rule(0.9, colors.text);
    }
    y -= 4;
  }

  /* ---------- Body ---------- */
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
      const title = line.replace(/[\s:]+$/, '').toUpperCase();
      need(64); // keep a heading together with the lines under it
      y -= 9;

      if (design.heading === 'double') {
        // Centred, between two thin rules.
        rule(0.6, colors.rule);
        y -= 4;
        write(title, { font: bold, size: design.headingSize, color: colors.text, lineGap: 4, center: true });
        rule(0.6, colors.rule);
        y -= 7;
      } else {
        write(title, { font: bold, size: design.headingSize, color: colors.accent, lineGap: 3 });
        rule();
        y -= 6;
      }
      continue;
    }

    if (BULLET.test(line)) {
      need(14);
      page.drawText('•', { x: margin + 2, y: y - design.body, size: design.body, font: regular, color: colors.text });
      write(line.replace(BULLET, ''), { indent: 13 });
      continue;
    }

    write(line);
  }

  return { bytes: Buffer.from(await doc.save()), pages: doc.getPageCount(), leftOnLastPage: y - margin };
}

/**
 * Builds the PDF. If the resume spills only a little onto one extra page, it
 * is drawn again slightly tighter (smaller margins and type) so it ends on a
 * full page. A few stray lines alone on a last page look careless.
 */
async function renderResumePdf(resumeText, templateId = 'classic') {
  const design = TEMPLATES[templateId] || TEMPLATES.classic;
  const first = await drawResume(resumeText, design);

  const usable = PAGE.height - design.margin * 2;
  const spill = usable - first.leftOnLastPage; // how much of the last page is used
  if (first.pages < 2 || spill > usable * 0.3) return first.bytes;

  for (const scale of [0.95, 0.9, 0.86]) {
    const tighter = {
      ...design,
      margin: Math.round(design.margin * (scale - 0.04)),
      body: design.body * scale,
      nameSize: design.nameSize * scale,
      headingSize: design.headingSize * scale,
      lineGap: design.lineGap * scale,
    };
    const attempt = await drawResume(resumeText, tighter);
    if (attempt.pages < first.pages) return attempt.bytes;
  }
  return first.bytes;
}

module.exports = { renderResumePdf, listTemplates, TEMPLATES, isHeading, BULLET };
