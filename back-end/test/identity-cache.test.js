const { test } = require('node:test');
const assert = require('node:assert/strict');
const { createIdentityCache } = require('../middleware/identity-cache');
const { resolveProfile } = require('../middleware/auth');
const identity = { id: 'user_cache', primaryEmailAddressId: 'primary', emailAddresses: [
    { id: 'primary', emailAddress: 'test@ufl.edu', verification: { status: 'verified' } },
] };

test('100 simultaneous requests share one identity lookup; permissions remain fresh', async () => {
    let calls = 0, reads = 0;
    const getClerkUser = createIdentityCache({ load: async () => {
        calls++; await new Promise(resolve => setTimeout(resolve, 10)); return identity;
    } });
    let admin = false;
    const users = { findOne: async () => { reads++; return { admin }; } };
    await Promise.all(Array.from({ length: 100 }, () => resolveProfile(identity.id, { users, getClerkUser })));
    assert.equal(calls, 1); assert.equal(reads, 100);
    admin = true;
    assert.equal((await resolveProfile(identity.id, { users, getClerkUser })).admin, true);
    assert.equal(calls, 1);
});

test('expiry rechecks changed emails and does not reuse stale identities on failure', async () => {
    let clock = 0, calls = 0, fail = false, current = identity;
    const getClerkUser = createIdentityCache({ now: () => clock, load: async () => {
        calls++; if (fail) throw new Error('unavailable'); return current;
    } });
    const users = { findOne: async () => ({ admin: false }) };
    const resolve = () => resolveProfile(identity.id, { users, getClerkUser });
    await resolve(); clock = 30000; fail = true;
    await assert.rejects(resolve(), /unavailable/);
    fail = false;
    current = { ...identity, emailAddresses: [{ ...identity.emailAddresses[0], emailAddress: 'test@gmail.com' }] };
    await assert.rejects(resolve(), error => error.code === 'EDU_EMAIL_REQUIRED');
    clock += 30000;
    current = { ...identity, emailAddresses: [{ ...identity.emailAddresses[0], verification: { status: 'unverified' } }] };
    await assert.rejects(resolve(), error => error.code === 'EMAIL_VERIFICATION_REQUIRED');
    assert.equal(calls, 4);
});

test('cache has bounded entries and isolates identities', async () => {
    let calls = 0;
    const get = createIdentityCache({ maxEntries: 2, load: async id => { calls++; return { id }; } });
    await get('a'); await get('b'); await get('c');
    assert.equal((await get('a')).id, 'a');
    assert.equal(calls, 4);
});
