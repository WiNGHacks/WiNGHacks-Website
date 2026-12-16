const { configuredDate } = require('../utils/scheduleConfig');
const { ObjectId } = require('mongodb');
const { renderEmail, kinds } = require('./templates');

const states = ['scheduled', 'sending', 'retrying', 'sent', 'failed', 'cancelled', 'delivery_uncertain'];
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

async function prepareEmailJobs(db) {
  const collection = db.collection('email_jobs');
  await collection.createIndex({ idempotencyKey: 1 }, { name: 'email_job_idempotency', unique: true });
  await collection.createIndex({ state: 1, scheduledFor: 1, nextAttemptAt: 1 }, { name: 'email_job_due' });
  await collection.createIndex({ createdAt: -1 }, { name: 'email_job_created' });
  await collection.createIndex({ expiresAt: 1 }, { name: 'email_job_retention', expireAfterSeconds: 0 });
}

function validateJob(input) {
  if (!input || !kinds.has(input.kind)) throw new Error('Choose a supported email kind.');
  const to = String(input.to || '').trim().toLowerCase();
  if (!EMAIL_PATTERN.test(to) || to.length > 254) throw new Error('Enter a valid recipient email.');
  const idempotencyKey = String(input.idempotencyKey || '').trim();
  if (!/^[a-zA-Z0-9:._-]{8,200}$/.test(idempotencyKey)) throw new Error('Provide a safe idempotency key between 8 and 200 characters.');
  const scheduledFor = input.scheduledFor ? new Date(input.scheduledFor) : new Date();
  if (Number.isNaN(scheduledFor.getTime())) throw new Error('Provide a valid scheduled time.');
  const payload = input.payload && typeof input.payload === 'object' && !Array.isArray(input.payload) ? input.payload : {};
  if (JSON.stringify(payload).length > 10000) throw new Error('Email payload is too large.');
  return { kind: input.kind, to, idempotencyKey, scheduledFor, payload };
}

async function scheduleEmail(db, input, { now = new Date(), session } = {}) {
  const job = validateJob(input);
  if (session) {
    const existing = await db.collection('email_jobs').findOne({ idempotencyKey: job.idempotencyKey }, { session });
    if (existing) return { job: existing, created: false };
  }
  const document = { ...job, state: 'scheduled', attempts: 0, maxAttempts: 5, nextAttemptAt: job.scheduledFor, createdAt: now, updatedAt: now, lockedAt: null, lockedBy: null, sentAt: null, cancelledAt: null, providerMessageId: null, lastError: null };
  try {
    const result = await db.collection('email_jobs').insertOne(document, { session });
    return { job: { _id: result.insertedId, ...document }, created: true };
  } catch (error) {
    if (error.code !== 11000) throw error;
    return { job: await db.collection('email_jobs').findOne({ idempotencyKey: job.idempotencyKey }), created: false };
  }
}

async function scheduleEmails(db, inputs, options) {
  if (!Array.isArray(inputs) || !inputs.length || inputs.length > 100) throw new Error('Schedule between 1 and 100 email jobs.');
  const results = [];
  for (const input of inputs) results.push(await scheduleEmail(db, input, options));
  return results;
}

async function claimJob(db, { now, workerId, lockTimeoutMs, jobIds }) {
  const stale = new Date(now.getTime() - lockTimeoutMs);
  const scope = jobIds ? { _id: { $in: jobIds } } : {};
  await db.collection('email_jobs').updateMany(
    { ...scope, state: 'sending', lockedAt: { $lte: stale } },
    { $set: { state: 'delivery_uncertain', updatedAt: now, lastError: { code: 'INTERRUPTED_SEND', message: 'Check the sender Sent folder before retrying.' } } },
  );
  return db.collection('email_jobs').findOneAndUpdate(
    { ...scope, $or: [
      { state: { $in: ['scheduled', 'retrying'] }, scheduledFor: { $lte: now }, nextAttemptAt: { $lte: now }, $expr: { $lt: ['$attempts', '$maxAttempts'] } },
    ] },
    { $set: { state: 'sending', lockedAt: now, lockedBy: workerId, updatedAt: now }, $inc: { attempts: 1 } },
    { sort: { nextAttemptAt: 1, createdAt: 1 }, returnDocument: 'after' },
  );
}

function safeError(error) {
  return { code: String(error?.code || 'EMAIL_SEND_FAILED').replace(/[^A-Z0-9_-]/gi, '').slice(0, 100), message: 'Email delivery failed.' };
}

async function processDueEmailJobs(db, mailer, { limit = 25, now = () => new Date(), workerId = `worker-${process.pid}`, lockTimeoutMs = 10 * 60 * 1000, jobIds } = {}) {
  const rsvpDeadline = configuredDate('RSVP_DEADLINE');
  // Preserve unresolved jobs. Completed jobs expire 90 days after completion.
  await db.collection('email_jobs').updateMany(
    { state: { $in: ['sent', 'cancelled'] }, expiresAt: { $exists: false } },
    [{ $set: { expiresAt: { $dateAdd: { startDate: { $ifNull: ['$sentAt', { $ifNull: ['$cancelledAt', '$updatedAt'] }] }, unit: 'day', amount: 90 } } } }],
  );
  const summary = { claimed: 0, sent: 0, retried: 0, failed: 0, uncertain: 0 };
  for (let index = 0; index < Math.min(100, Math.max(1, limit)); index += 1) {
    const claimedAt = now();
    const job = await claimJob(db, { now: claimedAt, workerId, lockTimeoutMs, jobIds });
    if (!job) break;
    summary.claimed += 1;
    if (job.kind === 'rsvp_reminder' && job.idempotencyKey.startsWith('rsvp-reminder:')) {
      const deadline = rsvpDeadline;
      const id = job.payload?.profileId;
      const profile = ObjectId.isValid(id || '') && await db.collection('users').findOne({ _id: new ObjectId(id), status: 'Accepted', acceptedRSVP: { $nin: ['yes', 'no'] } });
      const application = profile && await db.collection('applications').findOne({ profileId: profile._id, season: job.payload.season, state: 'submitted', reviewStatus: 'accepted', deletedAt: null });
      if (!application || !Number.isFinite(deadline.getTime()) || now() >= deadline) {
        await db.collection('email_jobs').updateOne({ _id: job._id, lockedBy: workerId }, { $set: { state: 'cancelled', cancelledAt: now(), lockedAt: null, lockedBy: null, lastError: { code: 'REMINDER_NOT_NEEDED', message: 'RSVP reminder is no longer applicable.' } } });
        continue;
      }
      job.to = profile.email;
    }
    // Decision emails must still match the saved application when released.
    if (job.idempotencyKey.startsWith('decision:')) {
      const [, applicationId, revision] = job.idempotencyKey.split(':');
      const application = ObjectId.isValid(applicationId) && await db.collection('applications').findOne({ _id: new ObjectId(applicationId), $or: [{ decisionRevision: Number(revision) }, { decisionRevision: { $exists: false }, revision: Number(revision) }], state: 'submitted', deletedAt: null, reviewStatus: job.kind.replace('decision_', '') });
      if (!application) {
        await db.collection('email_jobs').updateOne({ _id: job._id, lockedBy: workerId }, { $set: { state: 'cancelled', cancelledAt: now(), lockedAt: null, lockedBy: null, lastError: { code: 'DECISION_CHANGED', message: 'Application changed after this email was scheduled.' } } });
        continue;
      }
    }
    let accepted = false;
    let providerMessageId = null;
    try {
      const message = renderEmail(job.kind, job.payload, { localTesting: db.databaseName === 'hackathon_dev' });
      const info = await mailer.sendMail({ to: job.to, ...message, messageId: `<winghacks-${job._id}@winghacks.com>` });
      accepted = true;
      providerMessageId = String(info?.messageId || '');
      await db.collection('email_jobs').updateOne(
        { _id: job._id, state: 'sending', lockedBy: workerId },
        { $set: { state: 'sent', sentAt: now(), updatedAt: now(), providerMessageId: String(info?.messageId || ''), lastError: null, lockedAt: null, lockedBy: null } },
      );
      summary.sent += 1;
    } catch (error) {
      if (accepted || error.deliveryUncertain) {
        await db.collection('email_jobs').updateOne(
          { _id: job._id, state: 'sending', lockedBy: workerId },
          { $set: { state: 'delivery_uncertain', providerMessageId, updatedAt: now(), lastError: { code: 'DELIVERY_UNCERTAIN', message: 'Check the sender Sent folder before retrying.' }, lockedAt: null, lockedBy: null } },
        );
        summary.uncertain += 1;
        continue;
      }
      const exhausted = job.attempts >= job.maxAttempts;
      const delayMinutes = Math.min(60, 2 ** Math.max(0, job.attempts - 1));
      await db.collection('email_jobs').updateOne(
        { _id: job._id, state: 'sending', lockedBy: workerId },
        { $set: { state: exhausted ? 'failed' : 'retrying', nextAttemptAt: new Date(now().getTime() + delayMinutes * 60 * 1000), updatedAt: now(), lastError: safeError(error), lockedAt: null, lockedBy: null } },
      );
      summary[exhausted ? 'failed' : 'retried'] += 1;
    }
  }
  return summary;
}

async function retryEmailJob(db, id, now = new Date()) {
  if (!ObjectId.isValid(id)) return null;
  return db.collection('email_jobs').findOneAndUpdate(
    { _id: new ObjectId(id), state: { $in: ['failed', 'retrying'] } },
    { $set: { state: 'scheduled', scheduledFor: now, nextAttemptAt: now, attempts: 0, updatedAt: now, lastError: null }, $unset: { expiresAt: '' } },
    { returnDocument: 'after' },
  );
}

async function cancelEmailJob(db, id, now = new Date()) {
  if (!ObjectId.isValid(id)) return null;
  return db.collection('email_jobs').findOneAndUpdate(
    { _id: new ObjectId(id), state: { $in: ['scheduled', 'retrying'] } },
    { $set: { state: 'cancelled', cancelledAt: now, updatedAt: now } },
    { returnDocument: 'after' },
  );
}

async function reconcileEmailJob(db, id, { outcome, reason, actor }, now = new Date()) {
  if (!ObjectId.isValid(id) || !['sent', 'retry'].includes(outcome) || typeof reason !== 'string' || !reason.trim() || reason.length > 1000) return null;
  return db.collection('email_jobs').findOneAndUpdate(
    { _id: new ObjectId(id), state: 'delivery_uncertain' },
    { $set: { state: outcome === 'sent' ? 'sent' : 'scheduled', updatedAt: now, lockedAt: null, lockedBy: null,
      ...(outcome === 'sent' ? { sentAt: now } : { scheduledFor: now, nextAttemptAt: now, attempts: 0 }),
      reconciliation: { outcome, reason: reason.trim(), actor, at: now } } },
    { returnDocument: 'after' },
  );
}

module.exports = { states, prepareEmailJobs, scheduleEmail, scheduleEmails, processDueEmailJobs, retryEmailJob, cancelEmailJob, reconcileEmailJob };
