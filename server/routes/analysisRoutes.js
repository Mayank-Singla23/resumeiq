const express = require('express');
const {
  create, list, detail, remove, extractText, retryAi, getResume, updateResume, downloadResumePdf,
} = require('../controllers/analysisController');
const { protect } = require('../middleware/auth');
const { createUpload } = require('../middleware/upload');

const router = express.Router();
const upload = createUpload();

// Every analysis route needs a valid JWT.
router.use(protect);

router.get('/', list);
router.post('/', upload.single('resume'), create);
router.post('/extract-text', upload.single('file'), extractText);
router.get('/:id', detail);

// Ask Gemini again when the first attempt had no AI feedback
router.post('/:id/ai', retryAi);

// Resume editor
router.get('/:id/resume', getResume);
router.put('/:id/resume', updateResume);
router.get('/:id/resume/pdf', downloadResumePdf);

router.delete('/:id', remove);

module.exports = router;
