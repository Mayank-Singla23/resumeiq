# ResumeIQ

AI-Powered Resume Evaluation and Job Compatibility Assessment Platform.

Upload a resume and a job description (PDF or DOCX). ResumeIQ compares the two, scores the match with a formula you can inspect, shows exactly what to change and where, and lets you apply many of those changes with one click and download the updated resume.

> The scores are estimates calculated by this project. They are not results from any employer's applicant tracking system.

## What it does

**Analysis**

- Three scores: job compatibility, estimated ATS score, and skill match percentage
- Matched and missing skills, and matched and missing keywords
- **ATS rule check:** about 25 rules, each marked pass, warning or fail, with what was found and how to fix it
- **Skill evidence check:** for each matched skill, whether the resume only lists it or proves it in a project or experience line
- **What-if simulator:** tick the skills you plan to learn and see how the scores would change
- **Placement guide:** where on the resume to add, move or rewrite each thing
- Pros, cons, what is missing, what to add and what to improve, in plain words

**AI feedback (Google Gemini)**

- Overall feedback and a section-by-section review
- Why each missing skill matters and an honest way to gain it
- Rewrites of existing lines, a suggested summary, project ideas and next steps
- The AI is told never to suggest claiming skills, jobs or results the candidate does not have

**Resume editor**

- One-click changes: move a section, regroup the skills list, add or replace the summary, swap a line for a clearer one, add a missing skill (after the user confirms it is true)
- Undo, and a "what changed" list with copy buttons, for making the same edits in your own file
- Save and re-check the score against the same job
- Download the updated resume as a PDF or an editable Word file, in two designs (Classic and Elegant)
- Save the edited resume as a new analysis, so History shows version 1, version 2 and so on

**Accounts**

- Sign up, log in, log out, change password, and forgot password by email
- Analysis history with search, side-by-side comparison and delete
- Light and dark theme

## Tech stack

| Layer | Technology |
|---|---|
| Frontend | React 19, Vite, Tailwind CSS 4, React Router, Axios, Recharts, Lucide |
| Backend | Node.js, Express 5, Multer, JWT, bcryptjs, Helmet, express-rate-limit |
| Database | MongoDB (Atlas) with Mongoose |
| AI | Google Gemini through the official `@google/genai` SDK |
| Reading files | `unpdf` for PDF, `mammoth` for DOCX |
| Creating files | `pdf-lib` for PDF, `docx` for Word |
| Email | Nodemailer (SMTP) |

## Run it on your computer

You need Node.js 20 or newer. Open two terminals.

**Terminal 1: backend**

```
cd server
npm install
npm start
```

The API starts on http://localhost:5000. Open http://localhost:5000/api/health to check it: it reports whether the database, AI and email are configured.

**Terminal 2: frontend**

```
cd client
npm install
npm run dev
```

Open http://localhost:5173. The `samples/` folder has a resume and a job description to test with.

Stop the backend with `Ctrl + C` before starting it again. Two backends running at once will both appear to start, but only the older one answers.

`npm run dev` in `server/` restarts the backend whenever a file changes. Use `npm start` for demos.

## Configuration

Settings live in `server/.env`. Copy `server/.env.example` to start. This file is never uploaded to Git.

| Variable | Meaning |
|---|---|
| `PORT` | API port. Default 5000. |
| `MONGO_URI` | MongoDB connection string, or `local` (see below). |
| `JWT_SECRET` | Long random string that signs login tokens. |
| `GEMINI_API_KEY` | Your Gemini key. Leave empty to run without AI feedback. |
| `GEMINI_MODEL` | The model tried first. Default `gemini-3.5-flash-lite`. |
| `GEMINI_FALLBACK_MODELS` | Models tried next if the first is retired or busy. |
| `CLIENT_ORIGIN` | Address of the frontend. Used for CORS and for the link in reset emails. |
| `MAX_FILE_SIZE_MB` | Upload limit. Default 4. |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS` | Email account used to send password reset emails. |

The frontend has one setting, `VITE_API_URL` in `client/.env`, which is the backend address followed by `/api`.

### Database

For MongoDB Atlas, create a free cluster, add a database user, allow access from anywhere under Network Access, and copy the connection string. Add the database name before the `?`:

```
MONGO_URI=mongodb+srv://USER:PASSWORD@cluster0.xxxxx.mongodb.net/resumeiq?retryWrites=true&w=majority
```

`MONGO_URI=local` starts a MongoDB process on your own computer with no installation, storing data in `.resumeiq-data` in your user folder. It does not work on Vercel.

### Gemini

Create a key at https://aistudio.google.com/apikey and set `GEMINI_API_KEY`. Without a key the app still gives scores, the ATS check and rule-based feedback.

Google retires model names and the free tier can be busy, so the backend tries a short list of models in order. If none answers, the report is saved without AI feedback and the user can press **Get AI feedback** later.

### Email (forgot password)

Without SMTP settings, the reset link is printed in the backend terminal. To send real emails with Gmail:

1. Turn on 2-Step Verification for the Google account.
2. Create an app password at https://myaccount.google.com/apppasswords.
3. Set `SMTP_HOST=smtp.gmail.com`, `SMTP_PORT=587`, `SMTP_USER` to the Gmail address, and `SMTP_PASS` to the 16-letter app password without spaces.

The Gmail account is only the sender. The email goes to the address the user types on the Forgot password page, if an account exists for it. Check the settings with `npm run test:email`.

## How the scores are calculated

Gemini never produces a score. All numbers come from `server/services/scoringService.js` and `server/services/atsRules.js`, and the weights are in `server/config/scoringWeights.js`. The same resume and job description always give the same scores, and every analysis stores the weights and evidence it used.

### Job compatibility

| Part | How it is measured |
|---|---|
| Skill match | Skills from the dictionary found in the job description, and the share of them also found in the resume |
| Keywords | The 20 most frequent job terms (after removing common words and skills), and the share found in the resume |
| Experience | Degree asked for and present, years asked for and shown, role words such as "developer" or "intern" |
| Structure | Contact details, summary, experience, education, skills, projects |

```
Job compatibility = skill × 0.50 + keywords × 0.25 + experience × 0.15 + structure × 0.10
Skill match %     = matched skills ÷ skills found in the job description
```

### Estimated ATS score

No vendor publishes its ATS formula, so no tool can report an official ATS score. ResumeIQ checks the resume against concrete rules that follow from how these systems work: parse the file, match it to a search, show it to a recruiter.

| Group | Weight | Examples of rules |
|---|---|---|
| Readable by software | 25% | Text can be extracted, enough text per page, no icon-font symbols, email and phone found, contact details at the top, sensible length, single-column layout |
| Standard structure | 20% | Experience, Education, Skills, Summary and Projects headings, consistent dates |
| Match with this job | 40% | Required skills present, wording matches the posting, job title words present, skills shown in use, education and experience requirements |
| Content quality | 15% | Action verbs, results backed by numbers, no vague phrases, no first-person pronouns |

```
Group score         = weighted share of that group's rules satisfied (0 to 100)
Estimated ATS score = sum of group score × group weight
```

To recognise a new skill, add one line to `server/services/skillDictionary.js`.

## Project structure

```
ResumeIq/
├── client/                    React app
│   ├── public/                favicon
│   └── src/
│       ├── api/               Axios instance and API calls
│       ├── components/        Layout, report panels, resume editor, shared UI
│       ├── context/           Login state, theme, pop-up messages and dialogs
│       ├── pages/             Landing, Login, Register, Forgot/Reset/Change password,
│       │                      Dashboard, Analyze, Results, History
│       └── utils/             Formatting, password rules, text comparison
├── server/                    Express API
│   ├── api/index.js           Entry point on Vercel
│   ├── app.js                 The Express app (routes and middleware)
│   ├── server.js              Entry point on your computer
│   ├── config/                Database connection, scoring weights
│   ├── controllers/           Read the request, send the response
│   ├── middleware/            JWT check, upload rules, error handler
│   ├── models/                User, ResumeAnalysis
│   ├── routes/                URL to controller mapping
│   ├── services/              Parsing, skills, scoring, ATS rules, placement guide,
│   │                          one-click edits, Gemini, PDF, Word, email
│   ├── scripts/               Self-tests and helpers
│   └── utils/
├── samples/                   Test resume and job description
└── DEPLOYMENT.md              Step-by-step deployment checklist
```

## API

All `/api/analysis` routes need the header `Authorization: Bearer <token>`. Errors always have the shape `{ "message": "..." }`.

**Accounts**

| Method | Route | Purpose |
|---|---|---|
| POST | `/api/auth/register` | Create an account. Returns a token. |
| POST | `/api/auth/login` | Log in. Returns a token. |
| GET | `/api/auth/me` | The logged-in user. |
| POST | `/api/auth/logout` | Log out. Cancels the account's tokens on the server. |
| POST | `/api/auth/change-password` | Change password. Needs the current password. |
| POST | `/api/auth/forgot-password` | Email a one-time reset link. |
| POST | `/api/auth/reset-password` | Set a new password using a reset token. |

**Analysis**

| Method | Route | Purpose |
|---|---|---|
| POST | `/api/analysis` | Run an analysis. Multipart form: `resume`, `jobDescription`, optional `jobTitle`. |
| POST | `/api/analysis/extract-text` | Read the text of a job description file. Saves nothing. |
| GET | `/api/analysis` | List your analyses. |
| GET | `/api/analysis/:id` | One full report. |
| POST | `/api/analysis/:id/ai` | Ask Gemini again for a report without AI feedback. |
| DELETE | `/api/analysis/:id` | Delete a report. |

**Resume editor**

| Method | Route | Purpose |
|---|---|---|
| GET | `/api/analysis/:id/resume` | The resume text and the available designs. |
| POST | `/api/analysis/:id/resume/suggestions` | One-click changes available for the given text. Saves nothing. |
| POST | `/api/analysis/:id/resume/apply` | Apply one suggestion to the given text and return the result. Saves nothing. |
| PUT | `/api/analysis/:id/resume` | Save the edited text and re-score it against the same job. |
| GET | `/api/analysis/:id/resume/pdf?template=classic` | Download as PDF. |
| GET | `/api/analysis/:id/resume/docx?template=classic` | Download as Word. |
| POST | `/api/analysis/:id/reanalyse` | Save the edited resume as a new analysis (next version). |

`GET /api/health` reports the state of the database, AI and email settings.

## Testing

With the backend running, open a second terminal in `server/`:

| Command | What it does |
|---|---|
| `npm run test:api` | Runs the whole journey and prints PASS or FAIL for each step: sign up, storage in MongoDB, logout, login, upload, suggestions, resume update, PDF download, privacy between users. Uses no AI quota. Deletes its temporary account afterwards. |
| `npm run test:api -- --ai` | The same, including a real Gemini call. |
| `npm run test:email` | Checks that the email account accepts the login. Add `-- you@example.com` to send a test email. |
| `npm run check` | Tests the scoring formula on its own. |
| `npm run show-data` | Prints the users and analyses stored in the database. |

## Security and data handling

- Passwords are hashed with bcrypt and never returned by the API. They need 8 or more characters with an uppercase letter, a lowercase letter, a number and a special character.
- Login uses JWTs that expire after 7 days. Logging out, changing or resetting the password cancels older tokens on the server.
- Forgot password uses a random one-time link that expires after 15 minutes. Only a hash of the token is stored, and the reply is the same whether or not the email has an account.
- Every analysis query filters by the logged-in user's id, so one user cannot read, edit, download or delete another user's reports.
- Uploads are limited to PDF and DOCX, checked by extension, MIME type and the file's first bytes, and capped at 4 MB.
- **Uploaded files are never written to disk.** They are read in memory and discarded. Only the extracted text and the results are saved.
- Resume text is capped at 50,000 characters, each account at 30 analyses per day, and login attempts are rate limited.
- The extracted resume text is stored so the editor works without re-uploading. It is only sent to its owner, and deleting an analysis removes it.
- The Gemini key stays on the server. Resume text and the job description are sent to Google's Gemini API to generate feedback.

## Deployment

The project runs as two Vercel projects from one GitHub repository, with MongoDB Atlas as the database. `DEPLOYMENT.md` has the full checklist.

| Vercel project | Root Directory | Environment variables |
|---|---|---|
| Backend (API) | `server` | `MONGO_URI`, `JWT_SECRET`, `GEMINI_API_KEY`, `GEMINI_MODEL`, `CLIENT_ORIGIN`, and the four `SMTP_` settings |
| Frontend | `client` | `VITE_API_URL` (the backend address followed by `/api`) |

`server/api/index.js` exports the Express app, and `server/vercel.json` sends every request to it, so Vercel runs the API as one serverless function. After changing an environment variable on Vercel, redeploy for it to take effect.

## Known limits

- Scanned or image-only PDFs have no text to extract. The app reports this and asks for a text-based file.
- Some PDFs store their text out of reading order (columns, side panels). The app puts the name and contact details back on top and rejoins broken sentences, but other lines can still land in the wrong place and need a manual edit.
- The downloaded PDF and Word files use a new single-column layout. Text inside an existing PDF cannot be edited and re-flowed reliably, so the original design is not kept. The "what changed" list exists for making the same edits in your own file.
- Downloaded PDFs support Latin characters only.
- Skill detection uses a fixed dictionary that is mostly software skills. A skill that is not in the list is not recognised.
- Keyword matching is word-based and does not understand synonyms.
- On Vercel the rate limiters count per function instance, so they are weaker than on a single server.
- Signup does not verify that the email address is real.
- The login token is kept in the browser's local storage, which is acceptable for a project demo but not for a production service.

## Future work

Email verification at signup, personalised learning roadmaps, mock interview preparation, company-specific optimisation, a wider skill dictionary for non-software roles, and an evaluation of the scores against human judgement.
