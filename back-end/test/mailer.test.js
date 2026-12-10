const { test } = require('node:test');
const assert = require('node:assert/strict');
const { createMailer } = require('../services/mailer');
const env = { EMAIL_DELIVERY_MODE: 'sink', DB_URI: 'mongodb://localhost/hackathon_staging',
    EXPECTED_DB_NAME: 'hackathon_staging', CLERK_SECRET_KEY: 'sk_test_example', CLERK_PUBLISHABLE_KEY: 'pk_test_example' };
test('staging sink never calls an external service and supports promises and callbacks', async () => {
    const mailer = createMailer({ env, fetchImpl: () => assert.fail('Network forbidden') });
    assert.match((await mailer.sendMail({ to: 'test@example.invalid' })).messageId, /^sink-/);
    await new Promise((resolve, reject) => mailer.sendMail({}, (error, result) => {
        try { assert.equal(error, null); assert.match(result.messageId, /^sink-/); resolve(); } catch (err) { reject(err); }
    }));
});
test('sink rejects production databases, live keys, and incorrect configuration', () => {
    for (const overrides of [{ DB_URI: 'mongodb://localhost/hackathon_db' }, { EXPECTED_DB_NAME: 'hackathon_db' },
        { CLERK_SECRET_KEY: 'sk_live_example' }, { CLERK_PUBLISHABLE_KEY: 'pk_live_example' }, { EMAIL_DELIVERY_MODE: 'unknown' }]) {
        assert.throws(() => createMailer({ env: { ...env, ...overrides } }));
    }
});
test('default delivery still uses Gmail and requires its credentials', async () => {
    await assert.rejects(createMailer({ env: {}, fetchImpl: () => assert.fail() }).sendMail({}), /Missing EMAIL/);
});
