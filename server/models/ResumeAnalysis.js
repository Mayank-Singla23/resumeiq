const mongoose = require('mongoose');

const missingSkillNoteSchema = new mongoose.Schema(
  {
    skill: String,
    whyItMatters: String,
    howToAddress: String,
  },
  { _id: false }
);

const projectIdeaSchema = new mongoose.Schema(
  {
    title: String,
    description: String,
    skills: { type: [String], default: [] },
  },
  { _id: false }
);

const analysisSchema = new mongoose.Schema(
  {
    // Reference to the owner. The user's name and email are not copied here.
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    resumeFileName: { type: String, required: true },
    jobTitle: { type: String, required: true },
    // Kept so results can be re-evaluated later (research). select:false means
    // it is never loaded or sent to the browser unless code asks for it by name.
    extractedResumeText: { type: String, required: true, select: false },
    jobDescription: { type: String, required: true },

    // The user's edited version of the resume (Resume Editor), and the scores
    // that edited text gets against the same job. The original stays untouched
    // above, so the two can be compared.
    updatedResumeText: { type: String, select: false },
    updatedScores: { type: mongoose.Schema.Types.Mixed },
    resumeUpdatedAt: Date,

    // Scores (0-100), all calculated in services/scoringService.js
    atsScore: { type: Number, required: true },
    compatibilityScore: { type: Number, required: true },
    skillMatchPercentage: { type: Number, required: true },
    atsLabel: String,
    compatibilityLabel: String,
    disclaimer: String,

    // Full result of the ATS rule audit: every rule with pass / warn / fail,
    // what was found and how to fix it (services/atsRules.js).
    atsAudit: { type: mongoose.Schema.Types.Mixed },
    resumeMeta: { pages: Number, format: String },
    // Where to add, move or rewrite things: [{ action, title, where, why }]
    placementSuggestions: { type: mongoose.Schema.Types.Mixed, default: [] },
    // Fingerprint of resume text + job description. If the same pair is analysed
    // again, the stored AI feedback is reused, which saves Gemini quota.
    contentHash: { type: String, index: true },
    aiReused: { type: Boolean, default: false },
    // When an edited resume is saved as a new analysis, it gets the next
    // version number and a link back to the first analysis in the chain.
    version: { type: Number, default: 1 },
    parentAnalysisId: { type: mongoose.Schema.Types.ObjectId, ref: 'ResumeAnalysis' },
    // How many times "Get AI feedback" was pressed for this analysis (capped).
    aiAttempts: { type: Number, default: 0 },

    matchedSkills: { type: [String], default: [] },
    missingSkills: { type: [String], default: [] },
    // For each matched skill: is it only listed, or shown in use? (Skill Evidence Check)
    skillEvidence: {
      type: [{ _id: false, skill: String, status: String, snippet: String }],
      default: [],
    },
    matchedKeywords: { type: [String], default: [] },
    missingKeywords: { type: [String], default: [] },

    strengths: { type: [String], default: [] },
    weaknesses: { type: [String], default: [] },
    recommendations: {
      overallFeedback: { type: String, default: '' },
      summarySuggestion: { type: String, default: '' },
      contentSuggestions: { type: [String], default: [] },
      projectIdeas: { type: [projectIdeaSchema], default: [] },
      missingSkillNotes: { type: [missingSkillNoteSchema], default: [] },
      actionItems: { type: [String], default: [] },
      lineEdits: {
        type: [{ _id: false, original: String, improved: String, reason: String }],
        default: [],
      },
      placementSuggestions: {
        type: [{ _id: false, change: String, where: String, reason: String }],
        default: [],
      },
      sectionFeedback: {
        type: [{ _id: false, section: String, verdict: String, comment: String, suggestion: String }],
        default: [],
      },
      notice: { type: String, default: '' },
    },

    // Everything needed to explain how the scores were reached.
    scoreBreakdown: {
      skillMatch: Number,
      keywordRelevance: Number,
      experienceRelevance: Number,
      structure: Number,
    },
    structureChecks: {
      type: [{ _id: false, id: String, label: String, present: Boolean }],
      default: [],
    },
    weightsUsed: {
      compatibility: {
        skill: Number,
        keyword: Number,
        experience: Number,
        structure: Number,
      },
      ats: { type: mongoose.Schema.Types.Mixed },
    },
    evidence: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
    aiAvailable: { type: Boolean, default: false },
    // Which Gemini model wrote the feedback (useful when comparing results later).
    aiModel: { type: String, default: '' },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

analysisSchema.index({ userId: 1, createdAt: -1 });

module.exports = mongoose.model('ResumeAnalysis', analysisSchema);
