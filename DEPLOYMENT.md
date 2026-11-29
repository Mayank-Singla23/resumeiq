# Deploying ResumeIQ: step-by-step checklist

You will end up with:

- the code on **GitHub**
- the database on **MongoDB Atlas**
- the backend on **Vercel** (project 1, folder `server`)
- the frontend on **Vercel** (project 2, folder `client`)

Do the parts in order. Tick each box as you go. Run each command on its own.

Keep a Notepad file open and save these four things as you get them. Do not share this file with anyone.

```
New Gemini key:
Atlas connection string:
JWT secret:
Backend address:
Frontend address:
```

---

## Part 0: Check your tools (2 minutes)

- [ ] Open a terminal (PowerShell).
- [ ] Check Git is installed. It should print a version number.

```powershell
git --version
```

- [ ] Check Node is installed. It should print v20 or higher.

```powershell
node -v
```

- [ ] Tell Git who you are (only needed once on this computer). Use your own name and the email of your GitHub account.

```powershell
git config --global user.name "Your Name"
```

```powershell
git config --global user.email "you@example.com"
```

---

## Part 1: Replace the Gemini key (3 minutes)

The old key was pasted into a chat, so it must be replaced.

- [ ] Open https://aistudio.google.com/apikey and sign in.
- [ ] Find the old key, open its menu, and delete it.
- [ ] Click **Create API key**.
- [ ] Copy the new key into your Notepad file.
- [ ] Open `C:\Users\NEW\OneDrive\Desktop\ResumeIq\server\.env` in VS Code.
- [ ] Replace the value on the `GEMINI_API_KEY=` line with the new key. No spaces, no quotes.
- [ ] Save the file.

---

## Part 2: Check everything works on your PC (5 minutes)

Do not deploy something that is broken locally.

- [ ] Terminal 1: start the backend. Wait for `ResumeIQ API listening on http://localhost:5000`.

```powershell
cd C:\Users\NEW\OneDrive\Desktop\ResumeIq\server; npm start
```

- [ ] Terminal 2: run the self-test. The last line must say every check passed.

```powershell
cd C:\Users\NEW\OneDrive\Desktop\ResumeIq\server; npm run test:api
```

- [ ] If anything says FAIL, stop here and fix it first.
- [ ] Go back to Terminal 1 and press `Ctrl + C` to stop the backend.

---

## Part 3: Put the code on GitHub (10 minutes)

### 3a. Create the repository

- [ ] Open https://github.com and sign in (or create an account).
- [ ] Open https://github.com/new
- [ ] **Repository name:** `resumeiq`
- [ ] Choose **Public** or **Private**. Either works with Vercel.
- [ ] Leave **Add a README**, **.gitignore** and **license** all unticked.
- [ ] Click **Create repository**.
- [ ] Copy the address shown, which looks like `https://github.com/YOUR-USERNAME/resumeiq.git`.

### 3b. Upload the code

- [ ] Go to the project folder and start Git.

```powershell
cd C:\Users\NEW\OneDrive\Desktop\ResumeIq; git init
```

- [ ] Stage all files.

```powershell
git add .
```

- [ ] **Safety check.** This lists every staged file with `.env` in its name.

```powershell
git ls-files | Select-String "\.env"
```

- [ ] You must see only these two lines. If you see `server/.env` or `client/.env` without `.example`, stop and ask for help, because your secret key would be uploaded.

```
client/.env.example
server/.env.example
```

- [ ] Save the first version.

```powershell
git commit -m "ResumeIQ first version"
```

- [ ] Name the branch `main`.

```powershell
git branch -M main
```

- [ ] Connect to GitHub. Replace the address with yours from step 3a.

```powershell
git remote add origin https://github.com/YOUR-USERNAME/resumeiq.git
```

- [ ] Upload. A browser window may open asking you to sign in to GitHub. Sign in and allow it.

```powershell
git push -u origin main
```

- [ ] Refresh your repository page on GitHub. You should see the folders `client`, `server` and `samples`.
- [ ] Click into `server` on GitHub and confirm there is **no** file named `.env`.

---

## Part 4: Create the database on MongoDB Atlas (10 minutes)

Button names on Atlas change from time to time. If a label differs slightly, pick the closest one.

### 4a. Account and cluster

- [ ] Open https://www.mongodb.com/atlas and sign up (the Google sign-in is quickest).
- [ ] When asked to deploy a cluster, choose the **Free** option.
- [ ] Keep the suggested provider and pick a region near you (for India, Mumbai).
- [ ] Click **Create**. Wait a minute or two for it to finish.

### 4b. Database user

- [ ] In the left menu, open **Database Access**.
- [ ] Click **Add New Database User**.
- [ ] **Username:** `resumeiq`
- [ ] **Password:** click **Autogenerate Secure Password**, or type one using only letters and numbers.
- [ ] Copy the password into Notepad now. Atlas will not show it again.
- [ ] Under privileges, choose **Read and write to any database**.
- [ ] Click **Add User**.

### 4c. Allow connections

- [ ] In the left menu, open **Network Access**.
- [ ] Click **Add IP Address**.
- [ ] Click **Allow Access from Anywhere**. The box fills with `0.0.0.0/0`.
- [ ] Click **Confirm**. Wait until its status says **Active**.

### 4d. Connection string

- [ ] In the left menu, open **Database** (or **Clusters**).
- [ ] Click **Connect** on your cluster.
- [ ] Choose **Drivers**.
- [ ] Copy the string that starts with `mongodb+srv://`.
- [ ] Paste it into Notepad and make two edits:
  1. Replace `<db_password>` (or `<password>`) with the password from step 4b, without the `<` and `>`.
  2. Add `resumeiq` between the `/` and the `?`.

Before:

```
mongodb+srv://resumeiq:<db_password>@cluster0.abcde.mongodb.net/?retryWrites=true&w=majority
```

After:

```
mongodb+srv://resumeiq:YourPassword123@cluster0.abcde.mongodb.net/resumeiq?retryWrites=true&w=majority
```

---

## Part 5: Make a JWT secret (1 minute)

- [ ] Run this. It prints a long random string.

```powershell
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

- [ ] Copy the output into Notepad as your JWT secret.

---

## Part 6: Deploy the backend on Vercel (10 minutes)

- [ ] Open https://vercel.com and click **Sign Up**.
- [ ] Choose **Continue with GitHub** and allow access.
- [ ] Click **Add New...**, then **Project**.
- [ ] Find `resumeiq` in the list and click **Import**. If it is not listed, click **Adjust GitHub App Permissions** and allow that repository.
- [ ] **Project Name:** `resumeiq-api`
- [ ] **Framework Preset:** choose **Other**.
- [ ] **Root Directory:** click **Edit**, choose `server`, click **Continue**.
- [ ] Leave **Build and Output Settings** untouched.
- [ ] Open **Environment Variables** and add these five, one at a time (type the name, paste the value, click **Add**):

| Name | Value |
|---|---|
| `MONGO_URI` | Your edited Atlas string from Part 4d |
| `JWT_SECRET` | The string from Part 5 |
| `GEMINI_API_KEY` | Your new key from Part 1 |
| `GEMINI_MODEL` | `gemini-3.5-flash-lite` |
| `CLIENT_ORIGIN` | `http://localhost:5173` |

- [ ] Click **Deploy**. Wait for it to finish.
- [ ] Click **Continue to Dashboard**. Copy the address under **Domains**, such as `https://resumeiq-api.vercel.app`, into Notepad as the backend address.
- [ ] In your browser, open that address with `/api/health` on the end:

```
https://resumeiq-api.vercel.app/api/health
```

- [ ] You should see `"ok":true` and `"database":"connected"`.

If it is not right:

| What you see | What to do |
|---|---|
| `"database":"not connected: ..."` with `bad auth` | The password in `MONGO_URI` is wrong. Fix it (see "Changing a setting" in Part 10). |
| `"database":"not connected: ..."` mentioning a timeout or IP | Part 4c is not Active yet, or was skipped. |
| `"aiConfigured":false` | `GEMINI_API_KEY` is missing or misspelled. |
| A Vercel error page | Open the project, click **Logs**, and copy the red error text. |

---

## Part 7: Deploy the frontend on Vercel (5 minutes)

- [ ] On the Vercel dashboard click **Add New...**, then **Project**.
- [ ] Import the **same** `resumeiq` repository again.
- [ ] **Project Name:** `resumeiq`
- [ ] **Root Directory:** click **Edit**, choose `client`, click **Continue**.
- [ ] **Framework Preset** should now say **Vite**. If not, choose it.
- [ ] Open **Environment Variables** and add one. Use your backend address from Part 6 with `/api` on the end:

| Name | Value |
|---|---|
| `VITE_API_URL` | `https://resumeiq-api.vercel.app/api` |

- [ ] Click **Deploy**. Wait for it to finish.
- [ ] Copy the address under **Domains** into Notepad as the frontend address.

---

## Part 8: Connect the frontend and backend (3 minutes)

The backend only accepts requests from the address in `CLIENT_ORIGIN`, so it must be set to the real frontend address.

- [ ] On the Vercel dashboard, open the **resumeiq-api** project.
- [ ] Click **Settings**, then **Environment Variables**.
- [ ] Find `CLIENT_ORIGIN`, open its menu, click **Edit**.
- [ ] Replace the value with your frontend address, for example `https://resumeiq.vercel.app`. No slash at the end.
- [ ] Click **Save**.
- [ ] Click **Deployments** at the top.
- [ ] On the newest deployment, open the **...** menu and click **Redeploy**, then **Redeploy** again to confirm. Settings only take effect after a redeploy.
- [ ] Wait for it to finish.

---

## Part 9: Test the live site (10 minutes)

Open your frontend address and go through this list.

- [ ] The landing page loads.
- [ ] Sign up with a new account. (The live database starts empty.)
- [ ] You land on the dashboard.
- [ ] Log out, then log in again.
- [ ] Click **New analysis**.
- [ ] Upload `samples\sample-resume.pdf` as the resume.
- [ ] Upload `samples\sample-job-description.pdf` as the job description.
- [ ] Click **Compare and analyze**. The report opens.
- [ ] Open each tab: Overview, ATS check, Skills, AI feedback, Update resume.
- [ ] On **AI feedback**, if it says unavailable, click **Get AI feedback**.
- [ ] On **Update resume**, open the editor, change a line, click **Save and re-check score**.
- [ ] Click **Download as PDF** and open the file.
- [ ] Open **History** and confirm the analysis is listed.
- [ ] Refresh the page while on History. It should stay on History, not show a 404.
- [ ] Try your own real resume, as PDF and as DOCX.

If something fails, open the **resumeiq-api** project on Vercel, click **Logs**, repeat the action, and copy the red error text.

| Message on the site | Likely cause |
|---|---|
| "Cannot reach the server" | `VITE_API_URL` is wrong, or `CLIENT_ORIGIN` does not exactly match the frontend address (Part 8). |
| "The database cannot be reached" | The Atlas string or Network Access (Part 4). |
| "That file is too large" | The file is over 4 MB. |
| The analysis spins for a minute and fails | Gemini was slow. Try again; scores appear without AI. |

When it all works, send your teammate the frontend address.

---

## Part 10: Making changes after deployment

Yes, you can keep changing the project. Vercel watches your GitHub repository. Every time you push, both Vercel projects rebuild themselves in about a minute.

### Changing code

- [ ] Edit the files on your PC.
- [ ] Test locally (Part 2, plus a look in the browser with `npm run dev` in `client`).
- [ ] See which files changed.

```powershell
cd C:\Users\NEW\OneDrive\Desktop\ResumeIq; git status
```

- [ ] Stage the changes.

```powershell
git add .
```

- [ ] Save them with a short message that says what you did.

```powershell
git commit -m "Fix: describe the change here"
```

- [ ] Upload. Vercel redeploys automatically.

```powershell
git push
```

- [ ] Open the Vercel dashboard and wait for both projects to show **Ready**. Then recheck the live site.

### Changing a setting (key, database string, model)

Settings are not in the code, so pushing does not change them.

- [ ] Open the project on Vercel, then **Settings**, then **Environment Variables**.
- [ ] Edit the value and **Save**.
- [ ] Go to **Deployments**, open the **...** menu on the newest one, and click **Redeploy**.

Note: `VITE_API_URL` belongs to the **frontend** project. Everything else belongs to the **backend** project.

### If a change breaks the live site

- [ ] Open the project on Vercel, then **Deployments**.
- [ ] Find the last deployment that worked, open its **...** menu, and choose **Promote to Production** (or **Instant Rollback**).
- [ ] Fix the problem on your PC, then push again.

### Rules to keep

- Never put the Gemini key, the Atlas string or the JWT secret in a code file. They live in `server/.env` on your PC and in Vercel's settings.
- Always test locally before `git push`.
- Your PC and the live site use different databases. Accounts made on one do not exist on the other.
- When your teammate reports a bug, reproduce it on your PC first, fix it, test, then push.

---

## Commands to remember

| What | Command |
|---|---|
| Start backend (stable, for demos) | `cd C:\Users\NEW\OneDrive\Desktop\ResumeIq\server; npm start` |
| Start backend (restarts on edits) | `cd C:\Users\NEW\OneDrive\Desktop\ResumeIq\server; npm run dev` |
| Start frontend | `cd C:\Users\NEW\OneDrive\Desktop\ResumeIq\client; npm run dev` |
| Test backend, no AI quota used | `cd C:\Users\NEW\OneDrive\Desktop\ResumeIq\server; npm run test:api` |
| Test backend with Gemini | `cd C:\Users\NEW\OneDrive\Desktop\ResumeIq\server; npm run test:api -- --ai` |
| Show stored users and analyses | `cd C:\Users\NEW\OneDrive\Desktop\ResumeIq\server; npm run show-data` |
| Publish changes | `git add .` then `git commit -m "message"` then `git push` |
