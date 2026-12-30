# Test portal request timings locally

Paste each command from any directory inside the website repo, including `back-end/`. Each command finds the repo root automatically. This walkthrough assumes your local Clerk and development database settings are already configured, and uses `jq` to export the logs.

## 1. Start the backend with timing logs

In terminal 1, stop any previous backend with Ctrl+C. Start a fresh run on port 8081.

```sh
(
  cd "$(git rev-parse --show-toplevel)" || exit 1
  (cd back-end && PERFORMANCE_LOGS=true node scripts/start-local.js) 2>&1 \
    | tee output/wing-request-timing.log
)
```

Leave this terminal running. Wait for the server to report that it is listening. Each new run replaces the previous raw log and starts with an empty dashboard timing buffer.

## 2. Start the frontend

In terminal 2, stop any older frontend or sample preview occupying port 3000, then run:

```sh
npm --prefix "$(git rev-parse --show-toplevel)/front-end" start
```

Leave this terminal running as well.

## 3. Generate and inspect portal requests

1. Open [local sign-in](http://localhost:3000/login) and sign in with a development account that has organizer access.
2. Visit the **Application** tab and let it finish loading. Reload it several times to generate profile and application configuration requests.
3. Open **Analytics → Performance** in the signed-in portal. Refresh the dashboard and record the request count, median latency, 95th percentile, and error rate.
4. Export immediately while the browser is idle so the raw samples and dashboard snapshot cover the same activity. Keep the whole exercise within an hour of starting the backend.

## 4. Export the TSV

In terminal 3, run:

```sh
(
  cd "$(git rev-parse --show-toplevel)" || exit 1
  {
    printf 'method\troute\tstatus\ttotalMs\n'
    jq -Rr '
      fromjson?
      | select(.event == "request_timing")
      | [.method, .route, .status, .totalMs]
      | @tsv
    ' output/wing-request-timing.log
  } > output/request-timing.tsv

  head output/request-timing.tsv
)
```

Open [request-timing.tsv](request-timing.tsv) in your editor or spreadsheet. If you see only the header, check whether [the raw log](wing-request-timing.log) has timing entries:

```sh
grep '"event":"request_timing"' "$(git rev-parse --show-toplevel)/output/wing-request-timing.log" | head
```

If there are none, confirm that terminal 1 is running the logging command and check the browser's Network panel for completed requests to port 8081.

## 5. Compare the metrics

- Keep requests under `/applications/`, `/users/`, and `/rsvp/`. Skip `OPTIONS` and URLs containing `/admin/`. Logs use route templates, so `/me` can represent `/users/me` and `/config` can represent `/applications/config`. Use the browser's Network panel to identify any ambiguous routes.
- Keep both `200` and `304` responses. Count all eligible rows to get `N`.
- Sort eligible `totalMs` values from smallest to largest. Counting from 1, p50 is the value at position `ceil(N × 0.50)` and p95 is the value at position `ceil(N × 0.95)`.
- Compute error rate as `100 × (eligible responses with status 500 or higher) ÷ N`. Round to two decimal places.
- The dashboard retains up to 10,000 eligible requests in memory and uses those completed within the past hour. Run the check shortly after startup to match the export.

Both generated files stay in `output/`. Stop the servers with Ctrl+C when finished.
