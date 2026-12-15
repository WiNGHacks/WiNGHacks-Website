require('dotenv/config');
const { MongoClient } = require('mongodb');
const { prepareApplications } = require('../applications/storage');
const { indexes, validator } = require('../applications/definition');
let stage = 'configuration';
(async () => {
  if (!process.argv.includes('--execute')) { console.log(JSON.stringify({ collection: 'applications', indexes, validator }, null, 2)); return; }
  if (!/^mongodb(?:\+srv)?:\/\//.test(process.env.DB_URI || '')) throw Object.assign(new Error(), { setupCode: 'INVALID_URI' });
  const client = new MongoClient(process.env.DB_URI, { serverSelectionTimeoutMS: 15000 });
  try {
    stage = 'connection';
    await client.connect();
    const db = client.db();
    const expectedDatabase = process.env.EXPECTED_DB_NAME || 'hackathon_db';
    if (db.databaseName !== expectedDatabase) {
      throw Object.assign(new Error(), { setupCode: 'DATABASE_MISMATCH' });
    }
    stage = 'collection-validator-and-indexes';
    await prepareApplications(db);
    stage = 'verification';
    console.log(JSON.stringify({ database: db.databaseName, collection: 'applications', indexes: await db.collection('applications').indexes(), documents: await db.collection('applications').countDocuments() }));
  } finally { await client.close(); }
})().catch(error => {
  let reason = 'Database setup failed. Check database permissions and the existing collection configuration.';
  if (error.setupCode === 'INVALID_URI' || error.name === 'MongoParseError' || error.name === 'MongoInvalidArgumentError') reason = 'DB_URI is missing or invalid. Paste the complete mongodb+srv:// connection string when prompted.';
  else if (error.setupCode === 'DATABASE_MISMATCH') reason = 'The connected database does not match EXPECTED_DB_NAME. For production, the URI must select hackathon_db. No changes made.';
  else if (error.code === 18 || (error.code === 8000 && /auth|credential/i.test(error.message || '')) || error.codeName === 'AuthenticationFailed' || error.cause?.code === 18) reason = 'MongoDB authentication failed. Check the current database username and password in your production URI.';
  else if (error.code === 13 || error.codeName === 'Unauthorized') reason = 'The database user is not authorized to update the collection validator or indexes.';
  else if (error.name === 'MongoServerSelectionError' || ['ENOTFOUND', 'ECONNREFUSED', 'ETIMEOUT', 'ETIMEDOUT', 'ESERVFAIL'].includes(error.code)) reason = 'MongoDB could not be reached. Check Atlas IP Access List, your network connection, and the cluster hostname.';
  if (error.code === 8000 && /not authorized|unauthorized|not allowed to do action/i.test(error.message || '')) reason = 'The connected database user lacks permission to change collection validation. Use a setup user with dbAdmin on hackathon_db, along with readWrite for creating indexes.';
  if ([85, 86].includes(error.code)) reason = 'An existing application index conflicts with the expected index definition. Do not delete indexes; share the diagnostic code for review.';
  const diagnostic = { stage, error: /^Mongo[A-Za-z]+Error$/.test(error.name || '') ? error.name : 'Error', ...(Number.isInteger(error.code) ? { code: error.code } : {}) };
  console.error(`Application setup failed: ${reason}`);
  console.error(JSON.stringify(diagnostic));
  process.exitCode = 1;
});
