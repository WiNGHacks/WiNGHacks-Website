const { randomUUID } = require('node:crypto');
const { createGmailMailer } = require('./gmail');

function createMailer({ env = process.env, fetchImpl = fetch } = {}) {
    if (!env.EMAIL_DELIVERY_MODE || env.EMAIL_DELIVERY_MODE === 'gmail') return createGmailMailer({ env, fetchImpl });
    if (env.EMAIL_DELIVERY_MODE !== 'sink') throw new Error('Unknown email delivery mode.');
    const database = new URL(env.DB_URI).pathname.slice(1);
    if (database !== 'hackathon_staging' || env.EXPECTED_DB_NAME !== 'hackathon_staging' ||
        !env.CLERK_SECRET_KEY?.startsWith('sk_test_') || !env.CLERK_PUBLISHABLE_KEY?.startsWith('pk_test_')) {
        throw new Error('Email sink requires the staging database and Clerk development keys.');
    }
    return {
        sendMail(_options, callback) {
            // Worker persists this recognizable ID. No recipient/content is logged or transmitted.
            const result = { messageId: `sink-${randomUUID()}` };
            if (callback) { queueMicrotask(() => callback(null, result)); return; }
            return Promise.resolve(result);
        },
    };
}
module.exports = { createMailer };
