const path = require('path');
const multer = require('multer');
const AppError = require('../utils/AppError');

const ALLOWED_EXTENSIONS = new Set(['.pdf', '.docx']);
const ALLOWED_MIME_TYPES = new Set([
  'application/pdf',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
]);

function createUpload() {
  const maxMb = Number(process.env.MAX_FILE_SIZE_MB || 4);

  return multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: maxMb * 1024 * 1024, files: 1 },
    fileFilter(req, file, callback) {
      const extension = path.extname(file.originalname || '').toLowerCase();
      const typeAllowed = ALLOWED_MIME_TYPES.has(file.mimetype) || file.mimetype === 'application/octet-stream';
      if (!ALLOWED_EXTENSIONS.has(extension) || !typeAllowed) {
        return callback(new AppError('Upload a PDF or DOCX resume. Other file types are not accepted.', 400));
      }
      return callback(null, true);
    },
  });
}

module.exports = { createUpload };
