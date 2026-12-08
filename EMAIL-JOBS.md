# Scheduled email jobs

Email delivery is stored in MongoDB's `email_jobs` collection. Each job has a unique idempotency key, scheduled time, state, attempt count, retry time, provider message ID, and a sanitized failure code. Workers atomically claim jobs, so overlapping runs do not send the same job twice.

Supported states are `scheduled`, `sending`, `retrying`, `sent`, `failed`, `cancelled`, and `delivery_uncertain`. Confirmed failures retry with exponential delays up to one hour and stop after five attempts. A sending lock older than ten minutes becomes `delivery_uncertain` and is never automatically resent. Network failures during Gmail sending and failures recording a successful send also become uncertain.

Each email carries a stable RFC Message-ID: `<winghacks-JOB_ID@winghacks.com>`. For an uncertain job, search the sender's Gmail Sent folder using `in:sent rfc822msgid:winghacks-JOB_ID@winghacks.com`, checking the recipient and time as well. Message-ID is a lookup aid, not a Gmail deduplication guarantee. The current send-only OAuth permission does not permit automatic Sent-folder searches.

After checking, an administrator can POST `/email-jobs/JOB_ID/reconcile` with `outcome` (`sent` or `retry`) and a required `reason`. The authenticated organizer ID and explanation are recorded. A retry can cause a duplicate if the original message was accepted; use it only after reconciliation. A successful Gmail response means accepted for sending, not confirmed inbox delivery.

## Development tests

### Automatic RSVP reminders

Each worker run checks for reminders due February 7 and February 9, 2027 at 1 PM EST. Only accepted, submitted applications whose profile is Accepted and has neither a yes nor a no RSVP qualify. Each date has a unique key per hacker and season. Before sending, the worker checks acceptance, RSVP response, and deadline again; reminders that no longer apply are cancelled.

The scheduler catches up for 24 hours after each reminder time, then skips that batch. Nothing is scheduled or sent after the RSVP deadline (February 10, 2027 at 1 PM EST). Delivery happens on the next successful cron-job.org-triggered worker run.

Optional variables in GitHub's `production-email` environment: `APPLICATION_SEASON`, `RSVP_DEADLINE`, and `RSVP_REMINDER_DATES` (comma-separated ISO timestamps). The workflow includes the defaults above. Keep the worker's deadline consistent with Render's `RSVP_DEADLINE`; Render variables are not automatically available to GitHub Actions.


Dry-run one job without sending email:

```sh
cd back-end
npm run email:test -- --count=1
```

Dry-run four templates:

```sh
npm run email:test -- --count=4
```

Send one real message to an inbox you control:

```sh
npm run email:test -- --count=1 --send --to=YOUR_EMAIL
```

After confirming it arrived, send four template variations:

```sh
npm run email:test -- --count=4 --send --to=YOUR_EMAIL
```

Real manual tests are restricted to the verified `hackathon_dev` database and at most five messages per command. Omit `--send` for safe dry runs. Each run generates new idempotency keys unless `--run=NAME` is supplied.
The manual runner processes only the job IDs belonging to that run; unrelated development jobs are left untouched. Dry-run jobs have provider IDs prefixed `dry-run-` and do not represent Gmail acceptance.

## Production worker

Application submission now queues its received email in the same transaction as the application and profile updates. Repeating the same submission does not create another email; submitting again after reopening creates a new confirmation. Gmail delivery runs separately, so a Gmail outage does not prevent submission.

Confirming attendance saves the RSVP details and queues `rsvp_confirmed` in one transaction. Declining saves the response and removes attendance details without queuing email. Each user/season/response has a stable key, so repeating the response does not send duplicate confirmations. Application receipts, RSVP reminders, and attendance confirmations have their own wording. Decision emails keep identical generic wording for every outcome so the result is revealed only in the portal. Development subjects also identify the template. The scheduler processes due confirmations without an additional manual action.

**Review & Decision** has one editable release-time field, initially February 1, 2027 at 1:00 PM EST (`2027-02-01T18:00:00Z`). **Submit decision** saves the decision and queues its email in one transaction using that field. Inputs display the organizer's local time and store UTC. The reviewer interface does not expose queue management. Pending submitted applications are labeled Todo; completed decisions are labeled Reviewed. Decisions appear in the portal immediately, even when their emails are scheduled later. A decision email is cancelled at processing time if the application revision, submitted state, or decision has since changed.

For local end-to-end testing, submit an application using a real development account, then process due development jobs with:

```sh
cd back-end
DOTENV_CONFIG_PATH=.env.development.local npm run email:work
```

The overlay must contain the development DB_URI; shared Gmail settings are loaded from the backend .env by dotenv. This command sends all due jobs in the selected development database. The frontend and backend must be running to submit and use organizer controls, but the worker command itself is independent.

## GitHub Actions production scheduler

The workflow `.github/workflows/email-worker.yml` runs on main every ten minutes (at minutes 7, 17, 27, 37, 47, and 57 UTC) and supports manual runs. GitHub may delay scheduled runs. Its concurrency group waits instead of cancelling an active email send.

1. Push the workflow to main.
2. In GitHub repository Settings → Environments, create `production-email`. Restrict deployment branches to main. Automatic scheduled runs must not require approval each time.
3. In that environment, add secrets `DB_URI`, `EMAIL`, `GMAIL_CLIENT_ID`, `GMAIL_CLIENT_SECRET`, and `GMAIL_REFRESH_TOKEN` using the working production values. The URI must select `hackathon_db`. Do not copy development credentials.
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
