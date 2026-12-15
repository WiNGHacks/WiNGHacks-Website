// Isolated only: never loads .env, connects to Atlas, or sends email.
const assert = require('node:assert/strict');
const { performance } = require('node:perf_hooks');
const express = require('express');
const mongoose = require('mongoose');
const { MongoMemoryReplSet } = require('mongodb-memory-server');

Object.assign(process.env, {
  APPLICATIONS_OPEN: 'true', APPLICATION_DEADLINE: '', APPLICATION_SEASON: 'stress',
  PORTAL_ADMIN_ONLY: 'false', DECISION_RELEASE_AT: '2099-01-01T18:00:00Z',
  RSVP_DEADLINE: '2099-02-01T18:00:00Z', FRONT_END_URL: 'https://example.invalid',
});
const { createApplicationRouter } = require('../routes/Applications');
const { createSubmitRsvp } = require('../routes/RSVP');
const { prepareApplications } = require('../applications/storage');
const { fields } = require('../applications/definition');
const { prepareEmailJobs, processDueEmailJobs } = require('../emails/jobs');
const { scheduleRsvpReminders } = require('../emails/reminders');
const Users = require('../models/Users');
const RSVP = require('../models/RSVP');

const count = Number(process.argv[2] || 500);
const concurrency = Number(process.argv[3] || 50);
assert(Number.isInteger(count) && count >= 10 && count <= 2000, 'Applicants must be 10–2000');
assert(Number.isInteger(concurrency) && concurrency >= 1 && concurrency <= 200, 'Concurrency must be 1–200');
let replica, server;
const metrics = new Map();
async function pool(items, operation) {
  let cursor = 0;
  const outcomes = await Promise.allSettled(Array.from({ length: Math.min(concurrency, items.length) }, async () => {
    while (cursor < items.length) await operation(items[cursor++]);
  }));
  for (const result of outcomes) if (result.status === 'rejected') throw result.reason;
}
async function main() {
  replica = await MongoMemoryReplSet.create({ replSet: { count: 1 } });
  await mongoose.connect(replica.getUri(), { dbName: 'portal_stress', maxPoolSize: 100 });
  const db = mongoose.connection.db;
  await prepareApplications(db); await prepareEmailJobs(db);
  await Promise.all([RSVP.init(), Users.init()]);
  const people = Array.from({ length: count }, (_, i) => ({
    _id: new mongoose.Types.ObjectId(), clerkUserId: `stress-${i}`, email: `stress-${i}@example.invalid`,
    firstName: 'Synthetic', lastName: `Applicant ${i}`, status: 'Not Applied', acceptedRSVP: 'n/a', admin: false, i,
  }));
  const admin = { _id: new mongoose.Types.ObjectId(), clerkUserId: 'stress-admin', email: 'admin@example.invalid', admin: true };
  await db.collection('users').insertMany([...people, admin]);
  const authenticate = async (req, res, next) => {
    try {
      req.user = await db.collection('users').findOne({ clerkUserId: req.get('Test-Identity') || '' });
      if (!req.user) return res.sendStatus(401);
      next();
    } catch (error) { next(error); }
  };
  const app = express(); app.use(express.json({ limit: '64kb' }));
  app.use('/applications', createApplicationRouter({ authenticate }));
  app.post('/rsvp/submit', authenticate, createSubmitRsvp());
  server = app.listen(0, '127.0.0.1');
  await new Promise(resolve => server.once('listening', resolve));
  const base = `http://127.0.0.1:${server.address().port}`;
  async function request(label, person, path, method = 'GET', body, expected = 200, extra = {}) {
    const start = performance.now();
    const response = await fetch(base + path, { method, signal: AbortSignal.timeout(60000), headers: {
      'Test-Identity': person.clerkUserId, 'Content-Type': Buffer.isBuffer(body) ? 'application/pdf' : 'application/json', ...extra,
    }, ...(body === undefined ? {} : { body: Buffer.isBuffer(body) ? body : JSON.stringify(body) }) });
    const data = await response.json();
    if (!metrics.has(label)) metrics.set(label, []);
    metrics.get(label).push({ ms: performance.now() - start, status: response.status });
    assert.equal(response.status, expected, `${label}: ${JSON.stringify(data)}`);
    return data;
  }
  const answers = Object.fromEntries(fields.map(f => [f.key, f.type === 'checkbox' ? true : f.options ? f.options[0] : f.key === 'phone' ? '+1 (352) 555-0123' : f.key === 'graduationYear' ? '2028' : f.type === 'url' ? '' : 'Synthetic load test answer']));
  const pdf = Buffer.from('%PDF-1.4\n' + 'x'.repeat(100 * 1024) + '\n%%EOF');
  const started = performance.now();
  await pool(people, async person => {
    if (person.i % 10 === 0) return; // Registered, no application.
    let doc = await request('create', person, '/applications/me', 'POST', {});
    doc = await request('save', person, '/applications/me', 'PATCH', { revision: doc.revision, answers });
    if (person.i % 10 === 1) return; // Saved draft.
    doc = await request('upload 100KB', person, '/applications/me/resume', 'PUT', pdf, 200, { 'X-Application-Revision': String(doc.revision), 'X-File-Name': 'synthetic.pdf' });
    doc = await request('submit', person, '/applications/me/submit', 'POST', { revision: doc.revision });
    await request('repeat submit', person, '/applications/me/submit', 'POST', { revision: doc.revision });
    person.application = doc;
  });
  console.log('Application burst complete; testing decisions and attendance.');
  await pool(people.filter(p => p.application), async person => {
    const bucket = person.i % 10;
    if (bucket === 2) return; // Pending review.
    const status = bucket === 3 ? 'waitlisted' : bucket === 4 ? 'rejected' : 'accepted';
    const doc = person.application;
    await request('review', admin, `/applications/admin/${doc._id}`, 'PATCH', { revision: doc.revision, action: 'review', status, score: 4, notes: 'Synthetic review', reason: 'Isolated load test' });
    if (status !== 'accepted') {
      await request('reject ineligible RSVP', person, '/rsvp/submit', 'POST', { acceptedRSVP: 'no' }, 403);
    } else if (bucket !== 5) {
      const body = { acceptedRSVP: bucket === 6 ? 'no' : 'yes', mealPreference: 'Saturday Lunch', shirtSize: 'M', mlhAccept: true, mlhShareData: true, mlhSendEmail: false };
      await request('RSVP', person, '/rsvp/submit', 'POST', body);
      await request('repeat RSVP', person, '/rsvp/submit', 'POST', body);
    }
  });
  await pool(people.slice(0, 100), async person => {
    await request('profile application read', person, '/applications/me');
    await request('organizer list', admin, `/applications/admin?review=all&page=${person.i % 10 + 1}`);
  });
  const drafts = people.filter(p => p.i % 10 === 1);
  await pool(drafts, async person => {
    const doc = await request('draft read', person, '/applications/me');
    const attempts = await Promise.all([0, 1].map(() => fetch(base + '/applications/me', { method: 'PATCH', headers: { 'Content-Type': 'application/json', 'Test-Identity': person.clerkUserId }, body: JSON.stringify({ revision: doc.revision, answers: { firstName: 'Concurrent' } }), signal: AbortSignal.timeout(60000) }).then(async r => { await r.text(); return r.status; })));
    assert.deepEqual(attempts.sort(), [200, 409], 'Concurrent saves must prevent lost updates');
  });
  const expected = predicate => people.filter(predicate).length;
  assert.equal(await db.collection('applications').countDocuments(), expected(p => p.i % 10 !== 0));
  assert.equal(await db.collection('email_jobs').countDocuments({ kind: 'application_received' }), expected(p => p.i % 10 >= 2));
  assert.equal(await db.collection('email_jobs').countDocuments({ kind: 'rsvp_confirmed' }), expected(p => p.i % 10 >= 7));
  assert.equal(await RSVP.countDocuments(), expected(p => p.i % 10 >= 7));
  assert.equal(await db.collection('email_jobs').countDocuments({ kind: 'rsvp_declined' }), 0);
  for (const person of people) {
    const stored = await Users.findById(person._id).lean();
    const b = person.i % 10;
    assert.equal(stored.status, b < 2 ? 'Not Applied' : b === 2 ? 'Applied' : b === 3 ? 'Waitlisted' : b === 4 ? 'Rejected' : 'Accepted');
    assert.equal(stored.acceptedRSVP, b >= 7 ? 'yes' : b === 6 ? 'no' : 'n/a');
  }
  const deliveries = new Set();
  const sink = { sendMail: async message => {
    assert(!deliveries.has(message.messageId), 'Duplicate email delivery'); deliveries.add(message.messageId);
    return { messageId: message.messageId };
  } };
  async function drain(now = () => new Date()) {
    for (;;) {
      const batches = await Promise.all(Array.from({ length: 4 }, (_, i) => processDueEmailJobs(db, sink, { workerId: `stress-worker-${i}`, limit: 100, now })));
      assert(batches.every(b => !b.failed && !b.retried && !b.uncertain));
      if (batches.every(b => b.claimed === 0)) break;
    }
  }
  await drain();
  assert.equal(deliveries.size, expected(p => p.i % 10 >= 2) + expected(p => p.i % 10 >= 7));
  assert.equal(await db.collection('email_jobs').countDocuments({ state: 'scheduled' }), expected(p => p.i % 10 >= 3));
  const reminderTime = new Date('2099-01-02T18:00:00Z');
  const reminderOptions = { now: reminderTime, env: { ...process.env, RSVP_REMINDER_DATES: reminderTime.toISOString() } };
  assert.equal((await scheduleRsvpReminders(db, reminderOptions)).created, expected(p => p.i % 10 === 5));
  assert.equal((await scheduleRsvpReminders(db, reminderOptions)).created, 0);
  await drain(() => reminderTime);
  assert.equal(deliveries.size, expected(p => p.i % 10 >= 2) + expected(p => p.i % 10 >= 7) + expected(p => p.i % 10 >= 3) + expected(p => p.i % 10 === 5));
  assert.equal(await db.collection('email_jobs').countDocuments({ state: { $in: ['scheduled', 'sending', 'retrying', 'failed', 'delivery_uncertain'] } }), 0);
  const timings = Object.fromEntries([...metrics].map(([label, values]) => {
    const times = values.map(v => v.ms).sort((a, b) => a - b);
    const percentile = p => Math.round(times[Math.ceil(times.length * p) - 1]);
    return [label, { requests: times.length, p50ms: percentile(.5), p95ms: percentile(.95), p99ms: percentile(.99), maxMs: Math.round(times.at(-1)) }];
  }));
  console.log(JSON.stringify({ applicants: count, concurrency, elapsedSeconds: Math.round((performance.now() - started) / 1000), assertions: 'passed', simulatedEmails: deliveries.size, timings }, null, 2));
}
main().catch(error => { console.error(error); process.exitCode = 1; }).finally(async () => {
  if (server) await new Promise(resolve => server.close(resolve));
  await mongoose.disconnect(); await replica?.stop();
});
