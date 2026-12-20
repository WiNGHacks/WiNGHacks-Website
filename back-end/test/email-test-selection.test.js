const { test } = require('node:test');
const assert = require('node:assert/strict');
const { selectTemplates, testKinds } = require('../scripts/test-email-jobs');
const { kinds } = require('../emails/templates');

test('numbered selections choose only the requested template in a stable order', () => {
  const expected = ['application_received', 'decision_accepted', 'decision_waitlisted', 'decision_rejected', 'rsvp_confirmed', 'rsvp_reminder', 'rsvp_declined'];
  expected.forEach((kind, index) => assert.deepEqual(selectTemplates([`--template=${index + 1}`]), [kind]));
  assert.deepEqual(testKinds, expected);
});
test('all selects every supported template exactly once', () => {
  const selected = selectTemplates(['--template=all']);
  assert.equal(selected.length, 7);
  assert.deepEqual(new Set(selected), kinds);
});
test('invalid selections and legacy count flags fail instead of sending unexpected emails', () => {
  for (const value of ['0', '8', '1.5', '', '2,4', 'anything']) {
    assert.throws(() => selectTemplates([`--template=${value}`]), /Choose/);
  }
  assert.throws(() => selectTemplates(['--count=7']), /instead of --count/);
});
