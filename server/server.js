/**
 * Starts the API on your own computer:  npm run dev   or   npm start
 * (On Vercel this file is not used. See api/index.js.)
 */
const app = require('./app');
const connectDB = require('./config/db');

const port = Number(process.env.PORT || 5000);

async function start() {
  if (!process.env.JWT_SECRET) {
    throw new Error('Missing JWT_SECRET in server/.env');
  }

  await connectDB();
  app.listen(port, () => {
    console.log(`ResumeIQ API listening on http://localhost:${port}`);
    if (!process.env.GEMINI_API_KEY) {
      console.log('Note: GEMINI_API_KEY is empty, so analyses will show scores without AI feedback.');
    }
  });
}

start().catch((error) => {
  console.error('Server failed to start.');
  console.error(error.message);
  process.exit(1);
});
