/**
 * Prints what is stored in the database: every signed-up user and their analyses.
 * Run with:  npm run show-data
 *
 * With MONGO_URI=local the backend must be running (npm run dev) in another
 * terminal, because the backend is what starts the local MongoDB.
 */
require('dotenv').config();
const mongoose = require('mongoose');
const User = require('../models/User');
const ResumeAnalysis = require('../models/ResumeAnalysis');

async function main() {
  const configured = (process.env.MONGO_URI || '').trim();
  const uri = configured === 'local' ? 'mongodb://127.0.0.1:27017/resumeiq' : configured;

  await mongoose.connect(uri, { serverSelectionTimeoutMS: 4000 });

  // "+password" asks for the field that is normally hidden, to show it is a hash.
  const users = await User.find().select('+password').sort({ createdAt: 1 }).lean();
  console.log(`\nUSERS (${users.length})  - collection "users"`);
  console.table(users.map((user) => ({
    name: user.name,
    email: user.email,
    'password (bcrypt hash)': `${user.password.slice(0, 22)}...`,
    signedUp: user.createdAt.toISOString().slice(0, 16).replace('T', ' '),
  })));

  const analyses = await ResumeAnalysis.find().sort({ createdAt: 1 }).populate('userId', 'email').lean();
  console.log(`\nANALYSES (${analyses.length})  - collection "resumeanalyses"`);
  console.table(analyses.map((row) => ({
    user: row.userId?.email || '(deleted user)',
    jobTitle: row.jobTitle.slice(0, 32),
    file: row.resumeFileName.slice(0, 24),
    compatibility: row.compatibilityScore,
    ats: row.atsScore,
    'skill %': row.skillMatchPercentage,
    date: row.createdAt.toISOString().slice(0, 10),
  })));

  await mongoose.disconnect();
}

main().catch((error) => {
  console.error('Could not read the database.');
  console.error(error.message);
  console.error('If MONGO_URI=local, start the backend first with "npm run dev" and keep it running.');
  process.exit(1);
});
