const { test } = require('node:test');
const assert = require('node:assert/strict');
const MailComposer = require('nodemailer/lib/mail-composer');
const { renderEmail } = require('../emails/templates');
const env = { APPLICATION_SEASON: '2027', RSVP_DEADLINE: '2027-02-10T18:00:00.000Z' };

test('acceptance announces the decision with the configured season and Eastern RSVP deadline', () => {
  const email = renderEmail('decision_accepted', { firstName: 'Alex' }, { env });
  assert.equal(email.subject, '🎉 You’re accepted to WiNGHacks 2027!');
  assert.match(email.text, /You’re in, Alex!/);
  assert.match(email.text, /accepted to participate in WiNGHacks 2027/);
  assert.match(email.text, /February 10, 2027 at 1:00 PM EST/);
  assert.match(email.text, /discord\.gg\/EwYqTQx9M/);
  assert.match(email.text, /tab=application/);
  assert.doesNotMatch(email.text, /48 hours|QR code|2026|Hacker Guide|check.in starts/i);
});

test('acceptance follows configuration changes and omits an unset deadline', () => {
  const changed = renderEmail('decision_accepted', {}, { env: { APPLICATION_SEASON: '2028', RSVP_DEADLINE: '2028-03-15T17:00:00Z' } });
  assert.match(changed.subject, /2028/);
  assert.match(changed.text, /March 15, 2028 at 1:00 PM EDT/);
  assert.match(renderEmail('decision_accepted', {}, { env: {} }).text, /check the hacker portal for your RSVP deadline/);
  assert.throws(() => renderEmail('decision_accepted', {}, { env: { RSVP_DEADLINE: '2027-02-30T18:00:00Z' } }), /RSVP_DEADLINE/);
});

test('acceptance escapes personalization and restricts portal links', () => {
  const email = renderEmail('decision_accepted', { firstName: '<script>alert(1)</script>', portalUrl: 'https://evil.example/' }, { env });
  assert.match(email.html, /&lt;script&gt;/);
  assert.doesNotMatch(email.html, /<script>|evil\.example/);
  assert.match(email.html, /https:\/\/winghacks.com\/portal\?tab=application/);
  assert.match(renderEmail('decision_accepted', {}, { env, localTesting: true }).subject, /Local test: decision_accepted/);
});

test('approved banner is embedded in the MIME email without a remote image request', async () => {
  const email = renderEmail('decision_accepted', {}, { env });
  assert.match(email.html, /src="cid:winghacks-acceptance-banner"/);
  assert.ok(Buffer.isBuffer(email.attachments[0].content));
  assert.ok(email.attachments[0].content.length < 350000);
  const mime = (await new MailComposer({ ...email, from: 'sender@example.com', to: 'test@example.com', disableFileAccess: true, disableUrlAccess: true }).compile().build()).toString();
  assert.match(mime, /Content-ID: <winghacks-acceptance-banner>/);
  assert.match(mime, /Content-Type: image\/jpeg/);
});

test('waitlist notifications stay generic', () => {
  for (const kind of ['decision_waitlisted']) {
    const email = renderEmail(kind, {}, { env });
    assert.equal(email.subject, 'Your WiNGHacks application update');
    assert.doesNotMatch(email.text, /accepted|waitlisted|rejected/i);
    assert.equal(email.attachments.length, 1);
  }
});


test('all notification templates share readable typography, question footer and sign-off', () => {
  const { kinds } = require('../emails/templates');
  for (const kind of kinds) {
    const email = renderEmail(kind, {}, { env });
    assert.match(email.text, /With care,\nWiNGHacks Organizing Team$/);
    assert.match(email.html, /With care,<br>WiNGHacks Organizing Team/);
    assert.match(email.html, /font-family:-apple-system,BlinkMacSystemFont,Segoe UI,Arial,sans-serif;font-size:16px;line-height:1.7/);
    assert.match(email.html, /font-size:14px;line-height:1.6;color:#52634a">Have questions\?/);
    assert.doesNotMatch(email.html, /With love|The WiNGHacks Team/);
  }
});


test('RSVP reminders show the current configured deadline with emphasized response instructions', () => {
  const email = renderEmail('rsvp_reminder', {}, { env });
  assert.match(email.text, /Please respond by February 10, 2027 at 1:00 PM EST/);
  assert.match(email.html, /font-weight:700;color:#a1302b">Please respond by February 10, 2027 at 1:00 PM EST/);
  assert.match(email.html, /Submit your RSVP/);
  const changed = renderEmail('rsvp_reminder', {}, { env: { RSVP_DEADLINE: '2028-03-15T17:00:00Z' } });
  assert.match(changed.text, /March 15, 2028 at 1:00 PM EDT/);
  assert.match(renderEmail('rsvp_reminder', {}, { env: {} }).text, /check the hacker portal for your RSVP deadline/);
  assert.doesNotMatch(renderEmail('rsvp_confirmed', {}, { env }).text, /Please respond by/);
});


test('rejection uses the supplied message, MLH 2027 link, and shared sign-off', () => {
  const email = renderEmail('decision_rejected', {}, { env });
  assert.equal(email.subject, 'WiNGHacks 2027 Application Update');
  assert.match(email.text, /unable to offer you a spot in this year's event/);
  assert.match(email.text, /hope to see you in our next hacking season/);
  assert.match(email.html, /href="https:\/\/www.mlh.com\/seasons\/2027\/events"/);
  assert.match(email.text, /https:\/\/www.mlh.com\/seasons\/2027\/events/);
  assert.doesNotMatch(email.text, /2026|♥/);
  assert.match(renderEmail('decision_rejected', {}, { env, localTesting: true }).subject, /Local test: decision_rejected/);
});

test('every notification embeds the approved banner with a matching inline attachment', () => {
  const { kinds } = require('../emails/templates');
  for (const kind of kinds) {
    const email = renderEmail(kind, {}, { env });
    assert.match(email.html, /src="cid:winghacks-acceptance-banner"/);
    assert.equal(email.attachments.length, 1);
    assert.equal(email.attachments[0].cid, 'winghacks-acceptance-banner');
    assert.ok(Buffer.isBuffer(email.attachments[0].content));
  }
});


test('rejection greets the applicant by name and escapes HTML', () => {
  const email = renderEmail('decision_rejected', { firstName: 'Stanley' }, { env });
  assert.match(email.text, /^Hi Stanley,/);
  assert.match(email.html, />Hi Stanley,<\/p>/);
  const escaped = renderEmail('decision_rejected', { firstName: '<b>Alex</b>' }, { env });
  assert.match(escaped.html, /Hi &lt;b&gt;Alex&lt;\/b&gt;,/);
  assert.match(renderEmail('decision_rejected', {}, { env }).text, /^Hi Hacker,/);
});
