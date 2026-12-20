const path = require('node:path');
const dotenv = require('dotenv');
const { MongoClient } = require('mongodb');
const { prepareEmailJobs, scheduleEmails, processDueEmailJobs } = require('../emails/jobs');
const { createGmailMailer } = require('../services/gmail');
const { kinds } = require('../emails/templates');
const testKinds = [
  'application_received', 'decision_accepted', 'decision_waitlisted',
  'decision_rejected', 'rsvp_confirmed', 'rsvp_reminder', 'rsvp_declined',
];
const { randomUUID } = require('node:crypto');

function selectTemplates(args) {
  if (args.some(value => value === '--count' || value.startsWith('--count='))) {
    throw new Error('Use --template=1 through --template=7, or --template=all instead of --count.');
  }
  if (testKinds.some(kind => !kinds.has(kind))) throw new Error('Test template menu is out of date.');
  const selected = argument('template', '1', args);
  if (selected === 'all') return [...testKinds];
  if (!/^[1-7]$/.test(selected)) throw new Error('Choose --template=1 through --template=7, or --template=all.');
  return [testKinds[Number(selected) - 1]];
}


function argument(name, fallback, args = process.argv.slice(2)) {
  const item = args.find(value => value.startsWith(`--${name}=`));
  return item ? item.slice(name.length + 3) : fallback;
}

async function main() {
  if (process.argv.includes('--help')) {
    console.log('Usage: npm run email:test -- --template=1|2|3|4|5|6|7|all [--send --to=YOUR_EMAIL]');
    testKinds.forEach((kind, index) => console.log(`${index + 1}: ${kind}`));
    return;
  }
  const selectedKinds = selectTemplates(process.argv.slice(2));
  dotenv.config({ path: path.resolve(__dirname, '..', '.env') });
  dotenv.config({ path: path.resolve(__dirname, '..', '.env.development.local'), override: true });
  const databaseUrl = new URL(process.env.DB_URI);
  if (databaseUrl.pathname.replace(/^\//, '') !== 'hackathon_dev' || process.env.EXPECTED_DB_NAME !== 'hackathon_dev' || databaseUrl.hostname !== process.env.EXPECTED_DB_HOST) {
    throw new Error('Manual email test refused: use the verified hackathon_dev database.');
  }
  const send = process.argv.includes('--send');
  const count = selectedKinds.length;
  const to = String(argument('to', 'email-test@winghacks.test.edu')).toLowerCase();
  if (send && (to === 'email-test@winghacks.test.edu' || !to.includes('@'))) throw new Error('Real delivery requires --to=an-inbox-you-control.');
  const runId = argument('run', randomUUID());
  const client = new MongoClient(process.env.DB_URI);
  try {
    await client.connect();
    const db = client.db();
    await prepareEmailJobs(db);
    const inputs = selectedKinds.map((kind, index) => ({
      kind,
      to,
      idempotencyKey: `manual-test:${send ? 'send' : 'dry'}:${runId}:${kind}`,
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
    console.log(JSON.stringify({ database: db.databaseName, dryRun: !send, scheduled: scheduled.map(result => ({ id: result.job._id, created: result.created, key: result.job.idempotencyKey, kind: result.job.kind })), delivered, summary }, null, 2));
    if (send && summary.sent !== count) throw new Error('Not every test email was delivered. Check the queued job status and Gmail configuration.');
  } finally { await client.close(); }
}

if (require.main === module) main().catch(error => { console.error(error.message); process.exitCode = 1; });
module.exports = { selectTemplates, testKinds };
