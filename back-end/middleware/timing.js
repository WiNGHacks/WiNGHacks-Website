const { performance } = require('node:perf_hooks');
function requestTiming(req, res, next) {
    const started = performance.now();
    res.locals.timings = {};
    res.once('finish', () => {
        if (process.env.PERFORMANCE_LOGS !== 'true') return;
        // Route templates only: never log tokens, query strings, email, or IDs.
        console.log(JSON.stringify({ event: 'request_timing', method: req.method,
            route: req.route?.path || 'unmatched', status: res.statusCode,
            totalMs: Math.round(performance.now() - started), ...res.locals.timings }));
    });
    next();
}
module.exports = { requestTiming };
