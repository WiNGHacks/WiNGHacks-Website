const path = require('node:path');
const dotenv = require('dotenv');
const { MongoClient } = require('mongodb');
const { prepareEmailJobs, scheduleEmails, processDueEmailJobs } = require('../emails/jobs');
const { createGmailMailer } = require('../services/gmail');

dotenv.config({ path: path.resolve(__dirname, '..', '.env') });
dotenv.config({ path: path.resolve(__dirname, '..', '.env.development.local'), override: true });

function argument(name, fallback) {
  const item = process.argv.find(value => value.startsWith(`--${name}=`));
  return item ? item.slice(name.length + 3) : fallback;
}

(async () => {
  const databaseUrl = new URL(process.env.DB_URI);
  if (databaseUrl.pathname.replace(/^\//, '') !== 'hackathon_dev' || process.env.EXPECTED_DB_NAME !== 'hackathon_dev' || databaseUrl.hostname !== process.env.EXPECTED_DB_HOST) {
    throw new Error('Manual email test refused: use the verified hackathon_dev database.');
  }
  const send = process.argv.includes('--send');
  const count = Math.max(1, Math.min(send ? 5 : 20, Number(argument('count', '1')) || 1));
  const to = String(argument('to', 'email-test@winghacks.test.edu')).toLowerCase();
  if (send && (to === 'email-test@winghacks.test.edu' || !to.includes('@'))) throw new Error('Real delivery requires --to=an-inbox-you-control.');
  const runId = argument('run', new Date().toISOString().replace(/\D/g, '').slice(0, 14));
  const client = new MongoClient(process.env.DB_URI);
  try {
    await client.connect();
    const db = client.db();
    await prepareEmailJobs(db);
    const inputs = Array.from({ length: count }, (_, index) => ({
      kind: ['application_received', 'decision_accepted', 'decision_waitlisted', 'rsvp_reminder'][index % 4],
      to,
      idempotencyKey: `manual-test:${runId}:${index + 1}`,
      payload: { firstName: `Test ${index + 1}`, portalUrl: 'http://localhost:3000/portal', deadline: 'the configured RSVP deadline' },
    }));
    const scheduled = await scheduleEmails(db, inputs);
    const delivered = [];
    const realMailer = send ? createGmailMailer() : null;
    const mailer = { sendMail: async message => {
      const info = send ? await realMailer.sendMail(message) : { messageId: `dry-run-${delivered.length + 1}` };
      delivered.push({ to: message.to, subject: message.subject, messageId: info.messageId });
      return info;
    } };
    const summary = await processDueEmailJobs(db, mailer, { limit: count, jobIds: scheduled.map(result => result.job._id) });
    console.log(JSON.stringify({ database: db.databaseName, dryRun: !send, scheduled: scheduled.map(result => ({ id: result.job._id, created: result.created, key: result.job.idempotencyKey })), delivered, summary }, null, 2));
    if (send && summary.sent !== count) throw new Error('Not every test email was delivered. Check the queued job status and Gmail configuration.');
  } finally { await client.close(); }
})().catch(error => { console.error(error.message); process.exitCode = 1; });
