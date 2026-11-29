const { scoreResume } = require('../services/scoringService');

const strongResume = `
John Doe
john@email.com | 9876543210

Summary
Computer science student seeking a web developer internship.

Education
Bachelor of Technology in Computer Science, 2022 - 2026

Skills
JavaScript, React, HTML, CSS, Node.js, MongoDB, Git, Python

Projects
Built a task manager using React and Node.js. Reduced page load time by 30 percent.

Experience
Web development intern for 6 months. Created REST APIs with Express.js.
`;

const weakResume = `
Hello Student
hello@email.com

Summary
I am a student.

Education
High school, 2020 - 2024
`;

const jobDescription = `
Job Title: Frontend Developer Intern

We are hiring a frontend developer intern who can build interfaces with JavaScript, React, HTML, and CSS.
You should also know Git and be comfortable reading REST APIs.
The team uses TypeScript, Docker, and AWS in production, and those skills are required for this role.
Qualifications include a bachelor degree in computer science or a related field.
You will join daily standups, review pull requests, and improve accessible web pages for customers.
This internship lasts three months and includes mentorship from a senior developer.
`;

function assert(condition, message) {
  if (!condition) {
    throw new Error(message);
  }
}

const first = scoreResume(strongResume, jobDescription);
const second = scoreResume(strongResume, jobDescription);
const weak = scoreResume(weakResume, jobDescription);

assert(JSON.stringify(first) === JSON.stringify(second), 'The same resume and job should always produce the same scores.');
assert(first.compatibilityScore > weak.compatibilityScore, 'A resume with the requested skills should score higher.');
assert(first.atsScore >= 0 && first.atsScore <= 100, 'ATS score should stay between 0 and 100.');
assert(first.compatibilityScore >= 0 && first.compatibilityScore <= 100, 'Compatibility score should stay between 0 and 100.');
assert(first.matchedSkills.includes('React'), 'React should be a matched skill.');
assert(first.matchedSkills.includes('JavaScript'), 'JavaScript should be a matched skill.');
assert(first.missingSkills.includes('TypeScript'), 'TypeScript should be missing.');
assert(first.missingSkills.includes('Docker'), 'Docker should be missing.');
assert(first.missingSkills.includes('AWS'), 'AWS should be missing.');
assert(first.scoreBreakdown.structure === 100, 'The sample resume should pass every structure check.');
assert(!first.missingSkills.includes('React'), 'A matched skill must not also be missing.');
assert(first.disclaimer.length > 20, 'A disclaimer should be included.');

console.log('Scoring check passed.');
console.log(JSON.stringify({
  compatibilityScore: first.compatibilityScore,
  atsScore: first.atsScore,
  matchedSkills: first.matchedSkills,
  missingSkills: first.missingSkills,
  scoreBreakdown: first.scoreBreakdown,
}, null, 2));
