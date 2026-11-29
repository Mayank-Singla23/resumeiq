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
      // "unpdf" is a PDF reader made for serverless hosts such as Vercel. It
      // needs no browser features (canvas, DOMMatrix), which other readers do.
      // It is an ES module, so it is loaded with import() instead of require().
      const { extractText, getDocumentProxy } = await import('unpdf');
      const pdf = await getDocumentProxy(new Uint8Array(buffer));
      const { totalPages, text } = await extractText(pdf, { mergePages: false });
      const pages = Array.isArray(text) ? text : [text];
      return { text: cleanText(pages.join('\n\n')), pages: totalPages || null, format: 'pdf' };
    }

    if (extension === '.docx') {
      const mammoth = require('mammoth');
      const parsed = await mammoth.extractRawText({ buffer });
      return { text: cleanText(parsed.value), pages: null, format: 'docx' };
    }
  } catch (error) {
    // The user gets a simple message. The real cause goes to the server log.
    console.error(`Could not read ${extension} file:`, error?.message || error);
    throw new AppError('This file could not be read. Export the resume as a text-based PDF or DOCX and try again.', 400);
  }

  throw new AppError('Upload a PDF or DOCX resume.', 400);
}

// Text only, for callers that do not need the page count.
async function extractResumeText(file) {
  return (await extractResume(file)).text;
}

module.exports = { extractResume, extractResumeText };
