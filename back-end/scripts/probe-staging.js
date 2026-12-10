// Authenticated, read-only baseline. Tokens are read from a private file, never logged.
const fs = require('node:fs');
const { performance } = require('node:perf_hooks');
const origin = 'https://winghacks-website-z1tf.onrender.com';
async function main() {
    if (!process.argv[2]) throw new Error('Provide a private JSON file containing an array of staging session tokens.');
    const tokens = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));
    if (!Array.isArray(tokens) || !tokens.length || tokens.length > 20) throw new Error('Use 1–20 staging sessions.');
    const subjects = new Set();
    for (const token of tokens) {
        const claims = JSON.parse(Buffer.from(String(token).split('.')[1], 'base64url').toString());
        if (!claims.sid || !claims.sub || !/^https:\/\/[a-z0-9-]+\.clerk\.accounts\.dev\/?$/.test(claims.iss || '') || claims.exp * 1000 <= Date.now()) {
            throw new Error('Only active Clerk development session tokens are accepted.');
        }
        subjects.add(claims.sub);
    }
    console.log(JSON.stringify({ target: origin, distinctUsers: subjects.size, mode: 'authenticated reads only' }));
    const paths = ['/users/me', '/applications/config', '/applications/me'];
    for (const concurrency of [5, 10, 20]) {
        let next = 0;
        const results = [];
        const started = performance.now();
        await Promise.all(Array.from({ length: concurrency }, async () => {
            while (next < concurrency * 2) {
                const index = next++;
                const start = performance.now();
                try {
                    const response = await fetch(origin + paths[index % paths.length], {
                        headers: { Authorization: `Bearer ${tokens[index % tokens.length]}`, Accept: 'application/json', Origin: 'http://localhost:3000' },
                        redirect: 'error', signal: AbortSignal.timeout(15000),
                    });
                    const body = await response.text();
                    const valid = response.status === 200 && (() => { try { JSON.parse(body); return true; } catch { return false; } })();
                    results.push({ status: response.status, valid, ms: performance.now() - start });
                } catch { results.push({ status: 'network_error', valid: false, ms: performance.now() - start }); }
            }
        }));
        const times = results.map(r => r.ms).sort((a, b) => a - b);
        const p95 = Math.round(times[Math.ceil(times.length * .95) - 1]);
        const errors = results.filter(r => !r.valid).length;
        console.log(JSON.stringify({ concurrency, requests: results.length, elapsedMs: Math.round(performance.now() - started), p95ms: p95, errors,
            statuses: results.reduce((out, r) => { out[r.status] = (out[r.status] || 0) + 1; return out; }, {}) }));
        if (errors || p95 > 3000) throw new Error('Stopped increasing load: request errors or p95 over 3 seconds.');
    }
}
main().catch(() => { console.error('Staging probe stopped. Check private session file, session expiry, and the aggregate results; no tokens were logged.'); process.exitCode = 1; });
