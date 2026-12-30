# WiNGHacks Website Documentation

Updated in the original Google Doc. Four historical screenshots remain there; this text copy does not embed them. Live account access and service settings still need confirmation.

## How the website works

Updated December 20, 2026. These notes explain the current code and how to run it. Check the service dashboards for live settings, costs, and account access. The older screenshots below show where to look; they may not match today’s dashboard.

- React is the website people use in their browser. Render hosts it.

- Express is the backend: it checks requests and reads or saves data. It runs as a separate Render service.

- Clerk handles sign-in. MongoDB Atlas stores applications and attendance information.

- cron-job.org starts a GitHub workflow on a schedule. That workflow runs the email worker, which reads MongoDB and sends mail through Gmail.

A normal request goes from the browser to the backend, then to MongoDB. Emails take a separate path through GitHub, so a Gmail problem does not stop someone submitting an application.

## Getting started

- Clone the GitHub repository. GitHub Desktop is fine if you prefer it to Git commands.

- Install Node.js 22.x. Use npm ci in each app folder to install the versions saved in the lockfile.

- Ask the webmaster for access to the services you need. The login guide is at the bottom of this document.

- Use the development database and Clerk test account settings for local work. Keep two-step verification turned on.

## Frontend

The frontend uses React and [Vite](https://github.com/WiNGHacks/WiNGHacks-Website/blob/main/front-end/vite.config.mjs). Vite has replaced Create React App, but the environment variable names and build folder have stayed the same.

Create front-end/.env.local using front-end/.env.example. Set up the backend files below as well: the startup check compares both apps.

```text
REACT_APP_CLERK_PUBLISHABLE_KEY=<CLERK_TEST_PUBLISHABLE_KEY>
REACT_APP_API_BASE_URL=http://localhost:8081
REACT_APP_PORTAL_ADMIN_ONLY=false
```

Open a terminal and run:

```text
cd front-end
npm ci
npm start
```

Open http://localhost:3000. The frontend talks to the local backend at http://localhost:8081. Startup stops if it finds production settings or mismatched Clerk test keys.

npm run build checks the code and creates the build folder. Frontend environment changes need a new build. Leave REACT_APP_APPLICATION_FORM blank to use the built-in signup flow; set it only to send the public Apply button to an external form.

For the existing hosted staging setup, use npm run start:staging and the staging API https://winghacks-website-z1tf.onrender.com. Staging is a separate test environment.

## Backend

### Running the backend locally

Create back-end/.env and the ignored back-end/.env.development.local file. Use back-end/.env.example for the full list of setting names. Get the real values through the team’s private handoff.

- DB_URI must point to DevCluster and the hackathon_dev database. Set EXPECTED_DB_NAME=hackathon_dev and EXPECTED_DB_HOST to the approved cluster hostname.

- Use Clerk test keys from the same instance as the frontend: CLERK_PUBLISHABLE_KEY and CLERK_SECRET_KEY.

- Set FRONT_END_URL and ALLOWED_ORIGINS to http://localhost:3000.

- Set the season and application/preview settings. DECISION_RELEASE_AT and RSVP_DEADLINE need dates with a timezone, for example an ISO date ending in Z or -05:00.

In a second terminal, run:

```text
cd back-end
npm ci
npm run dev
```

The local backend uses port 8081. Run one backend process at a time. npm run dev checks the database and Clerk settings before starting; Render uses npm start instead.

Before the first start against a new approved database, run npm run applications:preview. Review the planned database changes, then use npm run applications:prepare to create the required rules and indexes.

The old EMAIL_PASSWORD, LOGIN_URL, JWT_SECRET, and DEV_EMAIL_VERIFICATION settings are no longer used. Gmail keys are needed only by a worker or a deliberate email test.

### MongoDB Atlas

Choose the correct Atlas project and database before opening records:

- Production: WiNGHacks Production / Cluster0 / hackathon_db.

- Development: WiNGHacks Development / DevCluster / hackathon_dev.

- Staging: hackathon_staging, with Clerk test keys and test-only email handling.

The older screenshot below shows the Atlas navigation:

Open the right cluster and choose Browse Collections. The screenshot below is an older example:

MongoDB has four main collections. A collection is a group of records:

- users: each person’s profile, organizer access, application status, and RSVP choice. Clerk handles their login.

- applications: answers, resume PDF, saved version number, submission status, and organizer reviews.

- rsvp: attendance details for people who said yes. Saying no removes any earlier yes-details.

- email_jobs: emails waiting to send, their send time, attempts, and results.

The backend checks the required database indexes before it starts. Related changes, such as saving an RSVP and queuing its email, are saved together in a transaction.

A resume PDF is required to submit and must be at most 512 KiB. It is stored in MongoDB. Users download it through a protected backend route.

Check Atlas directly for its backup settings and which servers may connect. Those live settings are not confirmed by this document.

### Deploying on Render

[Render](https://render.com/docs/static-sites) has two services: the frontend Static Site and the backend Web Service.

- Frontend: root folder front-end; Node 22.x; build command npm ci && npm run build; publish folder build. Install development dependencies too, because the build needs Vite.

Keep the [SPA rewrite](https://render.com/docs/redirects-rewrites) from /* to /index.html so links such as /portal open correctly.

- Frontend settings: REACT_APP_CLERK_PUBLISHABLE_KEY, REACT_APP_API_BASE_URL, REACT_APP_PORTAL_ADMIN_ONLY, and optional REACT_APP_APPLICATION_FORM. Rebuild after changing them.

- Backend: root folder back-end; Node 22.x; start command npm start or npm run render-start. Use Render’s PORT value. Set the health-check path to /health.

- Backend settings: DB_URI, Clerk live keys, NODE_ENV=production, FRONT_END_URL, ALLOWED_ORIGINS, season, application-open/preview settings, DECISION_RELEASE_AT, and RSVP_DEADLINE. Optional dates and logging settings are listed in back-end/.env.example.

The documented production URLs are https://winghacks.com and https://winghacks-backend.onrender.com. The screenshot below is old, so confirm the current service names and plans in Render.

To deploy, open the correct Render service and check that it uses the intended repository, branch, and folder. Deploy the reviewed commit from main. Check the build/startup logs, then test the API’s /health page and a direct frontend /portal link.

The older screenshot below shows the manual deploy menu:

### Render limits and loading time

A [free backend service](https://render.com/docs/free) can go to sleep after 15 minutes without traffic. The next request may take about a minute to wake it. The static frontend does not sleep this way, but bandwidth and build limits still apply. Check the actual plan and usage in Render.

The email cron calls GitHub, so it does not keep the Render backend awake.

The homepage uses smaller media files and loads some code only when needed. Vite puts hashed assets under /assets/. Any long-lived cache rule should cover the current hashed files, not just the old /static/* folder. Do not apply that rule to index.html or API responses.

## Clerk: login and access

[Clerk](https://clerk.com/docs/expressjs/getting-started/quickstart) handles signup, login, email verification, and password reset. We no longer use the old custom password and login-token API.

- Production uses Clerk live keys. Local work uses test keys. The frontend and backend must use the same Clerk instance.

- The frontend gets a session token from Clerk and sends it with protected API requests. The backend checks it before giving access.

- The user needs a verified primary .edu email. Organizer access comes from users.admin in MongoDB. New users do not automatically become organizers.

- The backend keeps Clerk account details in memory for 30 seconds to avoid repeating the same lookup. It still checks the session and reads MongoDB permissions on each protected request. If an old entry cannot refresh, access is blocked.

- PORTAL_ADMIN_ONLY controls organizer-only preview access on the backend. Keep the frontend’s REACT_APP_PORTAL_ADMIN_ONLY setting in sync.

If an old profile needs linking to a Clerk account, use the migration preview first. Do not link accounts just because the browser supplies a matching email.

Clerk sends login/security emails separately from Gmail notifications. The last recorded custom-template setup was blocked by the Clerk plan. Check the dashboard before assuming a custom design is live.

## Gmail: application and RSVP emails

Application notifications use the Gmail API with OAuth. Nodemailer prepares the message; Gmail sends it. The old Gmail App Password is no longer used. Follow the [sender setup guide](https://github.com/WiNGHacks/WiNGHacks-Website/blob/main/back-end/GMAIL-OAUTH.md) for the full steps.

### Setting up the sender

- In Google Cloud, enable Gmail API. Create a Web application OAuth client with redirect URL http://localhost:8082/oauth2/callback and the gmail.send permission.

- On a trusted local machine, set EMAIL, GMAIL_CLIENT_ID, and GMAIL_CLIENT_SECRET in the ignored backend .env file. Run npm run gmail:authorize and sign in as the same sender account as EMAIL.

- The helper saves GMAIL_REFRESH_TOKEN without printing it. Put the production values in GitHub’s production-email secrets. EMAIL_REPLY_TO sets the inbox for replies.

Gmail refresh tokens for an external app left in Testing usually [expire after seven days](https://developers.google.com/identity/protocols/oauth2#expiration). Check the app’s publishing status before relying on it for ongoing delivery.

The queue handles application receipts, decisions, both RSVP responses, and reminders. A submission and its email job are saved together. Email can send later even if Gmail is temporarily unavailable.

A decision appears in the portal as soon as it is saved. Its email waits until the chosen send time. Changing DECISION_RELEASE_AT changes the default for future jobs; it does not move emails already queued.

## Scheduled emails: cron-job.org and GitHub

cron-job.org calls GitHub’s API. GitHub then runs the email worker. The worker connects directly to MongoDB and Gmail; it does not call the Render backend. No code needs to call back to cron-job.org.

### cron-job.org settings

Set the job to make a [custom POST request](https://cron-job.org/en/). Just entering the URL is not enough; include the headers and body below.

```text
POST https://api.github.com/repos/WiNGHacks/WiNGHacks-Website/actions/workflows/email-worker.yml/dispatches
```

```text
Authorization: Bearer <GITHUB_DISPATCH_TOKEN>
Accept: application/vnd.github+json
Content-Type: application/json
Body: {"ref":"main"}
```

The GitHub token needs access to this repository and [Actions: write permission](https://docs.github.com/en/rest/actions/workflows#create-a-workflow-dispatch-event). Store it in the cron-job.org job settings.

Check the job’s live interval and timezone in cron-job.org. Earlier notes mention different intervals, so do not rely on them. The worker file uses workflow_dispatch; its schedule is not defined in that file.

### GitHub settings

The [email workflow](https://github.com/WiNGHacks/WiNGHacks-Website/blob/main/.github/workflows/email-worker.yml) runs on main, using the production-email environment. It installs backend dependencies and runs npm run email:work with Node 22. It has an eight-minute limit and handles up to 50 jobs per run.

- Secrets: DB_URI, GMAIL_CLIENT_ID, GMAIL_CLIENT_SECRET, and GMAIL_REFRESH_TOKEN. Use the same production database as Render.

- Variables: EMAIL, EMAIL_REPLY_TO, APPLICATION_SEASON, RSVP_DEADLINE, and RSVP_REMINDER_DATES. Keep the season and deadline in sync with Render; the two services do not share settings automatically.

- Reminder dates are a comma-separated list of dates with timezones. Leave the list blank to turn reminders off. RSVP_DEADLINE must be configured.

- Atlas must allow the worker’s network connection. Check the approved setup rather than opening the database to every address.

To run it manually, open GitHub Actions → Send queued emails → Run workflow → main. This can send real pending emails. A successful trigger only means GitHub accepted the request; check the actual worker result.

Native schedule diagnostic is a different workflow. It only records that GitHub’s scheduler ran. It does not send email or access the production database.

### If an email fails

The worker takes a job before sending so another worker does not take the same waiting job. Known retryable failures are tried again with longer delays, up to five attempts.

If Gmail may have accepted the email but the result was not saved, the job becomes delivery_uncertain. A send stuck for more than ten minutes also needs checking. These jobs are not automatically resent.

Check the sender’s Sent folder before retrying. Search in:sent rfc822msgid:winghacks-JOB_ID@winghacks.com, then check the recipient and time. Use the admin reconcile action to mark it sent or allow a retry, with a reason.

A retry can create a duplicate if the first email really sent. Gmail acceptance also does not prove inbox delivery. Completed jobs expire 90 days after completion once the worker sets their expiry; failed and uncertain jobs stay for review.

Reminders only apply to accepted applicants who have submitted and have not answered yes or no. The worker checks again before sending and can catch up within 24 hours of a reminder date. It stops reminders after the RSVP deadline.

## Application portal

- Answers are backed up in the browser as the user types. The frontend saves to the server after about 800 ms without typing and checks every five seconds for work to save or retry.

- Browser backups last up to 24 hours, are kept separate for each user/season/editor, and do not include PDFs.

- Saves include a version number. An old version gets a 409 conflict instead of overwriting newer answers. Different-field changes can merge; competing edits to the same answer need a choice.

- Organizers can review applications, save decisions/notes, reopen applications, export CSVs, and view attendance. Reopening returns an application to draft and cancels its old decision notification.

- Only accepted users can RSVP before the deadline. Yes saves attendance details. No removes earlier details. Both choices save the response and queue the matching email together.

The admin email-jobs page/API supports checking, retrying, cancelling, and resolving jobs. The manual run-due API only sends if the Render backend has Gmail credentials; the usual setup keeps those credentials on GitHub.

## Checks and troubleshooting

- Frontend: npm ci, npm run build, npm test -- --runInBand, and npm run check:bandwidth. Backend: npm ci and npm test.

- Use npm run start:check in each app folder to check local settings. Test the login, draft save, submission, and both RSVP choices in the right test environment.

- A 401 usually means the session is missing or invalid. For 403, check the verified .edu email, user permissions, preview mode, and deadlines.

- If startup fails, check the database connection and required indexes. DECISION_RELEASE_AT must be configured. If local port 8081 is busy, another backend may already be running.

- If an email is missing, check cron-job.org history, the Send queued emails run, and email_jobs. Check Gmail authorization and Atlas network access too.

- The /health route shows whether startup completed. PERFORMANCE_LOGS=true adds request timings for investigation; turn it off after measuring.

- For an email dry run, use npm run email:test -- --template=all. Real tests need --send --to=YOUR_EMAIL and the verified development database.

The local stress test uses made-up users and simulated emails. It does not prove production capacity. No external analytics or error-reporting service is wired up in the inspected code.

## Other services

The attendance page embeds Google Forms, and the venue page embeds Google Maps. They load in the browser; their data is not copied into MongoDB by current code. MLH’s badge and policy links are separate from an API connection.

The old Leaderboard code still contains an Apps Script request, but current routes do not load it.

## Where to find more detail

[README.md](https://github.com/WiNGHacks/WiNGHacks-Website/blob/main/README.md): local setup and frontend builds.

[APPLICATIONS.md](https://github.com/WiNGHacks/WiNGHacks-Website/blob/main/APPLICATIONS.md): application setup and portal behavior.

[EMAIL-JOBS.md](https://github.com/WiNGHacks/WiNGHacks-Website/blob/main/EMAIL-JOBS.md): job states and recovery. Its old native-cron notes are replaced by the current workflow.

[ARCHITECTURE.md](https://github.com/WiNGHacks/WiNGHacks-Website/blob/main/ARCHITECTURE.md): diagrams and component map. Check its date against the current code.

## Service logins
Fill in the missing logins before handing over the project. If an account uses Google or GitHub sign-in, record that instead of a separate password. Ask the account owner for two-step verification access. Keep this section restricted once passwords are added.
Document owner / handoff contact: uf.winghacks.webmaster@gmail.com. This does not confirm the login email for every service.
GitHub
Login page: https://github.com/login
Username / email: [Fill in GitHub username or email]
Password: [Fill in, or write “Sign in with Google/GitHub”]
Where to go: WiNGHacks organization → WiNGHacks-Website repository. Worker settings are under Settings → Environments → production-email.
Render
Login page: https://dashboard.render.com/
Username / email: [Fill in login email or Google/GitHub account]
Password: [Fill in, or write “Sign in with Google/GitHub”]
Where to go: Open the WiNGHacks workspace, then the frontend Static Site or backend Web Service. Environment settings are on the relevant service.
MongoDB Atlas
Login page: https://cloud.mongodb.com/
Username / email: [Fill in Atlas login email or Google account]
Password: [Fill in, or write “Sign in with Google/GitHub”]
Where to go: Open the WiNGHacks Production or Development project. This is the Atlas website login, not a database username/password.
Clerk
Login page: https://dashboard.clerk.com/
Username / email: [Fill in Clerk login email or Google account]
Password: [Fill in, or write “Sign in with Google/GitHub”]
Where to go: Open the WiNGHacks application, then choose Development or Production. Manage users and app keys there.
cron-job.org
Login page: https://console.cron-job.org/
Username / email: [Fill in login email or username]
Password: [Fill in, or write “Sign in with Google/GitHub”]
Where to go: Open the WiNGHacks email-worker job to manage its schedule, request settings, and run history.
Google Cloud
Login page: https://console.cloud.google.com/
Username / email: [Fill in Google account email]
Password: [Fill in, or write “Sign in with Google/GitHub”]
Where to go: Select the WiNGHacks Gmail API project. OAuth client settings are under Google Auth Platform / APIs & Services.
Gmail sender
Login page: https://mail.google.com/
Username / email: winghacks.notifications@gmail.com — confirm this is still the active sender
Password: [Fill in, or write “Sign in with Google/GitHub”]
Where to go: Open the sender inbox and Sent folder to check application emails.
Some services hide saved secret values. If a value is not shown, ask the owner for the approved copy or replacement steps. This section stores service logins only, not environment variables or API keys.
