const kinds = new Set([
  'application_received',
  'decision_accepted',
  'decision_waitlisted',
  'decision_rejected',
  'rsvp_confirmed',
  'rsvp_declined',
  'rsvp_reminder',
]);

const escapeHtml = value => String(value || '').replace(/[&<>"']/g, character => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
}[character]));

function renderEmail(kind, payload = {}, { localTesting = false } = {}) {
  if (!kinds.has(kind)) throw new Error('Unknown email kind.');
  const firstName = String(payload.firstName || 'Hacker').trim().slice(0, 100);
  let portalUrl = String(payload.portalUrl || 'https://winghacks.com/portal');
  try {
    const parsed = new URL(portalUrl);
    const production = parsed.protocol === 'https:' && ['winghacks.com', 'www.winghacks.com'].includes(parsed.hostname);
    const development = localTesting && parsed.protocol === 'http:' && ['localhost', '127.0.0.1'].includes(parsed.hostname);
    if ((!production && !development) || parsed.username || parsed.password) throw new Error();
    portalUrl = parsed.toString();
  } catch { portalUrl = 'https://winghacks.com/portal'; }
  const messages = {
    application_received: [
      'We received your WiNGHacks application',
      'Thanks for applying to WiNGHacks! Your application has been submitted successfully. We’ll email you when your decision is ready. You can view your submitted application in the hacker portal.',
    ],
    rsvp_reminder: [
      'Reminder: confirm your WiNGHacks attendance',
      'We haven’t received your RSVP yet. Please open your application in the hacker portal to check the RSVP deadline and let us know whether you can attend WiNGHacks.',
    ],
    rsvp_confirmed: [
      'Your WiNGHacks attendance is confirmed',
      'You’re all set! We’ve received your RSVP confirming that you’ll attend WiNGHacks. We’re excited to see you there. Keep an eye on your inbox and the hacker portal for event updates.',
    ],
    rsvp_declined: [
      'Your WiNGHacks RSVP has been updated',
      'We’ve recorded that you won’t be attending WiNGHacks. Thank you for letting us know. We hope to see you at a future event!',
    ],
  };
  const content = [...(messages[kind] || [
    'Your WiNGHacks application update',
    'There is an update to your WiNGHacks application. Sign in and select View my application to see the details and any next steps.',
  ])];
  if (localTesting) content[0] = `[Local test: ${kind}] ${content[0]}`;
  const destination = new URL(portalUrl);
  destination.searchParams.set('tab', 'application');
  portalUrl = destination.toString();
  const text = `Hi ${firstName},\n\n${content[1]}\n\nHacker portal: ${portalUrl}\n\nHave questions? Reply to this email to reach uf.winghacks.webmaster@gmail.com, where our team will help with your request.\n\nThe WiNGHacks Team`;
  const html = `<!doctype html><html><body style="margin:0;background:#f7f7e5;color:#203628;font-family:Arial,sans-serif"><div style="max-width:600px;margin:auto;padding:32px 20px"><div style="background:#fffefb;border:1px solid #dce7c7;border-radius:20px;padding:32px"><h1 style="font-size:26px;margin:0 0 20px">${escapeHtml(content[0])}</h1><p>Hi ${escapeHtml(firstName)},</p><p style="line-height:1.6">${escapeHtml(content[1])}</p><p style="margin:28px 0"><a href="${escapeHtml(portalUrl)}" style="background:#294c39;color:white;text-decoration:none;padding:12px 18px;border-radius:999px;font-weight:bold">Open hacker portal</a></p><p style="line-height:1.6">Have questions? Reply to this email to reach <a href="mailto:uf.winghacks.webmaster@gmail.com">uf.winghacks.webmaster@gmail.com</a>, where our team will help with your request.</p><p>With care,<br>The WiNGHacks Team</p></div></div></body></html>`;
  return { subject: content[0], text, html };
}

module.exports = { kinds, renderEmail };
