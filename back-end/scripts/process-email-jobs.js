const path = require('node:path');
const dotenv = require('dotenv');
const overlay = process.env.DOTENV_CONFIG_PATH;
dotenv.config({ path: path.resolve(__dirname, '..', '.env') });
if (overlay) dotenv.config({ path: path.resolve(overlay), override: true });
const { MongoClient } = require('mongodb');
const { createMailer } = require('../services/mailer');
const { prepareEmailJobs, processDueEmailJobs } = require('../emails/jobs');
const { scheduleRsvpReminders } = require('../emails/reminders');

(async () => {
  const mailer = createMailer();
  const required = process.env.EMAIL_DELIVERY_MODE === 'sink' ? ['DB_URI'] : ['DB_URI', 'EMAIL', 'GMAIL_CLIENT_ID', 'GMAIL_CLIENT_SECRET', 'GMAIL_REFRESH_TOKEN'];
  for (const key of required) {
    if (!process.env[key]) throw new Error('Missing worker configuration.');
  }
  if (process.env.EMAIL_WORKER_EXPECTED_DB && new URL(process.env.DB_URI).pathname.slice(1) !== process.env.EMAIL_WORKER_EXPECTED_DB) {
    throw new Error('Unexpected email worker database.');
  }
  const client = new MongoClient(process.env.DB_URI, { serverSelectionTimeoutMS: 15000 });
  try {
    await client.connect();
    const db = client.db();
    await prepareEmailJobs(db);
    const reminders = await scheduleRsvpReminders(db);
    const summary = await processDueEmailJobs(db, mailer, { limit: Number(process.env.EMAIL_WORKER_BATCH_SIZE) || 50 });
    console.log(JSON.stringify({ database: db.databaseName, remindersCreated: reminders.created, ...summary }));
    if (summary.retried || summary.failed || summary.uncertain) process.exitCode = 1;
  } finally { await client.close(); }
})().catch(error => { console.error(error.code === 'SCHEDULE_CONFIG_INVALID' ? error.message : 'Email worker failed. Check database and Gmail configuration.'); process.exitCode = 1; });
