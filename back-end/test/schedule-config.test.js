const { test } = require('node:test');
const assert = require('node:assert/strict');
const { configuredDate } = require('../utils/scheduleConfig');
const { reminderSettings } = require('../emails/reminders');

test('deadlines require explicit valid timezone-aware configuration', () => {
  for (const value of [undefined, '', 'not-a-date', '2027-02-10T13:00:00']) {
    assert.throws(() => configuredDate('RSVP_DEADLINE', { RSVP_DEADLINE: value }), /RSVP_DEADLINE/);
  }
  assert.equal(configuredDate('RSVP_DEADLINE', { RSVP_DEADLINE: '2027-02-10T13:00:00-05:00' }).toISOString(), '2027-02-10T18:00:00.000Z');
  assert.equal(configuredDate('AGE_ELIGIBILITY_AT', {}, { required: false }), null);
});
test('no reminder dates creates no implicit schedule; explicit dates must precede the deadline', () => {
  const env = { RSVP_DEADLINE: '2028-03-10T18:00:00Z' };
  assert.deepEqual(reminderSettings(env).dates, []);
  assert.deepEqual(reminderSettings({ ...env, RSVP_REMINDER_DATES: '' }).dates, []);
  assert.equal(reminderSettings({ ...env, RSVP_REMINDER_DATES: '2028-03-08T18:00:00Z,2028-03-09T18:00:00Z' }).dates.length, 2);
  assert.throws(() => reminderSettings({ ...env, RSVP_REMINDER_DATES: '2028-03-10T18:00:00Z' }));
  assert.throws(() => reminderSettings({ ...env, RSVP_REMINDER_DATES: '2028-03-09T18:00:00' }));
  assert.throws(() => reminderSettings({}));
});

test('impossible calendar dates and malformed timestamps are rejected without rollover', () => {
  for (const value of ['2027-02-30T13:00:00-05:00', '2027-02-29T13:00:00Z', '2100-02-29T00:00:00Z', '2027-04-31T12:00:00Z', '2027-00-10T12:00:00Z', '2027-12-00T12:00:00Z', '2027-02-10Z', '2027-02-10T24:00:00Z', '2027-02-10T13:60:00Z', '2027-02-10T13:00:00+24:00', '2027-02-10T13:00:00+01:60']) {
    assert.throws(() => configuredDate('RSVP_DEADLINE', { RSVP_DEADLINE: value }), { code: 'SCHEDULE_CONFIG_INVALID' }, value);
  }
  for (const value of ['2028-02-29T13:00:00-05:00', '2000-02-29T00:00:00Z', '2027-12-31T23:59:59.999Z', '2027-02-10T13:00-05:00']) {
    assert.equal(configuredDate('RSVP_DEADLINE', { RSVP_DEADLINE: value }).getTime(), Date.parse(value));
  }
});
