// Small read-only probe. Explicit target required; never submits application data.
const { performance } = require('node:perf_hooks');
const target = process.argv[2];
const count = Number(process.argv[3] || 5);
async function main() {
    if (!target) throw new Error('Usage: node scripts/probe-health.js https://backend.example.com 5');
    const url = new URL('/health', target);
    if (!['https:', 'http:'].includes(url.protocol) || url.username || url.password || !Number.isInteger(count) || count < 1 || count > 20) {
        throw new Error('Use an HTTP(S) origin and 1–20 sequential requests.');
    }
    for (let i = 0; i < count; i++) {
        const start = performance.now();
        const response = await fetch(url, { redirect: 'error', signal: AbortSignal.timeout(120000), cache: 'no-store' });
        const body = await response.json();
        console.log(JSON.stringify({ request: i + 1, status: response.status, elapsedMs: Math.round(performance.now() - start), healthy: body.status === 'ok' }));
        if (!response.ok || body.status !== 'ok') throw new Error('Health check failed.');
    }
}
main().catch(error => { console.error(error.message); process.exitCode = 1; });
