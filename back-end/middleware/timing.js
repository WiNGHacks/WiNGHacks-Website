const { performance } = require("node:perf_hooks");
function requestTiming(req, res, next) {
  const started = performance.now();
  res.locals.timings = {};
  res.once("finish", () => {
    if (
      /^\/(applications|users|rsvp)\//.test(req.originalUrl || "") &&
      !req.originalUrl.includes("/admin/") &&
      req.method !== "OPTIONS"
    ) {
      samples.push({
        time: Date.now(),
        ms: Math.round(performance.now() - started),
        error: res.statusCode >= 500,
      });
      if (samples.length > 10000) samples.shift();
    }
    if (process.env.PERFORMANCE_LOGS !== "true") return;
    // Route templates only: never log tokens, query strings, email, or IDs.
    console.log(
      JSON.stringify({
        event: "request_timing",
        method: req.method,
        route: req.route?.path || "unmatched",
        status: res.statusCode,
        totalMs: Math.round(performance.now() - started),
        ...res.locals.timings,
      }),
    );
  });
  next();
}
module.exports = { requestTiming };

const samples = [];
module.exports.snapshot = function snapshot() {
  const { percentile } = require("../applications/analytics");
  const recent = samples.filter((x) => x.time >= Date.now() - 3600000);
  const minutes = new Map();
  for (const sample of recent) {
    const minute = Math.floor(sample.time / 60000);
    minutes.set(minute, (minutes.get(minute) || 0) + 1);
  }
  const ms = recent.map((x) => x.ms);
  return {
    requests: ms.length,
    errors: recent.filter((x) => x.error).length,
    p50: percentile(ms, 0.5),
    p95: percentile(ms, 0.95),
    peak: Math.max(0, ...minutes.values()),
  };
};
