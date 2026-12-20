# Scheduled email jobs

## Clerk authentication emails

Clerk sends verification, password-reset, and account-security emails independently of this queue. The production new-device notification was disabled in Clerk on December 8, 2026 at the owner's request. Verification, reset-password, password-changed, account-locked, password-removed, and primary-email-changed notifications remain enabled.

Matching meadow designs are stored in `back-end/emails/clerk-verification.revolvapp.html` and `back-end/emails/clerk-reset-password.revolvapp.html`. These are Clerk Revolvapp source templates, not application runtime HTML. Paste them into the corresponding template's source editor in Clerk and retain Delivered by Clerk. The verification design was checked in desktop and mobile previews, but saving it to Production was blocked by Clerk's current plan: Custom email templates requires an upgrade. No custom authentication template is live yet. Other Clerk security/invitation templates have the same plan restriction; the application/decision/RSVP templates in `templates.js` already share the meadow design.

## Environment locations

Local and production use the same setting names, but different database connections, Clerk instances, and URLs. Never copy a local env file wholesale into Render.

- `back-end/.env`: local DevCluster connection (`hackathon_dev`), matching Clerk test keys, localhost URLs, portal/application settings, and Gmail OAuth credentials for local email tests.
- `back-end/.env.development.local`: development database safety overlay required by `npm run dev`; keep `DB_URI`, `EXPECTED_DB_NAME`, `EXPECTED_DB_HOST`, `APPLICATION_SEASON`, and `APPLICATIONS_OPEN` consistent with `.env`.
- `front-end/.env.local`: `REACT_APP_CLERK_PUBLISHABLE_KEY`, `REACT_APP_API_BASE_URL`, and `REACT_APP_PORTAL_ADMIN_ONLY`. The external `REACT_APP_APPLICATION_FORM` link is optional; leave it unset for the built-in form.
- Render backend: `DB_URI`, matching live `CLERK_PUBLISHABLE_KEY` and `CLERK_SECRET_KEY`, `NODE_ENV`, `FRONT_END_URL`, `ALLOWED_ORIGINS`, `PORTAL_ADMIN_ONLY`, `APPLICATION_SEASON`, `APPLICATIONS_OPEN`, optional `APPLICATION_DEADLINE`, `DECISION_RELEASE_AT`, and `RSVP_DEADLINE`. Gmail credentials and reminder dates are not needed on this web service because GitHub sends the emails. `EXPECTED_DB_NAME` is only needed there if running database preparation scripts.
- Render frontend: `REACT_APP_CLERK_PUBLISHABLE_KEY` (matching backend live instance), `REACT_APP_API_BASE_URL` (production backend URL), and `REACT_APP_PORTAL_ADMIN_ONLY` (matching backend preview mode). Rebuild after changing these.
- GitHub `production-email` secrets: `DB_URI` (same production database as Render), `GMAIL_CLIENT_ID`, `GMAIL_CLIENT_SECRET`, `GMAIL_REFRESH_TOKEN`. Variables: `EMAIL`, `EMAIL_REPLY_TO`, `APPLICATION_SEASON`, `RSVP_DEADLINE`, `RSVP_REMINDER_DATES`. There are no built-in deadline or reminder-date defaults. `EMAIL_WORKER_EXPECTED_DB` and batch size are already set by the workflow.

Unused legacy settings can be removed: `EMAIL_PASSWORD`, `LOGIN_URL`, `JWT_SECRET`, `DEV_EMAIL_VERIFICATION`, and old frontend login/signup/finduser/verification/send-email endpoint variables. `MIGRATION_CLERK_SECRET_KEY` is only used for an explicit one-time migration, not normal operation.

Email delivery is stored in MongoDB's `email_jobs` collection. Each job has a unique idempotency key, scheduled time, state, attempt count, retry time, provider message ID, and a sanitized failure code. Workers atomically claim jobs, so overlapping runs do not send the same job twice.

Supported states are `scheduled`, `sending`, `retrying`, `sent`, `failed`, `cancelled`, and `delivery_uncertain`. Confirmed failures retry with exponential delays up to one hour and stop after five attempts. A sending lock older than ten minutes becomes `delivery_uncertain` and is never automatically resent. Network failures during Gmail sending and failures recording a successful send also become uncertain.

Each email carries a stable RFC Message-ID: `<winghacks-JOB_ID@winghacks.com>`. For an uncertain job, search the sender's Gmail Sent folder using `in:sent rfc822msgid:winghacks-JOB_ID@winghacks.com`, checking the recipient and time as well. Message-ID is a lookup aid, not a Gmail deduplication guarantee. The current send-only OAuth permission does not permit automatic Sent-folder searches.

After checking, an administrator can POST `/email-jobs/JOB_ID/reconcile` with `outcome` (`sent` or `retry`) and a required `reason`. The authenticated organizer ID and explanation are recorded. A retry can cause a duplicate if the original message was accepted; use it only after reconciliation. A successful Gmail response means accepted for sending, not confirmed inbox delivery.

## Development tests

Set `DECISION_RELEASE_AT` on the Render backend to an ISO timestamp with a timezone to change the default decision notification time shown to organizers. It is required; there is no built-in date fallback. Organizers can override it per decision. Changing this variable requires a backend deploy and does not reschedule jobs already queued. The GitHub worker uses the scheduled time stored on each job, so it does not need this variable.

### Automatic RSVP reminders

Each worker run checks the dates configured in `RSVP_REMINDER_DATES`. Blank or missing reminder dates disable automatic reminders. Only accepted, submitted applications whose profile is Accepted and has neither a yes nor a no RSVP qualify. Each date has a unique key per hacker and season. Before sending, the worker checks acceptance, RSVP response, and deadline again; reminders that no longer apply are cancelled.

The scheduler catches up for 24 hours after each reminder time, then skips that batch. Nothing is scheduled or sent after the RSVP deadline (configured with `RSVP_DEADLINE`). Delivery happens on the next successful cron-job.org-triggered worker run.

Set `RSVP_DEADLINE` in GitHub's `production-email` environment variables. Set `RSVP_REMINDER_DATES` to comma-separated ISO timestamps with timezones, or leave it blank for no automatic reminders. `APPLICATION_SEASON` identifies the application cycle. The workflow supplies no fallback deadline or reminder dates. Keep the worker's deadline consistent with Render's `RSVP_DEADLINE`; Render variables are not automatically available to GitHub Actions.


Dry-run one job without sending email:

```sh
cd back-end
npm run email:test -- --template=1
```

Dry-run all seven templates:

```sh
npm run email:test -- --template=all
```

Send one real message to an inbox you control:

```sh
npm run email:test -- --template=1 --send --to=YOUR_EMAIL
```

After confirming it arrived, send all seven template variations:

```sh
npm run email:test -- --template=all --send --to=YOUR_EMAIL
```

Template numbers: 1 application received, 2 acceptance, 3 waitlist, 4 rejection, 5 RSVP confirmation, 6 RSVP reminder, 7 RSVP decline. Use `--template=N` for one or `--template=all` for all seven. `--help` displays the menu without connecting to MongoDB. Both RSVP responses queue their corresponding email automatically.

Real manual tests are restricted to the verified `hackathon_dev` database and at most seven messages per command (one of each notification type with `--template=all`). Omit `--send` for safe dry runs. Each run generates new idempotency keys unless `--run=NAME` is supplied.
The manual runner processes only the job IDs belonging to that run; unrelated development jobs are left untouched. Dry-run jobs have provider IDs prefixed `dry-run-` and do not represent Gmail acceptance.

## Production worker

Application submission now queues its received email in the same transaction as the application and profile updates. Repeating the same submission does not create another email; submitting again after reopening creates a new confirmation. Gmail delivery runs separately, so a Gmail outage does not prevent submission.

Confirming attendance saves the RSVP details and queues `rsvp_confirmed` in one transaction. Declining saves the response, removes attendance details, and queues `rsvp_declined` in the same transaction. Each user/season/response has a stable key, so repeating the response does not send duplicate confirmations. Application receipts, RSVP reminders, and attendance confirmations have their own wording. Acceptance emails announce admission, embed the approved paper-airplane banner, and show the RSVP deadline from `RSVP_DEADLINE` in Eastern time. Rejection emails explain the outcome and link to MLH 2027 events; waitlist emails retain generic wording directing applicants to the portal. All notification templates embed the approved banner. The acceptance Discord invite comes from the supplied previous acceptance email and should be checked before release. Development subjects also identify the template. The scheduler processes due confirmations without an additional manual action.

**Review & Decision** has one editable release-time field, initially February 1, 2027 at 1:00 PM EST (`2027-02-01T18:00:00Z`). **Submit decision** saves the decision and queues its email in one transaction using that field. Inputs display the organizer's local time and store UTC. The reviewer interface does not expose queue management. Pending submitted applications are labeled Todo; completed decisions are labeled Reviewed. Decisions appear in the portal immediately, even when their emails are scheduled later. A decision email is cancelled at processing time if the application revision, submitted state, or decision has since changed.

For local end-to-end testing, submit an application using a real development account, then process due development jobs with:

```sh
cd back-end
DOTENV_CONFIG_PATH=.env.development.local npm run email:work
```

The overlay must contain the development DB_URI; shared Gmail settings are loaded from the backend .env by dotenv. This command sends all due jobs in the selected development database. The frontend and backend must be running to submit and use organizer controls, but the worker command itself is independent.

## Isolated application-day stress test

### Authentication and Render timing

Hosted staging at `https://winghacks-website-z1tf.onrender.com` uses `hackathon_staging`, development Clerk keys, and local frontend origin `http://localhost:3000`. Set `EMAIL_DELIVERY_MODE=sink` only there after deploying the sink implementation. Both organizer processing and the worker use a simulated sender with `sink-` provider IDs; jobs marked sent in staging represent simulations. The sink refuses live Clerk keys or a database other than `hackathon_staging`. Production defaults to Gmail and requires no new setting.

`node scripts/probe-staging.js /private/path/sessions.json` runs a read-only authenticated baseline of 10, 20, then 40 requests at concurrency 5, 10, then 20. The private JSON file must contain an array of current staging session JWT strings, should have permissions 0600, and must never be committed. Delete it after testing. The script logs only aggregate timings/statuses and stops on errors or p95 over three seconds. It reports distinct user count; one session simulates concurrent requests for one user, not multiple applicants. Backend signature verification remains authoritative. Use designated development accounts; this probe does not create accounts, submit applications, or run the email worker.

The backend caches Clerk identity responses for 30 seconds per user (up to 2,000 entries per process), sharing simultaneous lookups. Every request still verifies its session through Clerk middleware and reads current MongoDB permissions. Email eligibility changes can take up to 30 seconds to appear; expired cache entries are never reused when Clerk fails. Restarts clear this in-memory cache.

Set backend `PERFORMANCE_LOGS=true` temporarily on Render to log `request_timing` (total/profile/Clerk identity milliseconds) and inspect `startup_timing` events for database connection and readiness. Route templates are logged without query strings or user IDs. Turn request logging off after measurement. The public `/health` endpoint bypasses Clerk and responds only after database initialization has completed. Configure Render's health-check path to `/health`.

After deploying, run `node scripts/probe-health.js https://winghacks-backend.onrender.com 5` from `back-end`. The first result versus the following requests helps distinguish startup delay from warm response latency. A genuine idle/cold test requires confirmed Render spin-down; other traffic or health monitors can prevent it. Startup logs measure application initialization, not Render's preceding allocation delay. Compare authenticated `/users/me` timings separately using a normal browser session. Do not paste session tokens into logs or commands.

For a controlled hosted load test, first provision a disposable staging backend and database with development Clerk keys and an email sink. Do not expose the isolated harness's simulated-auth middleware on a public service. Agree on request/concurrency limits and use designated staging accounts before generating hosted traffic. The local stress test below does not measure Render capacity.

From `back-end`, run `npm run test:stress -- 500 50` (applicants, concurrent user flows), or `npm run test:stress -- 1000 100` for a larger burst. Node 22 and development dependencies are required. The first run may download a MongoDB test binary.

This script starts a disposable local MongoDB replica set and a loopback HTTP server. It does not load `.env`, use Atlas or Clerk, or send real email. Synthetic identities exercise the actual application routes and transactional RSVP handler. Temporary database files are removed on normal completion or failure.

The population includes registered users without applications, drafts, pending reviews, waitlisted/rejected applicants, and accepted applicants with pending/yes/no attendance responses. Checks cover 100 KB resume uploads, repeated submissions and RSVPs, conflicting saves, organizer pagination, profile/application consistency, four concurrent queue workers, delayed decisions, and idempotent reminders. Output includes request latency percentiles; any failed assertion exits nonzero.

This is a local backend integrity and burst test, not a production capacity guarantee. Clerk authentication/rate limits, Render CPU/memory and cold starts, Atlas network latency, real PDF rendering, browser/mobile performance, and Gmail delivery quotas need separate staging or controlled live validation. Synthetic PDF bytes test upload/storage, not PDF readability.

December 9, 2026 local result: 1,000 applicants / 100 concurrent flows passed, with 800 submissions, 700 decisions, 400 RSVP responses, and 1,900 simulated deliveries. Submission p95 was 126 ms; RSVP p95 was 102 ms; organizer-list p95 was 360 ms. These are workstation measurements, not service-level targets. The 48-test backend suite also passed, including uncertain-delivery and abandoned-worker-lock checks.

## GitHub Actions production scheduler

The workflow `.github/workflows/email-worker.yml` runs on main every ten minutes (at minutes 7, 17, 27, 37, 47, and 57 UTC) and supports manual runs. GitHub may delay scheduled runs. Its concurrency group waits instead of cancelling an active email send.

1. Push the workflow to main.
2. In GitHub repository Settings → Environments, create `production-email`. Restrict deployment branches to main. Automatic scheduled runs must not require approval each time.
3. In that environment, add secrets `DB_URI`, `GMAIL_CLIENT_ID`, `GMAIL_CLIENT_SECRET`, and `GMAIL_REFRESH_TOKEN` using the working production values. The URI must select `hackathon_db`. Do not copy development credentials. Add environment variables `EMAIL` for the authorized sender address and `EMAIL_REPLY_TO` for the team inbox that should receive replies.
4. Ensure Atlas permits the runner's network connection. Standard GitHub-hosted runners have changing public IPs: an existing Render or workstation allowlist does not cover them. Do not open Atlas to all addresses just to make this work. If your production allowlist is restricted, use a runner with approved fixed egress or switch the scheduler to call a separately authenticated backend trigger. Network access must be resolved before enabling unattended delivery.
5. Open Actions → Send queued emails → Run workflow on main. With no due jobs, expect claimed/sent zero and database hackathon_db. Then test one designated applicant confirmation and inspect its Gmail provider ID and inbox delivery.
6. Check GitHub Actions billing/usage. A ten-minute schedule can exceed private-repository included minutes; public repositories using standard runners are free under GitHub's current plan rules. Reduce frequency if necessary.

The worker validates its production database, checks required configuration, and exits unsuccessfully when delivery retries, failures, or uncertain sends occur so failures appear in Actions. Consult the corresponding job records before rerunning. No messages or secrets are logged.

Do not run both a Render Cron Job and this scheduler unless deliberately needed. An alternative scheduler can run the same command:

```sh
npm run email:work
```

The worker needs `DB_URI`, `EMAIL`, `GMAIL_CLIENT_ID`, `GMAIL_CLIENT_SECRET`, `GMAIL_REFRESH_TOKEN`, and optional `EMAIL_WORKER_BATCH_SIZE=50`. Run it every minute or at the shortest practical supported interval. Multiple or overlapping runs are safe.

The authenticated admin API at `/email-jobs` supports listing, manually processing due jobs, retrying failed jobs, and cancelling waiting jobs. Generic scheduling is retired (410); submission and review derive recipients and payloads from trusted records. Production links are restricted to winghacks.com and www.winghacks.com. Never expose Gmail credentials in the frontend.

Completed (`sent` or `cancelled`) jobs receive a MongoDB TTL expiry 90 days after completion, assigned on the next worker run. Failed, uncertain, and waiting jobs are retained for investigation. Decision validity uses `decisionRevision`, so answer corrections do not cancel the queued email; submitting a new decision or reopening invalidates the previous decision. Legacy jobs without decisionRevision keep the conservative exact-revision check.
