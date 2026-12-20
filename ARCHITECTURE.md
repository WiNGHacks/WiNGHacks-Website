# WiNGHacks system architecture

Repository snapshot: `1e39e6b`, inspected December 17, 2026. This is an **as-implemented architecture**, with hosting and environment names taken from repository configuration/documentation. Live Render, Clerk, Atlas, GitHub, and cron-job.org settings were not queried. No credentials or applicant records were read.

Open [the overview diagram](docs/architecture/system-architecture.svg) for a standalone visual. The Mermaid diagrams below are editable architecture sources.

## 1. System context and runtime connections


```mermaid
flowchart LR
  person["Visitor / applicant / organizer"]
  subgraph browser["Browser · untrusted client"]
    spa["React 18 SPA · React Router<br/>Public site + authenticated portal<br/>Axios API client"]
    backup["localStorage<br/>Scoped draft recovery · 24h expiry"]
    spa <--> backup
  end
  subgraph render["Render · documented hosting"]
    static["Static frontend<br/>Vite build → front-end/build<br/>winghacks.com · SPA rewrite"]
    api["Node 22 / Express API<br/>winghacks-backend.onrender.com<br/>Clerk verification → profile → authorization"]
  end
  clerk["Clerk hosted identity<br/>Sessions · verified .edu identity<br/>Verification / password reset / security emails"]
  subgraph atlas["MongoDB Atlas · production hackathon_db"]
    users[(users)]
    apps[("applications<br/>answers + embedded PDF + reviews + audit")]
    rsvp[(rsvp)]
    jobs[("email_jobs<br/>durable transactional queue")]
  end
  scheduler["cron-job.org<br/>10-minute dispatch · documented/config comment"]
  subgraph github["GitHub Actions · main · production-email environment"]
    worker["email-worker.yml · workflow_dispatch<br/>Node 22 · npm run email:work<br/>Reminder scheduler + queue worker"]
    diagnostic["native-schedule-check.yml<br/>5-minute heartbeat only · no email processing"]
  end
  oauth["Google OAuth token endpoint<br/>Refresh token → short-lived access token"]
  gmail["Gmail REST API<br/>messages.send · gmail.send scope"]
  inbox["Recipient inbox<br/>Gmail acceptance ≠ confirmed delivery"]
  forms["Google Forms<br/>/attendance iframe"]
  maps["Google Maps<br/>Portal venue iframe"]
  assets["MLH S3 trust badge<br/>Public image request"]
  links["External links<br/>MLH policies · Instagram · LinkedIn · venue site<br/>Optional external application CTA"]
  legacy["Legacy Leaderboard.js<br/>Apps Script HTTP endpoint<br/>Not mounted by current App.js"]
  person --> spa
  static -->|"HTML / JS / CSS / images / city JSON"| spa
  spa <-->|"Hosted auth SDK / session token"| clerk
  spa <-->|"HTTPS JSON or PDF · Bearer session JWT"| api
  api -->|"Identity lookup · 30s process cache"| clerk
  api <--> users
  api <--> apps
  api <--> rsvp
  api -->|"Enqueue in submission / decision / RSVP transaction"| jobs
  api -.->|"Admin run-due · needs provider credentials on API"| gmail
  scheduler -.->|"GitHub REST workflow dispatch · external config not checked"| worker
  worker <-->|"Atomically claim / update jobs"| jobs
  worker -->|"Validate decisions / reminder eligibility"| apps
  worker -->|"Read acceptance / RSVP status"| users
  worker -->|"OAuth2 refresh"| oauth
  worker -->|"MIME composed with Nodemailer · HTTPS REST"| gmail
  gmail --> inbox
  clerk -->|"Independent authentication email delivery"| inbox
  spa --> forms
  spa --> maps
  spa --> assets
  spa --> links
  legacy -.->|"Dormant plain Axios request"| script["Google Apps Script endpoint<br/>Backing datastore unverified"]
```

Solid arrows represent runtime connections present in active code. Dashed arrows mark an optional, externally configured, or dormant connection. The legacy Apps Script endpoint is separate from the application database; a backing Google Sheet is not proven by this repository.

## 2. Frontend and API components

The frontend is a static client application, not an SSR server. `SessionProvider` wraps the entire app with Clerk. Public content, event schedules, sponsors, team information, fonts, images, and country/city data are primarily repository assets. City suggestions fetch same-origin `/data/cities/*.json`, not a geocoding service.

```mermaid
flowchart TB
  root["index.js → SessionProvider → App.js / BrowserRouter"]
  root --> public["/ · MeadowHome<br/>/privacy · Privacy<br/>/attendance · Google Form"]
  root --> auth["/signup · /login · /forgot-password<br/>Custom account screens using Clerk"]
  root --> guard["RequireSession<br/>UI admin / preview checks"]
  guard --> portal["/portal · UserPortal<br/>profile / application / review / RSVP / location"]
  portal --> hacker["HackerApplication<br/>autosave · conflicts · resume upload"]
  portal --> organizer["AdminApplications<br/>paginated queue · review · reopen · CSV export"]
  portal --> attendance["RSVPForm<br/>yes/no · meal · shirt · consent"]
  portal --> client["createApiClient(getToken)<br/>Only configured backend origin receives JWT"]
  client --> middleware["Express JSON 64 KiB · CORS origin allowlist<br/>clerkMiddleware authorizedParties<br/>requireAuth: session + verified .edu + Mongo profile<br/>requirePortalAccess / requireAdmin / owner filters"]
  middleware --> userapi["/users<br/>GET /me · profile resolution<br/>owner/admin legacy reads"]
  middleware --> appapi["/applications<br/>GET /config · GET/POST/PATCH /me<br/>POST /me/submit · PUT/GET/DELETE /me/resume<br/>/admin list / export / detail / review / email"]
  middleware --> rsvpapi["/rsvp<br/>GET /config · POST /submit<br/>GET /rsvp · admin list"]
  middleware --> jobapi["/email-jobs · admin only<br/>GET / · POST /run-due<br/>POST /:id/retry · /reconcile · /cancel"]
  health["GET /health · public<br/>Registered before Clerk<br/>Server listens after DB/index initialization"]
```

- `/apply` redirects to `/portal?tab=application`; `/admin/applications` and `/admin/sendResult` redirect to the review tab. Old account-token URLs are compatibility routes. The old password/JWT API, split RSVP writes, status/result writes, and generic email scheduling respond with `410`.
- The backend makes the authoritative authorization decision. `users.admin` controls organizer privileges; ownership is derived from the verified identity, not a browser-supplied email. Profile lookup/create happens on authenticated requests, with no Clerk webhook implementation found.
- Every authenticated request verifies the session and reads MongoDB permissions. The Clerk identity lookup cache lasts 30 seconds, holds at most 2,000 entries per process, coalesces concurrent lookups, and fails closed after expiry. This is an in-memory cache, not Redis.
- Regular JSON bodies are capped at 64 KiB. Resume routes use raw `application/pdf` up to 512 KiB. PDF bytes live in MongoDB, are omitted from list/detail JSON, and download through an authorized attachment endpoint. **Current submit code requires a PDF**, despite older documentation calling it optional.
- The public homepage CTA can use `REACT_APP_APPLICATION_FORM`; otherwise it links to `/signup`. It does not replace existing portal application routes.

## 3. Data model and persistence

```mermaid
erDiagram
  CLERK_IDENTITY ||--o| USERS : "clerkUserId · lazy profile creation"
  USERS ||--o{ APPLICATIONS : "profileId · one per season"
  USERS ||--o| RSVP : "userId string · current attendance details"
  APPLICATIONS ||--o{ EMAIL_JOBS : "logical link via idempotency key / revision"
  USERS ||--o{ EMAIL_JOBS : "logical recipient / reminder profileId"
  USERS {
    ObjectId _id PK
    string clerkUserId UK
    string email UK
    string firstName
    string lastName
    boolean admin
    string status
    string acceptedRSVP
  }
  APPLICATIONS {
    ObjectId _id PK
    string season
    string clerkUserId
    ObjectId profileId
    string email
    object answers
    int revision
    int decisionRevision
    string state
    string reviewStatus
    object resume_binary_name_size_sha256
    array reviews
    array audit_latest_100
    object submissionSnapshot
    object previousAnswers
    string agreementVersion
  }
  RSVP {
    ObjectId _id PK
    string userId UK
    string firstName
    string lastName
    string email
    string mealPreference
    string dietRestriction
    string shirtSize
    boolean mlhAccept
    boolean mlhShareData
    boolean mlhSendEmail
  }
  EMAIL_JOBS {
    ObjectId _id PK
    string idempotencyKey UK
    string kind
    string to
    object payload
    string state
    date scheduledFor
    date nextAttemptAt
    int attempts
    int maxAttempts
    date lockedAt
    string lockedBy
    string providerMessageId
    object lastError
    date expiresAt
  }
```

Relationships are application-managed references, not database foreign keys. `CLERK_IDENTITY` lives outside MongoDB. Email jobs do not have a universal application foreign-key field: decision/submission jobs encode application/revision in their idempotency keys, while reminder payloads carry profile/season.

- `users`: unique email and sparse unique Clerk ID. Legacy password/token fields remain stored but are excluded from normal profile serialization and are not used for authentication.
- `applications`: strict collection validation; unique `(season, clerkUserId)`; compound review-queue index. Optimistic revisions protect against stale saves. Applicant responses remove internal review/audit/snapshot content. The API uses the native collection through the Mongoose connection.
- `rsvp`: Mongoose schema with unique `userId`; not partitioned by season. Yes upserts details; no deletes previous details. The profile's `acceptedRSVP` records the choice.
- `email_jobs`: unique idempotency key, due-job index, creation-time index, and `expiresAt` TTL index. Sent/cancelled jobs expire 90 days after completion once assigned expiry by a worker run. Waiting, failed, and uncertain jobs remain for investigation.
- Browser text recovery: user/season/editor-scoped localStorage; 24-hour expiry; clears on submission/sign-out. Cloud saves debounce at 800 ms and retry every five seconds. Resume bytes are not backed up to localStorage.
- There is no application object-storage service, dedicated queue broker, or server disk upload store in the current code. MLH's S3 badge is an externally hosted public image, not WiNGHacks file storage.

## 4. Main request and notification flows

```mermaid
sequenceDiagram
  actor Applicant
  participant UI as React / Clerk SDK
  participant Clerk as Clerk
  participant API as Express
  participant DB as MongoDB Atlas
  participant Worker as GitHub Actions worker
  participant Google as OAuth + Gmail API
  Applicant->>UI: Sign up / sign in + verify .edu email
  UI->>Clerk: Hosted authentication
  Clerk-->>UI: Session token
  UI->>API: GET /users/me + Bearer token
  API->>Clerk: Verify session and resolve identity (30s identity cache)
  API->>DB: Read/create profile (never auto-promote admin)
  DB-->>UI: Profile via API
  Applicant->>UI: Edit application
  UI->>UI: Immediate localStorage text backup
  UI->>API: PATCH /applications/me + revision (debounced)
  API->>DB: Compare-and-set draft / increment revision
  Applicant->>UI: Upload PDF then submit
  UI->>API: PUT resume then POST /applications/me/submit
  API->>DB: Transaction: submitted application + profile + received email job
  API-->>UI: Saved submitted application
  Note over Worker,DB: External cron dispatch / manual run starts worker independently
  Worker->>DB: Queue due reminders and atomically claim due job
  Worker->>Google: Refresh OAuth access token and send MIME via Gmail REST
  Google-->>Worker: Provider acceptance / message ID
  Worker->>DB: Persist sent state + provider ID
```

**Organizer decision:** admin review writes review status, reviewer notes/score, audit reason, revision/decisionRevision, profile status, and scheduled decision email in a MongoDB transaction. Decisions appear in the portal immediately; emails wait until their stored release time. Reopening returns the application to draft and invalidates old decision mail. CSV downloads are generated by the API and neutralize spreadsheet formula prefixes.

**RSVP:** only accepted users before `RSVP_DEADLINE` can submit. One transaction updates the profile, upserts/removes RSVP details, and queues a confirmation for yes. The worker generates configured reminders only for accepted submitted applications without a yes/no response, catches up within 24 hours of a reminder date, and rechecks eligibility/deadline before sending.

**Delivery recovery:** atomic job claims and unique enqueue keys protect concurrent processing, but do not guarantee exactly-once provider delivery. Confirmed failures retry with exponential delay (capped at one hour) up to five attempts. A stale sending lock after ten minutes, a send network ambiguity, or failure recording a successful send becomes `delivery_uncertain`. An organizer checks Gmail Sent manually and reconciles with a reason before retrying. Gmail's send-only OAuth scope cannot search Sent automatically.

## 5. Deployment, configuration, and operations

- **Frontend on Render:** root `front-end`; `npm ci && npm run build`; publish `build`; SPA rewrite to `/index.html`. `REACT_APP_CLERK_PUBLISHABLE_KEY`, `REACT_APP_API_BASE_URL`, `REACT_APP_PORTAL_ADMIN_ONLY`, and optional `REACT_APP_APPLICATION_FORM` are public build-time values. Changes require a rebuild.
- **Backend on Render:** Node 22, `npm start` / `npm run render-start`, `PORT` or 8081. Uses server-only `DB_URI` and Clerk keys, allowed origins, portal/application settings and deadlines. `DECISION_RELEASE_AT` is checked while loading application routes. Startup connects MongoDB, initializes user indexes, verifies the prepared unique application index, prepares email-job indexes, then opens the listener. `/health` and structured startup/request timing logs are present. No external APM/error tracking integration was found.
- **Email worker:** `.github/workflows/email-worker.yml` uses `workflow_dispatch`, main only, `production-email` environment, Ubuntu runner, Node 22, eight-minute timeout, batch size 50, and non-cancelling concurrency. Worker uses the native MongoDB driver and connects directly to the same production database; it does not call the web API or use Clerk. Server-side Google OAuth credentials reside in worker secrets. `APPLICATION_SEASON`, `RSVP_DEADLINE`, and `RSVP_REMINDER_DATES` are separate environment variables from Render's settings.
- **Scheduler:** the worker YAML comments document cron-job.org dispatch every ten minutes; actual external job/token configuration is outside the repository and unverified. The older EMAIL-JOBS.md paragraph describing native worker cron is stale. `.github/workflows/native-schedule-check.yml` has a native five-minute diagnostic schedule and does not access production services or send mail.
- **Manual mail processing:** `/email-jobs/run-due` can process the queue on the API host only if that host has provider credentials. The documented normal production setup keeps Gmail credentials on GitHub, so this route is conditional; queue listing/retry/cancel/reconcile are separate admin operations.
- **Production:** documented Atlas project `WiNGHacks Production`, `Cluster0`, `hackathon_db`; frontend `https://winghacks.com`; API `https://winghacks-backend.onrender.com`; matching live Clerk instance.
- **Development:** React `localhost:3000`, Express `localhost:8081`; Atlas `WiNGHacks Development` / `DevCluster` / `hackathon_dev`; matching Clerk test keys. Local launchers pin database/host and prevent accidental production startup. Development uses hosted Clerk, not a local Clerk service. Local worker execution is separate.
- **Staging:** documented API `https://winghacks-website-z1tf.onrender.com`, database `hackathon_staging`, Clerk test keys, local frontend origin. The staging sink records simulated provider IDs without transmitting mail and refuses other DB/live-key combinations.
- **Provisioning / maintenance:** `prepare-applications.js` manages validators/indexes; `clerk-migration.js` explicitly links legacy accounts; `authorize-gmail.js` bootstraps sender OAuth; dev seed and probes are operator tools. No container/orchestrator or Render infrastructure-as-code manifest was found. Atlas backup policy, DNS provider, hosted auto-deploy wiring, external cron credentials, service tiers and live allowlists are not established by source inspection.

## 6. Connected service boundaries

Google Forms attendance, Google Maps venue embeds, and the MLH trust-badge image are fetched directly by the browser. There is no backend synchronization from those services into MongoDB in this repository. MLH policy links/consent fields do not establish an MLH API/data-export integration. Instagram, LinkedIn, and venue links are navigation. Sponsor logos identify sponsors, not connected runtime services.

`Leaderboard.js` contains a plain Axios call to Google Apps Script, but current `App.js` routes use `MeadowHome` and do not mount that component. Legacy `Home.js` / `AboutUs.js` also retain old forms/maps content. These are dormant source paths and should not be depicted as active production data pipelines.

## Source map

- Entry/routing/build: [App.js](front-end/src/App.js), [index.js](front-end/src/index.js), [vite.config.mjs](front-end/vite.config.mjs), [README.md](README.md).
- Session/token boundaries: [SessionProvider.js](front-end/src/components/auth/SessionProvider.js), [api.js](front-end/src/components/api.js), [auth.js](back-end/middleware/auth.js), [identity-cache.js](back-end/middleware/identity-cache.js).
- API/persistence: [index.js](back-end/index.js), [Users.js](back-end/routes/Users.js), [Applications.js](back-end/routes/Applications.js), [RSVP.js](back-end/routes/RSVP.js), [definition.js](back-end/applications/definition.js), [storage.js](back-end/applications/storage.js), [user model](back-end/models/Users.js), [RSVP model](back-end/models/RSVP.js).
- Notifications: [EmailJobs.js](back-end/routes/EmailJobs.js), [jobs.js](back-end/emails/jobs.js), [reminders.js](back-end/emails/reminders.js), [gmail.js](back-end/services/gmail.js), [mailer.js](back-end/services/mailer.js), [process-email-jobs.js](back-end/scripts/process-email-jobs.js), [email-worker.yml](.github/workflows/email-worker.yml), [native-schedule-check.yml](.github/workflows/native-schedule-check.yml).
- Browser integrations: [Attendance.js](front-end/src/components/pages/Attendance.js), [PortalLocation.js](front-end/src/components/pages/applications/PortalLocation.js), [MeadowHome.js](front-end/src/components/pages/MeadowHome.js), [Leaderboard.js](front-end/src/components/pages/Leaderboard.js), [citySuggestions.js](front-end/src/utils/citySuggestions.js).
- Environment/operations context: [APPLICATIONS.md](APPLICATIONS.md), [EMAIL-JOBS.md](EMAIL-JOBS.md), [backend env example](back-end/.env.example), [frontend env example](front-end/.env.example). Where prose conflicts with runtime code, this architecture follows the code.
