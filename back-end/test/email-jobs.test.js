const { test, before, after, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
const { MongoMemoryReplSet } = require('mongodb-memory-server');
const { MongoClient } = require('mongodb');
const { prepareEmailJobs, scheduleEmail, scheduleEmails, processDueEmailJobs, retryEmailJob, cancelEmailJob } = require('../emails/jobs');
const { renderEmail } = require('../emails/templates');
const { scheduleRsvpReminders, reminderSettings } = require('../emails/reminders');
const { ObjectId } = require('mongodb');

const scheduleEnv = { RSVP_DEADLINE: '2027-02-10T18:00:00.000Z', RSVP_REMINDER_DATES: '2027-02-07T18:00:00.000Z,2027-02-09T18:00:00.000Z' };
process.env.RSVP_DEADLINE = scheduleEnv.RSVP_DEADLINE;
let replica, client, db;
const now = new Date('2026-11-22T12:00:00.000Z');
const input = (key, overrides = {}) => ({ kind: 'application_received', to: 'hacker@example.edu', idempotencyKey: key, payload: { firstName: 'Alex' }, scheduledFor: now, ...overrides });

before(async () => {
  replica = await MongoMemoryReplSet.create({ replSet: { count: 1 } });
  client = new MongoClient(replica.getUri()); await client.connect(); db = client.db('email_jobs_test'); await prepareEmailJobs(db);
});
after(async () => { await client?.close(); await replica?.stop(); });
beforeEach(async () => { await db.collection('email_jobs').deleteMany({}); });

test('RSVP reminders target unanswered accepted applications and are idempotent for each date', async () => {
  await db.collection('users').deleteMany({});
  await db.collection('applications').deleteMany({});
  for (const [status, response] of [['Accepted', 'n/a'], ['Accepted', 'yes'], ['Accepted', 'no'], ['Rejected', 'n/a']]) {
    const profileId = new ObjectId();
    await db.collection('users').insertOne({ _id: profileId, email: 'hacker@example.edu', status, acceptedRSVP: response });
    await db.collection('applications').insertOne({ profileId, season: '2027', state: 'submitted', reviewStatus: status === 'Accepted' ? 'accepted' : 'rejected' });
  }
  const firstDate = new Date('2027-02-07T18:00:00Z');
  assert.equal((await scheduleRsvpReminders(db, { now, env: scheduleEnv })).created, 0);
  assert.equal((await scheduleRsvpReminders(db, { now: firstDate, env: scheduleEnv })).created, 1);
  assert.equal((await scheduleRsvpReminders(db, { now: firstDate, env: scheduleEnv })).created, 0);
  assert.equal((await scheduleRsvpReminders(db, { now: new Date('2027-02-09T18:00:00Z'), env: scheduleEnv })).created, 1);
  assert.equal((await scheduleRsvpReminders(db, { now: new Date('2027-02-10T18:00:00Z'), env: scheduleEnv })).created, 0);
  await db.collection('users').updateMany({}, { $set: { acceptedRSVP: 'yes' } });
  const summary = await processDueEmailJobs(db, { sendMail: async () => assert.fail('Responded hackers must not receive reminders') }, { now: () => new Date('2027-02-09T18:01:00Z') });
  assert.equal(summary.sent, 0);
  assert.equal(await db.collection('email_jobs').countDocuments({ state: 'cancelled' }), 2);
});

test('RSVP reminders send to eligible hackers and skip stale scheduling windows', async () => {
  await db.collection('users').deleteMany({});
  await db.collection('applications').deleteMany({});
  const profileId = new ObjectId();
  await db.collection('users').insertOne({ _id: profileId, email: 'hacker@example.edu', status: 'Accepted' });
  await db.collection('applications').insertOne({ profileId, season: '2027', state: 'submitted', reviewStatus: 'accepted' });
  assert.equal((await scheduleRsvpReminders(db, { now: new Date('2027-02-08T18:00:00Z'), env: scheduleEnv })).created, 0);
  const time = new Date('2027-02-09T18:00:00Z');
  await scheduleRsvpReminders(db, { now: time, env: scheduleEnv });
  const sent = [];
  assert.equal((await processDueEmailJobs(db, { sendMail: async message => { sent.push(message); return { messageId: 'reminder' }; } }, { now: () => time })).sent, 1);
  assert.equal(sent[0].to, 'hacker@example.edu');
  assert.throws(() => reminderSettings({ RSVP_REMINDER_DATES: 'invalid' }));
});

test('scheduling is idempotent and preserves the original job', async () => {
  const first = await scheduleEmail(db, input('application:test:one'), { now });
  const duplicate = await scheduleEmail(db, input('application:test:one', { kind: 'decision_rejected' }), { now: new Date(now.getTime() + 1000) });
  assert.equal(first.created, true); assert.equal(duplicate.created, false);
  assert.equal(await db.collection('email_jobs').countDocuments(), 1);
  assert.equal(duplicate.job.kind, 'application_received');
});

test('a batch sends every due job exactly once', async () => {
  await scheduleEmails(db, Array.from({ length: 5 }, (_, index) => input(`batch:test:${index}`, { to: `hacker${index}@example.edu` })), { now });
  const sent = [];
  const mailer = { sendMail: async message => { sent.push(message.to); return { messageId: `message-${sent.length}` }; } };
  const [a, b] = await Promise.all([
    processDueEmailJobs(db, mailer, { limit: 5, now: () => now, workerId: 'worker-a' }),
    processDueEmailJobs(db, mailer, { limit: 5, now: () => now, workerId: 'worker-b' }),
  ]);
  assert.equal(a.sent + b.sent, 5); assert.equal(new Set(sent).size, 5);
  assert.equal(await db.collection('email_jobs').countDocuments({ state: 'sent' }), 5);
  assert.equal((await processDueEmailJobs(db, mailer, { limit: 5, now: () => now })).sent, 0);
});

test('failures retry without storing private error details and can later succeed', async () => {
  const scheduled = await scheduleEmail(db, input('retry:test:one'), { now });
  const failure = Object.assign(new Error('token=private-secret'), { code: 'GMAIL_SEND_FAILED' });
  const first = await processDueEmailJobs(db, { sendMail: async () => { throw failure; } }, { now: () => now });
  assert.equal(first.retried, 1);
  let job = await db.collection('email_jobs').findOne({ _id: scheduled.job._id });
  assert.equal(job.state, 'retrying'); assert.equal(job.lastError.message, 'Email delivery failed.');
  assert.ok(!JSON.stringify(job).includes('private-secret'));
  const retryAt = job.nextAttemptAt;
  const second = await processDueEmailJobs(db, { sendMail: async () => ({ messageId: 'success' }) }, { now: () => retryAt });
  assert.equal(second.sent, 1);
  job = await db.collection('email_jobs').findOne({ _id: scheduled.job._id });
  assert.equal(job.state, 'sent'); assert.equal(job.attempts, 2);
});

test('future jobs wait, cancellation is final, and failed jobs can be reset', async () => {
  const future = await scheduleEmail(db, input('future:test:one', { scheduledFor: new Date(now.getTime() + 3600000) }), { now });
  assert.equal((await processDueEmailJobs(db, { sendMail: async () => assert.fail() }, { now: () => now })).claimed, 0);
  assert.equal((await cancelEmailJob(db, String(future.job._id), now)).state, 'cancelled');
  const failed = await scheduleEmail(db, input('failed:test:one'), { now });
  await db.collection('email_jobs').updateOne({ _id: failed.job._id }, { $set: { state: 'failed', attempts: 5 } });
  const retried = await retryEmailJob(db, String(failed.job._id), now);
  assert.equal(retried.state, 'scheduled'); assert.equal(retried.attempts, 0);
});

test('templates include accessible text and escape user-provided HTML', () => {
  const message = renderEmail('decision_accepted', { firstName: '<script>alert(1)</script>', portalUrl: 'https://winghacks.com/portal' });
  assert.match(message.text, /Hacker portal/); assert.match(message.html, /&lt;script&gt;/); assert.ok(!message.html.includes('<script>'));
});
test('production emails do not disclose decisions; local messages retain distinct labels', () => {
  for (const kind of ['decision_accepted', 'decision_waitlisted', 'decision_rejected']) {
    const message = renderEmail(kind);
    assert.equal(message.subject, 'Your WiNGHacks application update');
    assert.ok(!/accepted|waitlist|rejected/i.test(message.text));
    assert.match(message.text, /tab=application/);
    assert.ok(renderEmail(kind, {}, { localTesting: true }).subject.includes(kind));
  }
});

test('application receipts and RSVP emails explain their purpose', () => {
  const subjects = new Set();
  for (const kind of ['application_received', 'rsvp_reminder', 'rsvp_confirmed', 'rsvp_declined']) {
    const message = renderEmail(kind);
    subjects.add(message.subject);
    assert.match(message.text, /tab=application/);
    assert.ok(renderEmail(kind, {}, { localTesting: true }).subject.includes(kind));
  }
  assert.equal(subjects.size, 4);
  assert.match(renderEmail('application_received').text, /submitted successfully/);
  assert.match(renderEmail('rsvp_reminder').text, /haven’t received your RSVP/);
  assert.match(renderEmail('rsvp_confirmed').text, /confirming that you’ll attend/);
});

test('answer corrections preserve queued decisions while a new decision invalidates the old job', async () => {
  const { ObjectId } = require('mongodb');
  const id = new ObjectId();
  await db.collection('applications').insertOne({ _id: id, state: 'submitted', reviewStatus: 'accepted', revision: 12, decisionRevision: 5 });
  await scheduleEmail(db, input(`decision:${id}:5`, { kind: 'decision_accepted' }), { now });
  let sends = 0;
  const mailer = { sendMail: async () => { sends++; return { messageId: 'gmail' }; } };
  assert.equal((await processDueEmailJobs(db, mailer, { now: () => now })).sent, 1);
  await scheduleEmail(db, input(`decision:${id}:4`, { kind: 'decision_accepted' }), { now });
  await processDueEmailJobs(db, mailer, { now: () => now });
  assert.equal(sends, 1);
  await processDueEmailJobs(db, mailer, { now: () => now });
  const retained = await db.collection('email_jobs').findOne({ state: 'sent' });
  assert.equal(retained.expiresAt.getTime(), now.getTime() + 90 * 86400000);
});

test('unapproved portal links cannot appear in production emails', () => {
  const message = renderEmail('decision_accepted', { portalUrl: 'https://attacker.example/steal' });
  assert.ok(!message.html.includes('attacker.example'));
  assert.match(message.html, /https:\/\/winghacks.com\/portal/);
});

test('accepted email with a failed success write becomes uncertain and is never automatically resent', async () => {
  const scheduled = await scheduleEmail(db, input('crash:test:accepted'), { now });
  let sends = 0;
  const collection = db.collection('email_jobs');
  const wrappedDb = { collection: () => ({
    findOneAndUpdate: (...args) => collection.findOneAndUpdate(...args),
    updateMany: (...args) => collection.updateMany(...args),
    updateOne: (filter, update) => {
      if (update.$set.state === 'sent') throw Error('Simulated database outage after Gmail acceptance');
      return collection.updateOne(filter, update);
    },
  }) };
  const mailer = { sendMail: async message => { sends++; assert.match(message.messageId, /winghacks-/); return { messageId: 'gmail-accepted' }; } };
  const summary = await processDueEmailJobs(wrappedDb, mailer, { now: () => now });
  assert.equal(summary.uncertain, 1);
  const job = await collection.findOne({ _id: scheduled.job._id });
  assert.equal(job.state, 'delivery_uncertain'); assert.equal(job.providerMessageId, 'gmail-accepted');
  await processDueEmailJobs(db, mailer, { now: () => new Date(now.getTime() + 3600000) });
  assert.equal(sends, 1);
  assert.equal(await retryEmailJob(db, String(job._id)), null);
});

test('abandoned sending locks become uncertain and scoped tests leave other jobs untouched', async () => {
  const first = await scheduleEmail(db, input('scope:test:first'), { now });
  const other = await scheduleEmail(db, input('scope:test:other'), { now });
  await processDueEmailJobs(db, { sendMail: async () => ({ messageId: 'test' }) }, { now: () => now, jobIds: [first.job._id] });
  assert.equal((await db.collection('email_jobs').findOne({ _id: other.job._id })).state, 'scheduled');
  await db.collection('email_jobs').updateOne({ _id: other.job._id }, { $set: { state: 'sending', lockedAt: now } });
  await processDueEmailJobs(db, { sendMail: async () => assert.fail('Must not resend') }, { now: () => new Date(now.getTime() + 3600000) });
  assert.equal((await db.collection('email_jobs').findOne({ _id: other.job._id })).state, 'delivery_uncertain');
});
