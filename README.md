# ResumeIQ

AI-Powered Resume Evaluation and Job Compatibility Assessment Platform.

Upload a resume (PDF or DOCX), paste a job description, and get:

- three explainable scores: job compatibility, estimated ATS compatibility, and skill match
- the skills you match and the skills you are missing
- written feedback from Google Gemini: strengths, weaknesses, why each missing skill matters, rewrites of your existing content, and project ideas
- a saved history of every analysis, with side-by-side comparison

- a **skill evidence check**: for each matched skill, whether your resume only lists it or proves it in a project or experience line
- a **what-if simulator**: tick the missing skills you plan to learn and see what your scores would become

> The scores are estimates calculated by this project. They are not results from any employer's applicant tracking system.

## Tech stack

| Layer | Technology |
|---|---|
| Frontend | React 19, Vite, Tailwind CSS 4, React Router, Axios, Recharts, Lucide |
| Backend | Node.js, Express 5, Multer, JWT, bcryptjs, Helmet |
| Database | MongoDB with Mongoose |
| AI | Google Gemini through the official `@google/genai` SDK |
| Parsing | `pdf-parse` for PDF, `mammoth` for DOCX |

## Run it

You need Node.js 20 or newer. Open two terminals.

**Terminal 1: backend**

```
cd server
npm install
npm run dev
```

The API starts on http://localhost:5000. The first start downloads MongoDB (see "Database" below), which can take a few minutes.

**Terminal 2: frontend**

```
cd client
npm install
npm run dev
```

Open http://localhost:5173, create an account, and run an analysis. The `samples/` folder has a resume and a job description you can test with.

## Configuration

Settings live in `server/.env`. Copy `server/.env.example` if the file is missing.

| Variable | Meaning |
|---|---|
| `PORT` | API port. Default 5000. |
| `MONGO_URI` | `local`, or a MongoDB connection string. |
| `JWT_SECRET` | Long random string that signs login tokens. |
| `GEMINI_API_KEY` | Your Gemini key. Leave empty to run without AI feedback. |
| `GEMINI_MODEL` | Default `gemini-2.5-flash`. |
| `CLIENT_ORIGIN` | Address of the React app, for CORS. |
| `MAX_FILE_SIZE_MB` | Upload limit. Default 5. |

### Gemini API key

1. Go to https://aistudio.google.com/apikey and sign in.
2. Create an API key and copy it.
3. Paste it into `server/.env` as `GEMINI_API_KEY=your-key`.
4. Restart the backend.

Without a key the app still works. You get scores, skills and rule-based strengths and weaknesses, with a notice that AI feedback is off.

### Forgot password emails

By default no email is sent. The reset link is printed in the backend terminal, which is enough for development and a demo.

To send real emails, fill in the `SMTP_*` settings in `server/.env`. For Gmail use `SMTP_HOST=smtp.gmail.com`, `SMTP_PORT=587`, your address as `SMTP_USER`, and a Google "app password" as `SMTP_PASS`.

### Database

`MONGO_URI=local` starts a real MongoDB process for you, with no installation. Data is stored in `.resumeiq-data` inside your user folder, so it survives restarts.

While the backend is running you can look at the stored data in two ways:

- Run `npm run show-data` in `server/` (in a second terminal). It prints every user and analysis.
- Install MongoDB Compass and connect to `mongodb://127.0.0.1:27017`. Open the `resumeiq` database.

Signing up adds one document to the `users` collection: name, email, a bcrypt hash of the password, and the date. Logging in stores nothing new. It checks the password against the hash and returns a token.

To use MongoDB Atlas instead:

1. Create a free cluster at https://www.mongodb.com/atlas.
2. Add a database user, and allow your IP address under Network Access.
3. Copy the connection string and set it in `server/.env`:
   `MONGO_URI=mongodb+srv://USER:PASSWORD@cluster0.xxxxx.mongodb.net/resumeiq`

## How the scores are calculated

Gemini never produces a score. All numbers come from `server/services/scoringService.js`, and the weights are in `server/config/scoringWeights.js`.

Four parts are each scored from 0 to 100:

| Part | How it is measured |
|---|---|
| Skill match | Skills from the dictionary found in the job description, and the share of them also found in the resume. |
| Keywords | The 20 most frequent job terms (after removing common words and skills), and the share found in the resume. |
| Experience | Three checks: degree asked for and present, years asked for and shown, role words such as "developer" or "intern". |
| Structure | Six sections: contact details, summary, experience, education, skills, projects. |

They are combined as:

```
Job compatibility = skill × 0.50 + keywords × 0.25 + experience × 0.15 + structure × 0.10
Skill match %     = matched skills ÷ skills found in the job description
```

### Estimated ATS score

No vendor publishes its ATS formula, so no tool can report an official ATS score. ResumeIQ instead checks the resume against about 25 concrete rules that follow from how these systems work (parse the file, match it to a search, show it to a recruiter). Each rule reports pass, warning or fail, what was found, and how to fix it. The rules are in `server/services/atsRules.js`.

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

The same resume and job description always give the same scores. Every analysis stores the weights and the evidence it used, so results can be audited and compared later.

Run `npm run check` in `server/` to test the scoring logic.

To recognise a new skill, add one line to `server/services/skillDictionary.js`.

## Project structure

```
ResumeIq/
├── client/                  React app
│   └── src/
│       ├── api/             Axios instance and API calls
│       ├── components/      Layouts, score ring, shared UI
│       ├── context/         Login state, light/dark theme
│       ├── pages/           Landing, Login, Register, Dashboard, Analyze, Results, History
│       └── utils/           Formatting helpers
├── server/                  Express API
│   ├── config/              Database connection, scoring weights
│   ├── controllers/         Read the request, send the response
│   ├── middleware/          JWT check, upload rules, error handler
│   ├── models/              User, ResumeAnalysis
│   ├── routes/              URL to controller mapping
│   ├── services/            Parsing, skill dictionary, scoring, Gemini, analysis pipeline
│   ├── scripts/             Scoring self-check
│   └── utils/
└── samples/                 Test resume and job description
```

## API

All `/api/analysis` routes need the header `Authorization: Bearer <token>`.

| Method | Route | Purpose |
|---|---|---|
| POST | `/api/auth/register` | Create an account. Returns a token. |
| POST | `/api/auth/login` | Log in. Returns a token. |
| POST | `/api/auth/forgot-password` | Create a one-time reset link for an email. |
| POST | `/api/auth/reset-password` | Set a new password using a reset token. |
| GET | `/api/auth/me` | The logged-in user. |
| POST | `/api/auth/logout` | Log out. Cancels the account's tokens on the server. |
| POST | `/api/analysis` | Run an analysis. Multipart form: `resume`, `jobDescription`, optional `jobTitle`. |
| POST | `/api/analysis/extract-text` | Read the text of a job description file (PDF or DOCX). Nothing is saved. |
| GET | `/api/analysis` | List your analyses. |
| GET | `/api/analysis/:id` | One full report. |
| DELETE | `/api/analysis/:id` | Delete a report. |
| GET | `/api/analysis/:id/resume` | The resume text, for the editor. |
| PUT | `/api/analysis/:id/resume` | Save edited resume text and re-score it against the same job. |
| GET | `/api/analysis/:id/resume/pdf` | Download the current resume text as a PDF. |
| GET | `/api/health` | Server status. |

Errors always have the shape `{ "message": "..." }`.

## Security and data handling

- Passwords are hashed with bcrypt and never returned by the API.
- Passwords need 8 or more characters with an uppercase letter, a lowercase letter, a number and a special character. The signup page shows this as a live checklist, and the server enforces it.
- Forgot password uses a random one-time link that expires after 15 minutes. Only a hash of the token is stored. Changing the password logs out all older sessions.
- Login uses JWTs that expire after 7 days.
- Every analysis query filters by the logged-in user's id, so one user cannot read or delete another user's reports.
- Uploads are limited to PDF and DOCX, checked by extension, MIME type and the file's first bytes, and capped at 5 MB.
- **The uploaded file is never written to disk.** It is read in memory and discarded. Only the extracted text and the results are saved.
- The extracted resume text is stored for later re-evaluation but is never sent back to the browser. Deleting an analysis removes it.
- The Gemini key stays on the server. Resume text and the job description are sent to Google's Gemini API to generate feedback.
- Login and analysis routes are rate limited.

## Design and theming

- Light and dark themes, switched with the sun/moon button. The first visit follows the device setting, and the choice is remembered.
- All colours are variables in `client/src/index.css`. The dark theme only changes the variable values, so components need no separate dark styles. To rebrand the app, change the `--color-brand-*` values there.
- Animations (page fade-in, scroll reveal, score rings, hover lift) are switched off for people whose device asks for reduced motion.

## Testing the backend

With the backend running (`npm run dev` in `server/`), open a second terminal in `server/`:

- `npm run test:api` runs the whole journey and prints PASS or FAIL for each step: sign up, storage in MongoDB, logout, login, resume and job description upload, suggestions, resume update, PDF download, and privacy between users. It deletes its temporary account afterwards. Add `-- --keep` to keep the account.
- `npm run show-data` prints the users and analyses stored in the database.
- `npm run check` tests the scoring formula on its own.

## Known limits

- Scanned or image-only PDFs have no text to extract. The app reports this and asks for a text-based file.
- Skill detection uses a fixed dictionary, so a skill that is not in the list is not recognised.
- Keyword matching is word-based and does not understand synonyms.
- The login token is kept in the browser's local storage, which is acceptable for a project demo but not for a production service.

## Future work

Personalised learning roadmaps, resume version tracking, mock interview preparation, company-specific optimisation, and career readiness analytics.

## Deployment on Vercel

The project deploys as two Vercel projects from the same GitHub repository, with MongoDB Atlas as the database.

| Vercel project | Root Directory | Environment variables |
|---|---|---|
| Backend (API) | `server` | `MONGO_URI` (Atlas string), `JWT_SECRET`, `GEMINI_API_KEY`, `GEMINI_MODEL`, `CLIENT_ORIGIN` (the frontend address) |
| Frontend | `client` | `VITE_API_URL` (the backend address followed by `/api`) |

How it works: `server/api/index.js` exports the Express app, and `server/vercel.json` sends every request to it, so Vercel runs the API as one serverless function. `server/server.js` is only used on your own computer. `MONGO_URI=local` does not work on Vercel.

Limits to know: Vercel accepts requests up to 4.5 MB, so uploads are capped at 4 MB. Each request may run for up to 60 seconds. The rate limiters count per function instance, so they are weaker than on a single server.
