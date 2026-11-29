const path = require('path');
const AppError = require('../utils/AppError');

function cleanText(value) {
  return String(value || '')
    .replace(/\u0000/g, ' ')
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

// The extension and MIME type come from the browser and can be faked.
// The first bytes of the file cannot: every PDF starts with "%PDF" and
// every DOCX is a zip archive that starts with "PK".
function looksLikePdf(buffer) {
  return buffer.subarray(0, 1024).includes('%PDF');
}

function looksLikeDocx(buffer) {
  return buffer[0] === 0x50 && buffer[1] === 0x4b;
}

// Returns { text, pages, format }. "pages" is only known for PDF files.
async function extractResume(file) {
  const extension = path.extname(file.originalname || '').toLowerCase();
  const buffer = file.buffer;

  if (!buffer || !buffer.length) {
    throw new AppError('That file is empty. Upload a PDF or DOCX resume.', 400);
  }

  if (extension === '.pdf' && !looksLikePdf(buffer)) {
    throw new AppError('That file has a .pdf name but is not a real PDF.', 400);
  }
  if (extension === '.docx' && !looksLikeDocx(buffer)) {
    throw new AppError('That file has a .docx name but is not a real Word document.', 400);
  }

  try {
    if (extension === '.pdf') {
      const { PDFParse } = require('pdf-parse');
      const parser = new PDFParse({ data: buffer });
      try {
        const parsed = await parser.getText();
        // The library adds a marker such as "-- 1 of 2 --" after each page. Remove it.
        const text = String(parsed.text || '').replace(/\n*-- \d+ of \d+ --\n*/g, '\n\n');
        return { text: cleanText(text), pages: parsed.total || null, format: 'pdf' };
      } finally {
        await parser.destroy().catch(() => {});
      }
    }

    if (extension === '.docx') {
      const mammoth = require('mammoth');
      const parsed = await mammoth.extractRawText({ buffer });
      return { text: cleanText(parsed.value), pages: null, format: 'docx' };
    }
  } catch (error) {
    throw new AppError('This file could not be read. Export the resume as a text-based PDF or DOCX and try again.', 400);
  }

  throw new AppError('Upload a PDF or DOCX resume.', 400);
}

// Text only, for callers that do not need the page count.
async function extractResumeText(file) {
  return (await extractResume(file)).text;
}

module.exports = { extractResume, extractResumeText };
