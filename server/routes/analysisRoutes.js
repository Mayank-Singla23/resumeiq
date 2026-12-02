const express = require('express');
const {
  create, list, detail, remove, extractText, retryAi, getResume, updateResume, downloadResumePdf, downloadResumeDocx, reanalyse, editSuggestions, applyEdit,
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

// Resume editor: one-click suggestions (these change text only, and save nothing)
router.post('/:id/resume/suggestions', editSuggestions);
router.post('/:id/resume/apply', applyEdit);

// Resume editor
router.get('/:id/resume', getResume);
router.put('/:id/resume', updateResume);
router.get('/:id/resume/pdf', downloadResumePdf);
router.get('/:id/resume/docx', downloadResumeDocx);
// Save the edited resume as a new analysis (version 2, 3...) against the same job
router.post('/:id/reanalyse', reanalyse);

router.delete('/:id', remove);

module.exports = router;
