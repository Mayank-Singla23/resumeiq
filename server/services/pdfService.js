/**
 * Turns plain resume text into a clean, single-column PDF.
 *
 * It does not copy the design of the file the user uploaded. It builds a new,
 * simple layout from the text: name at the top, bold section headings with a
 * rule under them, and bullet points. Simple single-column layouts are also
 * the easiest for screening software to read.
 */

const HEADING = /^(professional |career |technical |key |core |relevant |work |personal |academic )?(summary|objective|profile|about( me)?|skills|competencies|technologies|tools|education|projects?|experience|employment|work history|internships?|certifications?|achievements?|awards|publications|positions?( of responsibility)?|training|courses?|activities|volunteer(ing)?|leadership|languages|interests|hobbies|references|qualifications?)\b[\s:]*$/i;
const BULLET = /^[•●▪■◦*\-–·]\s+/;

const COLORS = { text: '#1f2937', muted: '#6b7280', accent: '#5b21b6', rule: '#d4d4d8' };

// The built-in PDF fonts only cover basic Latin characters. Swap the common
// "smart" characters for plain ones and drop anything else they cannot draw.
function toPrintable(text) {
  return String(text)
    .replace(/[‘’‚]/g, "'")
    .replace(/[“”„]/g, '"')
    .replace(/[–—]/g, '-')
    .replace(/…/g, '...')
    .replace(/[  -​]/g, ' ')
    .replace(/[●▪■◦‣⁃]/g, '•')
    .replace(/[^\x09\x0A\x20-\x7E¡-ÿ•]/g, '');
}

function isHeading(line) {
  if (line.length > 45) return false;
  if (HEADING.test(line)) return true;
  // A short line in capitals, such as "TECHNICAL SKILLS".
  const letters = line.replace(/[^A-Za-z]/g, '');
  return letters.length >= 4 && line === line.toUpperCase() && !/[.@\d]/.test(line);
}

function renderResumePdf(resumeText) {
  // Loaded here, not at the top of the file, so the rest of the API still
  // starts even if this one package has a problem on the hosting server.
  const PDFDocument = require('pdfkit');

  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ size: 'A4', margin: 50, info: { Title: 'Resume', Creator: 'ResumeIQ' } });
    const chunks = [];
    doc.on('data', (chunk) => chunks.push(chunk));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);

    const lines = toPrintable(resumeText).split('\n').map((line) => line.trim());
    const width = doc.page.width - doc.page.margins.left - doc.page.margins.right;
    let index = lines.findIndex((line) => line);
    if (index === -1) index = lines.length;

    // First line: the name.
    if (index < lines.length) {
      doc.font('Helvetica-Bold').fontSize(20).fillColor(COLORS.text).text(lines[index], { width });
      index += 1;
    }
    // Lines directly under the name (contact details), until a blank line or a heading.
    while (index < lines.length && lines[index] && !isHeading(lines[index])) {
      doc.font('Helvetica').fontSize(9.5).fillColor(COLORS.muted).text(lines[index], { width });
      index += 1;
    }
    doc.moveDown(0.4);

    let blankRun = 0;
    for (; index < lines.length; index += 1) {
      const line = lines[index];

      if (!line) {
        blankRun += 1;
        if (blankRun === 1) doc.moveDown(0.35);
        continue;
      }
      blankRun = 0;

      if (isHeading(line)) {
        // Keep a heading together with at least a couple of lines below it.
        if (doc.y > doc.page.height - doc.page.margins.bottom - 60) doc.addPage();
        doc.moveDown(0.5);
        doc.font('Helvetica-Bold').fontSize(11).fillColor(COLORS.accent)
          .text(line.replace(/[\s:]+$/, '').toUpperCase(), { width, characterSpacing: 0.6 });
        const y = doc.y + 2;
        doc.moveTo(doc.page.margins.left, y).lineTo(doc.page.margins.left + width, y)
          .lineWidth(0.7).strokeColor(COLORS.rule).stroke();
        doc.moveDown(0.45);
        continue;
      }

      if (BULLET.test(line)) {
        doc.font('Helvetica').fontSize(10.5).fillColor(COLORS.text)
          .text(`•  ${line.replace(BULLET, '')}`, { width: width - 12, indent: 0, lineGap: 2, paragraphGap: 1 });
        continue;
      }

      doc.font('Helvetica').fontSize(10.5).fillColor(COLORS.text).text(line, { width, lineGap: 2, paragraphGap: 1 });
    }

    doc.end();
  });
}

module.exports = { renderResumePdf };
