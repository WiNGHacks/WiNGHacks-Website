const path = require('node:path');
const dotenv = require('dotenv');
const overlay = process.env.DOTENV_CONFIG_PATH;
dotenv.config({ path: path.resolve(__dirname, '..', '.env') });
if (overlay) dotenv.config({ path: path.resolve(overlay), override: true });
const { MongoClient } = require('mongodb');
const { createGmailMailer } = require('../services/gmail');
const { prepareEmailJobs, processDueEmailJobs } = require('../emails/jobs');

(async () => {
  const client = new MongoClient(process.env.DB_URI);
  try {
    await client.connect();
    const db = client.db();
    await prepareEmailJobs(db);
    const summary = await processDueEmailJobs(db, createGmailMailer(), { limit: Number(process.env.EMAIL_WORKER_BATCH_SIZE) || 50 });
    console.log(JSON.stringify({ database: db.databaseName, ...summary }));
  } finally { await client.close(); }
})().catch(() => { console.error('Email worker failed. Check database and Gmail configuration.'); process.exitCode = 1; });
