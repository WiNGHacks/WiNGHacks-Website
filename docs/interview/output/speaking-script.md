# WiNGHacks: engineering interview script

Six slides. Approximately 1,000 spoken words, plus pauses and a short ownership introduction. Budget about 9–10 minutes. Keep slide 6 visible for questions.

## Before presenting

Add one truthful sentence stating your personal scope: what you implemented, what you inherited, and how you collaborated. The script deliberately does not invent your title, team size, authorship, a production incident, or a stakeholder anecdote. Rehearse the technical decisions you actually owned.

All displayed results are documented historical local tests. Proposed launch targets are not achieved outcomes. No synthetic production success figures appear in the deck.

## Slide 1. WiNGHacks: project overview

**Time:** 0:00–0:50

WiNGHacks is a student hackathon at the University of Florida that supports women, nonbinary, and gender-nonconforming students in technology. This project is the application portal that supports applicants and the organizers reviewing them.

The workflow covers drafting an application, uploading a resume, receiving a decision, and confirming attendance. I’ll focus on the implementation and two engineering problems: protecting applicants’ work and recovering when email delivery fails.

The portal is pre-launch, so I’ll separate the evidence from local testing from the outcomes we still need to measure with real users.

**Presenter cues**

- Introduce your exact contribution in one truthful sentence. Do not imply sole ownership of existing or team-written code.
- Pause on the project purpose before introducing implementation details.

## Slide 2. Users & core features

**Time:** 0:50–2:05

There are two main user groups. Applicants need to complete a fairly detailed form, come back later, and know whether their submission actually saved. After a decision, accepted applicants need to confirm attendance and provide logistics such as meal preferences.

Organizers need a different view of the same process. They review submissions, record decisions and notes, and track attendance. Their access needs to be broader than an applicant’s, but it still needs clear boundaries.

Those needs shaped the engineering priorities. Drafts need to survive an interrupted connection. An applicant must only access their own records. And organizers need a recoverable notification process rather than handling each delivery problem manually.

That gives the project a concrete success criterion: an applicant can finish the process, and an organizer can act on a consistent record. Features such as revision checks and the email queue exist to support that workflow.

**Presenter cues**

- Walk through Applicants, Organizers, then Requirements. Use the bullets as cues, not as a script.
- If you have a real stakeholder example, describe the request and your response. Do not invent a user incident.

## Slide 3. System architecture

**Time:** 2:05–4:10

The client is React running in the browser. Render serves the static frontend and hosts a separate Node.js and Express API. Clerk manages sign-in and issues the session token that the browser attaches to API requests.

The API verifies that token, checks the user’s verified education email, and loads their application permissions from MongoDB. Clerk handles identity; the MongoDB profile determines whether someone is an organizer. The API makes the authoritative access decision.

MongoDB Atlas holds four collections: users, applications, RSVP details, and email jobs. Resume PDFs are embedded in application records, with a 512-kibibyte limit. This keeps attachment updates inside the existing persistence model, although it increases database storage.

The notification path is separate. The scheduler calls GitHub’s workflow-dispatch API. GitHub starts a temporary runner, checks out the backend code, and runs the email worker. That worker connects directly to MongoDB and Gmail. It does not call the Express service on Render.

Using managed authentication avoids maintaining a custom password system. Keeping email jobs in MongoDB allows business updates and notification enqueueing to share a transaction. The tradeoff is that the application owns the queue’s claiming, retry, and recovery logic.

**Presenter cues**

- Trace client, API, database first; then Clerk; then the lower email path.
- Arrows show who initiates a request; responses are implied.
- The scheduler screenshot showed five minutes. The cadence is external configuration, so the slide intentionally does not hard-code it.
- The API is an application server, not a separate API gateway. Clerk auth emails are independent of application Gmail notifications.

## Slide 4. Challenge 1: Reliable autosave

**Time:** 4:10–6:15

The first challenge is making autosave trustworthy. Saving the latest browser state is straightforward until a request fails, or the same applicant opens two tabs.

The frontend uses two layers. Each edit immediately writes a recovery copy of the answers to localStorage. Separately, an eight-hundred-millisecond pause in editing triggers a server save. There is also a five-second save and retry check. The local copy helps with recovery, while MongoDB remains the saved system of record.

The concurrency problem is easier to see with an example. Two tabs load revision seven. Tab A saves first. The backend filters the update by revision seven and increments the revision to eight in that same atomic database operation.

Tab B then tries to save using revision seven. Its filter no longer matches, so it cannot overwrite the newer answers. The API returns a conflict and the current record. The frontend merges changes to different fields, while competing edits to the same field require an explicit choice.

The tradeoff is more client-side state and conflict-handling complexity. It also has limits: browser storage can be cleared or unavailable, and the PDF is not part of the local backup. The interface needs to distinguish a local recovery copy from a confirmed server save.

**Presenter cues**

- Use the Problem, Implementation and Tradeoffs panels to make the engineering decision explicit.
- Point to each revision in the example and describe the order of events.
- Avoid saying that localStorage guarantees no data loss or that every user pauses for 800 ms.
- If asked, MongoDB uses $inc: { revision: 1 } alongside a revision filter in findOneAndUpdate.

## Slide 5. Challenge 2: Reliable email delivery

**Time:** 6:15–8:15

The second challenge crosses a service boundary. Suppose MongoDB saves an application, but Gmail is temporarily unavailable. Requiring email delivery before confirming the submission would make the user’s result depend on a separate provider.

Instead, a MongoDB transaction saves the submitted application, updates the profile, and inserts the received-email job together. The worker can deliver that message later. A stable job key prevents the same logical event from being enqueued repeatedly.

The worker atomically claims a due job before sending it, so concurrent workers do not both take the same waiting job. It sends through the Gmail API and records the provider result. Confirmed failures retry with increasing delays, up to five attempts.

There is an important failure case that retries alone cannot solve. Gmail might accept an email, and then the worker could fail before recording that success. Sending again automatically could create a duplicate. That case becomes delivery uncertain and requires checking the sender’s Sent folder before reconciliation.

This design makes the database changes atomic and notification processing recoverable. It does not guarantee exactly-once email delivery. It also accepts scheduling delay, so the portal shows decisions immediately while email arrives later.

**Presenter cues**

- Use the Problem, Implementation and Tradeoffs panels to explain the boundary between database state and Gmail.
- Separate the MongoDB transaction boundary from the external Gmail request.
- The worker processes at most the configured batch size, currently 50, per run.
- A successful dispatch means GitHub accepted a trigger. Gmail acceptance does not prove inbox delivery.

## Slide 6. Validation & launch metrics

**Time:** 8:15–9:50

There are no real-user results yet. The repository documents a local stress test with one thousand synthetic applicants and one hundred concurrent user flows. In that run, the ninety-fifth percentile submission latency was one hundred and twenty-six milliseconds.

That is useful evidence about backend behavior under the simulated workload. It does not establish production capacity. The test used a disposable local MongoDB replica set, simulated identities, and simulated email delivery, so it leaves out Clerk, Render cold starts, real network conditions, and Gmail quotas.

At launch, I would measure two initial targets: mobile page LCP at or below two and a half seconds at the seventy-fifth percentile, and at least ninety-nine point five percent successful valid submission requests. Those are proposed targets, not achieved results.

I would also measure the draft-to-submission funnel and log confirmed issues from Discord, including severity and resolution time. Few reports alone would not prove few errors. The next step is to combine those reports with deployed request measurements and submission audits, then prioritize changes from that evidence.

**Presenter cues**

- Finish on this slide for questions. Do not claim the local test measured production throughput.
- Check and ideally rerun the documented local test before presenting.
- Define valid submissions, observation window, and expected validation/auth failures before calculating the success rate.
- The LCP target follows Google guidance. 99.5% is a proposed project target, not an industry promise.

## Follow-up questions: short answers to practice

### Why MongoDB instead of PostgreSQL?

The current application uses MongoDB. Embedded answers and resume bytes suit the document model, and transactions support application/profile/email updates. PostgreSQL would also be reasonable and would offer stronger relational constraints and SQL reporting. Do not claim to have selected MongoDB from scratch if you inherited it.

### Why keep the queue in MongoDB?

It lets the API enqueue notifications in the same transaction as application state. The cost is owning the queue indexes, claims, retries, retention and reconciliation. If sustained throughput or operational needs outgrow this, evaluate a dedicated worker/queue architecture from measured demand.

### What happens if Clerk is down?

An expired identity-cache entry must refresh; a failed lookup blocks protected access. Identity details cache for 30 seconds, while the middleware verifies session tokens on each request and Mongo permissions are read fresh. Existing session-token verification is not a live account-revocation check.

### What if the applicant opens two tabs?

Each save includes the revision last read. MongoDB matches it and increments it atomically with the update. Stale saves get 409 plus the current record. Different-field edits can merge, while same-field edits require a choice.

### What if localStorage is unavailable?

The UI surfaces the backup failure. Server saves can still work, but the user should not assume unsynced local work is recoverable. Local backups exclude PDFs and are account/season/editor scoped with a 24-hour expiry.

### Can an email send twice?

Yes, exactly-once delivery across Gmail and MongoDB is not guaranteed. Unique job keys avoid duplicate enqueueing and atomic claims avoid concurrent claims. Ambiguous provider outcomes require reconciliation instead of automatic resend.

### Does cron-job.org call Render?

No. It sends an authenticated workflow-dispatch request to GitHub. GitHub checks out the code and runs the worker on its runner. The worker connects directly to the shared MongoDB and Gmail.

### What does the local test prove?

It checks backend integrity and latency under a specific local simulated workload. It does not prove hosted capacity, real Clerk behavior, mobile performance, real email delivery or production availability. The deck uses the documented December 9, 2026 report; rerun before claiming a current result.

### What would you measure first after launch?

Mobile p75 LCP, valid submission request success rate, retrievability of acknowledged submissions, draft-to-submit completion, and confirmed Discord issues. Segment by observation window and exclude expected validation failures from unexpected server-error metrics.

### What would fail first at higher traffic?

That needs measurement. Likely candidates include Render resources/cold starts, Atlas latency, Clerk service limits, Gmail quotas and worker backlog. Fifty jobs per worker run is a batch setting, not a measured capacity guarantee.

### How would you handle sensitive data?

Enforce owner/admin checks on the server, keep credentials out of the frontend, exclude resume binary and internal review fields from applicant/list responses, and define retention and operational access. Browser draft backups remain sensitive data on that device.

### What did you personally do?

Prepare a specific answer supported by commits and your experience. Explain one decision you owned, one tradeoff, one validation step and one collaboration. Do not memorize an invented ownership narrative.

## Launch measurement definitions

- **Mobile page performance:** proposed p75 Largest Contentful Paint ≤ 2.5 seconds, measured from actual mobile page loads. Measure authenticated portal readiness separately.
- **Submission reliability:** proposed ≥ 99.5% successful valid submission requests. Define expected validation/auth failures and the observation window before reporting.
- **Preservation:** reconcile successful submission acknowledgements with retrievable submitted records. Record request identifiers without logging applicant answers or tokens.
- **Completion:** unique submitted applicants divided by unique applicants who started a draft. Establish a baseline before claiming improvement.
- **Discord feedback:** count deduplicated, confirmed bugs by severity and affected users; track resolution time. Report counts with the number of applicants, and combine with telemetry.
- **Notifications:** due-to-provider-acceptance delay, failed jobs and uncertain jobs. Provider acceptance is not inbox delivery.

## Sources and references

- WiNGHacks source: README.md; APPLICATIONS.md; EMAIL-JOBS.md; frontend draft store and portal; backend application/RSVP/auth routes; email queue and mailer; .github/workflows/email-worker.yml.
- Local evidence: EMAIL-JOBS.md, “December 9, 2026 local result”: 1,000 applicants, 100 concurrent flows, 126 ms submission p95. Disposable local database; simulated authentication and email.
- McKinsey interviewing: https://www.mckinsey.com/careers/interviewing
- QuantumBlack SWE expectations: https://www.mckinsey.com/capabilities/quantumblack/careers-and-community/software-engineer
- Google LCP guidance: https://web.dev/articles/lcp

## McKinsey / QuantumBlack delivery cues

Lead with the user problem. Explain why each decision fits this project. Use “I” for work you personally owned and “we” for team work. Give a concrete alternative and its tradeoff when asked. Separate deployed behavior, tests, and future plans. The presentation structure is a recommendation, not an official McKinsey scoring rubric.
