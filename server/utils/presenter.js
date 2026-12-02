// The single place that decides which fields of an analysis leave the server.
// extractedResumeText and userId are deliberately not included.
function toPublicAnalysis(doc, { includeJobDescription = false } = {}) {
  return {
    id: doc._id,
    resumeFileName: doc.resumeFileName,
    jobTitle: doc.jobTitle,
    jobDescription: includeJobDescription ? doc.jobDescription : undefined,
    atsScore: doc.atsScore,
    compatibilityScore: doc.compatibilityScore,
    skillMatchPercentage: doc.skillMatchPercentage,
    atsLabel: doc.atsLabel,
    compatibilityLabel: doc.compatibilityLabel,
    disclaimer: doc.disclaimer,
    matchedSkills: doc.matchedSkills,
    missingSkills: doc.missingSkills,
    skillEvidence: doc.skillEvidence,
    atsAudit: doc.atsAudit,
    resumeMeta: doc.resumeMeta,
    placementSuggestions: doc.placementSuggestions,
    aiReused: doc.aiReused,
    version: doc.version || 1,
    parentAnalysisId: doc.parentAnalysisId,
    matchedKeywords: doc.matchedKeywords,
    missingKeywords: doc.missingKeywords,
    strengths: doc.strengths,
    weaknesses: doc.weaknesses,
    recommendations: doc.recommendations,
    scoreBreakdown: doc.scoreBreakdown,
    structureChecks: doc.structureChecks,
    weightsUsed: doc.weightsUsed,
    evidence: doc.evidence,
    aiAvailable: doc.aiAvailable,
    aiModel: doc.aiModel,
    updatedScores: doc.updatedScores,
    resumeUpdatedAt: doc.resumeUpdatedAt,
    createdAt: doc.createdAt,
  };
}

module.exports = { toPublicAnalysis };
