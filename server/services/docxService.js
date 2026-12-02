/**
 * Turns the resume text into an editable Word document (.docx), in the same
 * two designs as the PDF. Word files re-flow when edited, so this is the
 * version to download if you want to keep changing the layout yourself.
 */
const { TEMPLATES } = require('./pdfService');
const { reflowParagraphs, isHeading, BULLET } = require('../utils/textLayout');

const hex = ([r, g, b]) => [r, g, b].map((value) => Math.round(value * 255).toString(16).padStart(2, '0')).join('');
const points = (value) => Math.round(value * 2); // Word measures type in half-points

async function renderResumeDocx(resumeText, templateId = 'classic') {
  // Loaded here so the rest of the API starts even if this package has a problem.
  const { Document, Packer, Paragraph, TextRun, AlignmentType, BorderStyle } = require('docx');
  const design = TEMPLATES[templateId] || TEMPLATES.classic;
  const serif = design.fonts === 'serif';
  const font = serif ? 'Times New Roman' : 'Calibri';
  const centred = design.header === 'center';
  const accent = hex(design.accent);

  const run = (text, options = {}) => new TextRun({ text, font, size: points(design.body), color: '1F2937', ...options });

  const lines = reflowParagraphs(String(resumeText).replace(/\r\n?/g, '\n')).split('\n').map((line) => line.trim());
  let index = lines.findIndex((line) => line);
  if (index === -1) index = lines.length;

  const children = [];

  // Name, then the contact lines under it, up to the first heading.
  if (index < lines.length) {
    children.push(new Paragraph({
      alignment: centred ? AlignmentType.CENTER : AlignmentType.LEFT,
      spacing: { after: 60 },
      children: [run(lines[index], { bold: true, size: points(design.nameSize) })],
    }));
    index += 1;
  }
  while (index < lines.length && lines[index] && !isHeading(lines[index])) {
    children.push(new Paragraph({
      alignment: centred ? AlignmentType.CENTER : AlignmentType.LEFT,
      spacing: { after: 20 },
      children: [run(lines[index], { size: points(9.5), color: '6B7280' })],
    }));
    index += 1;
  }
  if (centred && children.length) {
    // A rule under the centred header, as in the PDF.
    children.push(new Paragraph({ border: { bottom: { style: BorderStyle.SINGLE, size: 8, color: '1F2937', space: 4 } }, spacing: { after: 120 }, children: [] }));
  }

  for (; index < lines.length; index += 1) {
    const line = lines[index];
    if (!line) continue;

    if (isHeading(line)) {
      children.push(new Paragraph({
        alignment: design.heading === 'double' ? AlignmentType.CENTER : AlignmentType.LEFT,
        spacing: { before: 220, after: 90 },
        keepNext: true, // never leave a heading alone at the bottom of a page
        border: {
          bottom: { style: BorderStyle.SINGLE, size: 6, color: 'CBD1D8', space: 3 },
          ...(design.heading === 'double' ? { top: { style: BorderStyle.SINGLE, size: 6, color: 'CBD1D8', space: 3 } } : {}),
        },
        children: [run(line.replace(/[\s:]+$/, '').toUpperCase(), { bold: true, size: points(design.headingSize), color: design.heading === 'double' ? '1F2937' : accent })],
      }));
      continue;
    }

    if (BULLET.test(line)) {
      children.push(new Paragraph({ bullet: { level: 0 }, spacing: { after: 40 }, children: [run(line.replace(BULLET, ''))] }));
      continue;
    }

    children.push(new Paragraph({ spacing: { after: 40 }, children: [run(line)] }));
  }

  const margin = Math.round((design.margin / 72) * 1440); // points to Word's units
  const doc = new Document({
    creator: 'ResumeIQ',
    title: 'Resume',
    sections: [{
      properties: { page: { size: { width: 11906, height: 16838 }, margin: { top: margin, bottom: margin, left: margin, right: margin } } },
      children,
    }],
  });
  return Packer.toBuffer(doc);
}

module.exports = { renderResumeDocx };
