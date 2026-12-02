/**
 * The Express app: middleware and routes, with no "listen" call.
 *
 * It is used in two ways:
 *   - server.js     starts it on your computer (npm run dev / npm start)
 *   - api/index.js  hands it to Vercel, which runs it as a serverless function
 */
require('dotenv').config({ quiet: true });

const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const connectDB = require('./config/db');
const authRoutes = require('./routes/authRoutes');
const analysisRoutes = require('./routes/analysisRoutes');
const errorHandler = require('./middleware/errorHandler');

const app = express();

// Only the React app's address may call this API from a browser.
// Several addresses can be listed, separated by commas.
const allowedOrigins = (process.env.CLIENT_ORIGIN || 'http://localhost:5173')
  .split(',')
  .map((origin) => origin.trim().replace(/\/+$/, ''))
  .filter(Boolean);

// Hosting services (Vercel, Render and others) put a proxy in front of the app.
// This tells Express to read the visitor's real IP address from that proxy,
// which the rate limiters below need. It is off on your own computer.
if (process.env.NODE_ENV === 'production' || process.env.VERCEL || process.env.RENDER) {
  app.set('trust proxy', 1);
}

app.use(helmet());
// exposedHeaders lets the browser read the PDF file name the server suggests.
app.use(cors({ origin: allowedOrigins, exposedHeaders: ['Content-Disposition'] }));
app.use(express.json({ limit: '1mb' }));

// Slows down password guessing: 30 auth requests per 15 minutes per IP.
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: 'Too many attempts. Please wait a few minutes and try again.' },
});

// Each analysis calls Gemini, so cap how often one IP can start one.
const analysisLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 10,
  standardHeaders: true,
  legacyHeaders: false,
  // One-click edits are cheap text changes, so they are not counted here.
  skip: (req) => req.method !== 'POST' || /\/resume\/(suggestions|apply)$/.test(req.path),
  message: { message: 'You are running analyses too quickly. Wait a minute and try again.' },
});

app.get('/', (req, res) => {
  res.json({ service: 'resumeiq-api', health: '/api/health' });
});

// Health check. It also reports whether the database can be reached, which is
// the first thing to look at when a deployment misbehaves.
app.get('/api/health', async (req, res) => {
  let database = 'connected';
  try {
    await connectDB();
  } catch (error) {
    // Say what kind of problem it is, without printing server names or settings.
    const text = String(error.message || '');
    const kind = /auth/i.test(text) ? 'the username or password in MONGO_URI was rejected'
      : /not set|only works on your own computer/i.test(text) ? text
        : /ENOTFOUND|querySrv/i.test(text) ? 'the address in MONGO_URI could not be found'
          : /timed out|whitelist|IP/i.test(text) ? 'the database did not answer (check Network Access in Atlas)'
            : 'see the server logs';
    console.error('Health check: database not connected:', text);
    database = `not connected: ${kind}`;
  }
  res.json({
    ok: database === 'connected',
    service: 'resumeiq-api',
    database,
    aiConfigured: Boolean(process.env.GEMINI_API_KEY),
    emailConfigured: Boolean(process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS),
  });
});

// Every real route needs the database. On your computer it is already
// connected by server.js. On Vercel there is no start-up step, so the first
// request connects and later requests reuse that connection.
app.use('/api', async (req, res, next) => {
  if (!process.env.JWT_SECRET) {
    return res.status(500).json({ message: 'The server is missing its JWT_SECRET setting.' });
  }
  try {
    await connectDB();
    return next();
  } catch (error) {
    console.error('Database connection failed:', error.message);
    return res.status(503).json({ message: 'The database cannot be reached right now. Please try again in a moment.' });
  }
});

app.use('/api/auth/login', authLimiter);
app.use('/api/auth/register', authLimiter);
app.use('/api/auth/forgot-password', authLimiter);
app.use('/api/auth/reset-password', authLimiter);
app.use('/api/auth/change-password', authLimiter);
app.use('/api/auth', authRoutes);
app.use('/api/analysis', analysisLimiter, analysisRoutes);

app.use((req, res) => {
  res.status(404).json({ message: 'That API route does not exist.' });
});

app.use(errorHandler);

module.exports = app;
