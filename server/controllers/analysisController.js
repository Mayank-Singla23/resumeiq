const asyncHandler = require('../utils/asyncHandler');
const analysisService = require('../services/analysisService');
const { extractResumeText } = require('../services/resumeParser');
const AppError = require('../utils/AppError');

const create = asyncHandler(async (req, res) => {
  const analysis = await analysisService.createAnalysis({
    userId: req.userId,
    file: req.file,
    jobDescription: req.body.jobDescription,
    jobTitle: req.body.jobTitle,
    skipAi: req.body.skipAi === 'true',
  });
  res.status(201).json({ analysis });
});

const list = asyncHandler(async (req, res) => {
  const analyses = await analysisService.listAnalyses(req.userId);
  res.json({ analyses });
});

const detail = asyncHandler(async (req, res) => {
  const analysis = await analysisService.getAnalysis(req.userId, req.params.id);
  res.json({ analysis });
});

const remove = asyncHandler(async (req, res) => {
  await analysisService.deleteAnalysis(req.userId, req.params.id);
  res.json({ message: 'Analysis deleted.' });
});

// Reads the text out of an uploaded job description file (PDF or DOCX) and
// returns it, so the user can check and edit it before running the analysis.
// Nothing is saved.
const extractText = asyncHandler(async (req, res) => {
  if (!req.file) {
    throw new AppError('Choose a PDF or DOCX file.', 400);
  }
  const text = await extractResumeText(req.file);
  if (text.length < 40) {
    throw new AppError('We could not read enough text from that file. Paste the job description instead.', 400);
  }
  res.json({ text: text.slice(0, 20000) });
});

const retryAi = asyncHandler(async (req, res) => {
  const analysis = await analysisService.retryAiFeedback(req.userId, req.params.id);
  res.json({ analysis });
});

const downloadResumeDocx = asyncHandler(async (req, res) => {
  const { buffer, fileName } = await analysisService.buildResumeDocx(req.userId, req.params.id, String(req.query.template || ''));
  res.set({
    'Content-Type': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'Content-Disposition': `attachment; filename="${fileName}"`,
    'Content-Length': buffer.length,
  });
  res.send(buffer);
});

const reanalyse = asyncHandler(async (req, res) => {
  const analysis = await analysisService.reanalyseUpdatedResume(req.userId, req.params.id);
  res.status(201).json({ analysis });
});

const editSuggestions = asyncHandler(async (req, res) => {
  res.json(await analysisService.getEditSuggestions(req.userId, req.params.id, req.body.text));
});

const applyEdit = asyncHandler(async (req, res) => {
  res.json(await analysisService.applyEditSuggestion(req.userId, req.params.id, req.body.text, req.body.suggestionId));
});

const getResume = asyncHandler(async (req, res) => {
  res.json(await analysisService.getResumeText(req.userId, req.params.id));
});

const updateResume = asyncHandler(async (req, res) => {
  res.json(await analysisService.updateResumeText(req.userId, req.params.id, req.body.text));
});

const downloadResumePdf = asyncHandler(async (req, res) => {
  const { buffer, fileName } = await analysisService.buildResumePdf(req.userId, req.params.id, String(req.query.template || ''));
  res.set({
    'Content-Type': 'application/pdf',
    'Content-Disposition': `attachment; filename="${fileName}"`,
    'Content-Length': buffer.length,
  });
  res.send(buffer);
});

module.exports = { create, list, detail, remove, extractText, retryAi, getResume, updateResume, downloadResumePdf, downloadResumeDocx, reanalyse, editSuggestions, applyEdit };
