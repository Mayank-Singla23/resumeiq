/**
 * Backend self-test. Runs the whole user journey against the running API and
 * prints PASS or FAIL for every step.
 *
 *   1. Start the backend in one terminal:   npm run dev
 *   2. Run this in a second terminal:       npm run test:api
 *
 * It creates one temporary account, uses the files in ../samples, and deletes
 * the account and its data at the end. Add  --keep  to leave the account in
 * the database so you can look at it with  npm run show-data.
 */
require('dotenv').config();
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const mongoose = require('mongoose');
const User = require('../models/User');
const ResumeAnalysis = require('../models/ResumeAnalysis');

const API = `http://localhost:${process.env.PORT || 5000}/api`;
const KEEP = process.argv.includes('--keep');
// Gemini is only called when you add --ai, so normal test runs use no AI quota.
const WITH_AI = process.argv.includes('--ai');
const SAMPLES = path.join(__dirname, '..', '..', 'samples');
const OUTPUT_PDF = path.join(SAMPLES, 'test-output-updated-resume.pdf');

const results = [];
function check(name, passed, detail = '') {
  results.push(passed);
  console.log(`${passed ? ' PASS ' : ' FAIL '} ${name}${detail ? `  ->  ${detail}` : ''}`);
}
function section(title) {
  console.log(`\n--- ${title} ---`);
}

async function call(method, route, { token, json, form } = {}) {
  const headers = {};
  if (token) headers.Authorization = `Bearer ${token}`;
  if (json) headers['Content-Type'] = 'application/json';
  const response = await fetch(API + route, { method, headers, body: json ? JSON.stringify(json) : form });
  const type = response.headers.get('content-type') || '';
  const body = type.includes('application/json') ? await response.json() : Buffer.from(await response.arrayBuffer());
  return { status: response.status, body, type };
}

async function main() {
  const configured = (process.env.MONGO_URI || '').trim();
  await mongoose.connect(configured === 'local' ? 'mongodb://127.0.0.1:27017/resumeiq' : configured, { serverSelectionTimeoutMS: 4000 });

  const email = `selftest_${Date.now()}@example.com`;
  const password = `Aa1!${crypto.randomBytes(6).toString('hex')}`;
  let userId;

  try {
    section('1. Sign up');
    let r = await call('POST', '/auth/register', { json: { name: 'Self Test', email, password: 'weak' } });
    check('A weak password is rejected', r.status === 400, r.body.message);

    r = await call('POST', '/auth/register', { json: { name: 'Self Test', email, password } });
    check('Sign up with a strong password works', r.status === 201 && Boolean(r.body.token));
    const signupToken = r.body.token;

    const stored = await User.findOne({ email }).select('+password');
    userId = stored?._id;
    check('The user is stored in MongoDB', Boolean(stored), stored ? `users collection, id ${stored._id}` : 'not found');
    check('The password is stored as a bcrypt hash, not as text', Boolean(stored) && stored.password !== password && stored.password.startsWith('$2'));

    r = await call('POST', '/auth/register', { json: { name: 'Self Test', email, password } });
    check('Signing up twice with the same email is rejected', r.status === 409, r.body.message);

    section('2. Log out');
    r = await call('GET', '/auth/me', { token: signupToken });
    check('Before logout, the token is accepted', r.status === 200);
    r = await call('POST', '/auth/logout', { token: signupToken });
    check('Logout request works', r.status === 200, r.body.message);
    r = await call('GET', '/auth/me', { token: signupToken });
    check('After logout, the same token is rejected', r.status === 401, r.body.message);

    section('3. Log in with the existing user');
    r = await call('POST', '/auth/login', { json: { email, password: 'Wrong1!password' } });
    check('A wrong password is rejected', r.status === 401, r.body.message);
    r = await call('POST', '/auth/login', { json: { email, password } });
    check('Log in with the correct password works', r.status === 200 && Boolean(r.body.token));
    const token = r.body.token;
    r = await call('GET', '/analysis');
    check('Without a token, protected data is refused', r.status === 401);

    section('4. Upload resume and job description');
    const resume = fs.readFileSync(path.join(SAMPLES, 'sample-resume.pdf'));
    const jobText = fs.readFileSync(path.join(SAMPLES, 'sample-job-description.txt'), 'utf8');

    let form = new FormData();
    form.append('file', new Blob([resume], { type: 'application/pdf' }), 'job-description.pdf');
    r = await call('POST', '/analysis/extract-text', { token, form });
    check('A job description FILE is read into text', r.status === 200 && r.body.text.length > 100, `${r.body.text?.length || 0} characters read`);

    form = new FormData();
    form.append('resume', new Blob(['not a real pdf'], { type: 'application/pdf' }), 'fake.pdf');
    form.append('jobDescription', jobText);
    r = await call('POST', '/analysis', { token, form });
    check('A fake PDF is rejected', r.status === 400, r.body.message);

    form = new FormData();
    form.append('resume', new Blob([resume], { type: 'application/pdf' }), 'sample-resume.pdf');
    form.append('jobDescription', jobText);
    if (!WITH_AI) form.append('skipAi', 'true');
    r = await call('POST', '/analysis', { token, form });
    const analysis = r.body.analysis;
    check('Resume + job description are analysed', r.status === 201 && Boolean(analysis));
    if (!analysis) throw new Error(`Analysis failed: ${JSON.stringify(r.body)}`);
    console.log(`        scores: compatibility ${analysis.compatibilityScore}, ATS ${analysis.atsScore}, skill match ${analysis.skillMatchPercentage}%`);
    console.log(`        matched: ${analysis.matchedSkills.join(', ')}`);
    console.log(`        missing: ${analysis.missingSkills.join(', ')}`);
    check('The analysis is stored in MongoDB for this user', Boolean(await ResumeAnalysis.findOne({ _id: analysis.id, userId })));

    section('5. Suggestions');
    check('Strengths and weaknesses are returned', analysis.strengths.length > 0 && analysis.weaknesses.length > 0, `${analysis.strengths.length} strengths, ${analysis.weaknesses.length} weaknesses`);
    if (analysis.aiAvailable) {
      const rec = analysis.recommendations;
      check('Gemini suggestions are returned', rec.contentSuggestions.length + rec.actionItems.length > 0, `${rec.contentSuggestions.length} rewrites, ${rec.actionItems.length} next steps, ${rec.projectIdeas.length} project ideas (model: ${analysis.aiModel})`);
      console.log(`        example: ${rec.actionItems[0] || rec.contentSuggestions[0]}`);
    } else if (!WITH_AI) {
      console.log(' SKIP  Gemini suggestions (not requested). Run "npm run test:api -- --ai" to test them.');
    } else {
      console.log(' SKIP  Gemini suggestions');
      console.log(`        ${analysis.recommendations.notice}`);
    }
    check('A placement guide is returned (where to add or move things)', (analysis.placementSuggestions || []).length > 0, `${(analysis.placementSuggestions || []).length} suggestions`);
    (analysis.placementSuggestions || []).slice(0, 2).forEach((item) => console.log(`        ${item.title} -> ${item.where}`));

    section('6. Update the resume and download it as a PDF');
    r = await call('GET', `/analysis/${analysis.id}/resume`, { token });
    check('The resume text can be loaded for editing', r.status === 200 && r.body.text.length > 100);
    const edited = `${r.body.text}\n\nBuilt and deployed a React dashboard in a Docker container on AWS, working in an Agile team.`;
    r = await call('PUT', `/analysis/${analysis.id}/resume`, { token, json: { text: edited } });
    check('The edited resume is saved and re-scored', r.status === 200 && Boolean(r.body.updatedScores));
    if (r.body.updatedScores) {
      const before = r.body.originalScores;
      const after = r.body.updatedScores;
      console.log(`        compatibility ${before.compatibilityScore} -> ${after.compatibilityScore}, skill match ${before.skillMatchPercentage}% -> ${after.skillMatchPercentage}%`);
      check('Adding real skills raises the score', after.compatibilityScore > before.compatibilityScore);
    }
    r = await call('GET', `/analysis/${analysis.id}/resume/pdf`, { token });
    const isPdf = r.status === 200 && Buffer.isBuffer(r.body) && r.body.subarray(0, 4).toString() === '%PDF';
    check('The updated resume downloads as a PDF', isPdf, isPdf ? `${Math.round(r.body.length / 1024)} KB` : `status ${r.status}`);
    if (isPdf) {
      fs.writeFileSync(OUTPUT_PDF, r.body);
      console.log(`        saved to ${OUTPUT_PDF} (open it to look at the result)`);
    }

    section('7. Privacy');
    const other = await call('POST', '/auth/register', { json: { name: 'Other User', email: `selftest_other_${Date.now()}@example.com`, password } });
    r = await call('GET', `/analysis/${analysis.id}`, { token: other.body.token });
    check("Another user cannot open this user's analysis", r.status === 404);
    r = await call('GET', `/analysis/${analysis.id}/resume/pdf`, { token: other.body.token });
    check("Another user cannot download this user's resume", r.status === 404);
  } finally {
    if (KEEP) {
      console.log(`\nKept the test account ${email} (run "npm run show-data" to see it).`);
      const otherIds = (await User.find({ email: /^selftest_other_\d+@example\.com$/ }).select('_id')).map((user) => user._id);
      await User.deleteMany({ _id: { $in: otherIds } });
    } else {
      const ids = (await User.find({ email: /^selftest_(other_)?\d+@example\.com$/ }).select('_id')).map((user) => user._id);
      await ResumeAnalysis.deleteMany({ userId: { $in: ids } });
      await User.deleteMany({ _id: { $in: ids } });
      console.log('\nTemporary test accounts and their data were deleted.');
    }
    await mongoose.disconnect();
  }

  const failed = results.filter((passed) => !passed).length;
  console.log(`\nRESULT: ${results.length - failed} of ${results.length} checks passed.${failed ? ` ${failed} FAILED.` : ''}`);
  process.exit(failed ? 1 : 0);
}

main().catch((error) => {
  console.error('\nThe self-test could not finish.');
  console.error(error.cause?.code === 'ECONNREFUSED' ? 'The backend is not running. Start it with "npm run dev" and try again.' : error.message);
  process.exit(1);
});
