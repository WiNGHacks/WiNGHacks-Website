const { readFileSync } = require("node:fs");
const path = require("node:path");
const { configuredDate } = require("../utils/scheduleConfig");
const notificationBanner = readFileSync(
  path.join(__dirname, "assets/acceptance-banner.jpg"),
);

const kinds = new Set([
  "application_received",
  "decision_accepted",
  "decision_waitlisted",
  "decision_rejected",
  "rsvp_confirmed",
  "rsvp_declined",
  "rsvp_reminder",
]);

const escapeHtml = (value) =>
  String(value || "").replace(
    /[&<>"']/g,
    (character) =>
      ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;",
      })[character],
  );

const emailFont = '-apple-system,BlinkMacSystemFont,Segoe UI,Arial,sans-serif';
const questionFooter = 'Have questions? Reply to this email to reach uf.winghacks.webmaster@gmail.com, where our team will help with your request.';
const signOffText = 'With care,\nWiNGHacks Organizing Team';

function renderLayout({ subject, heading, body, portalUrl, buttonText }) {
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${escapeHtml(subject)}</title></head>
<body style="margin:0;padding:0;background:#f7f7e5;color:#203628;font-family:${emailFont};-webkit-text-size-adjust:100%">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f7f7e5"><tr><td align="center" style="padding:24px 12px">
<table role="presentation" width="600" cellpadding="0" cellspacing="0" style="width:100%;max-width:600px;background:#fffefb;border:1px solid #dce7c7;border-radius:16px">
<tr><td><img src="cid:winghacks-acceptance-banner" alt="WiNGHacks — a paper airplane flying over a flower meadow" width="600" style="display:block;width:100%;max-width:600px;height:auto;border:0;border-radius:16px 16px 0 0"></td></tr>
<tr><td style="padding:30px 24px 32px;font-family:${emailFont};font-size:16px;line-height:1.7;overflow-wrap:anywhere">
<h1 style="margin:0 0 20px;color:#294c39;font-family:${emailFont};font-size:30px;line-height:1.25;font-weight:700">${escapeHtml(heading)}</h1>
${body}
${portalUrl ? renderButton(portalUrl, buttonText) : ''}
<p style="margin:26px 0;font-size:14px;line-height:1.6;color:#52634a">Have questions? Reply to this email to reach <a href="mailto:uf.winghacks.webmaster@gmail.com" style="color:#294c39;text-decoration:underline;overflow-wrap:anywhere">uf.winghacks.webmaster@gmail.com</a>, where our team will help with your request.</p>
<p style="margin:0;font-size:16px;line-height:1.7">With care,<br>WiNGHacks Organizing Team</p>
</td></tr></table></td></tr></table></body></html>`;
}

function renderButton(url, label) {
  return `<table role="presentation" cellpadding="0" cellspacing="0"><tr><td bgcolor="#294c39" style="border-radius:24px;text-align:center"><a href="${escapeHtml(url)}" style="display:inline-block;padding:12px 30px;color:#ffffff;font-size:16px;font-weight:600;line-height:1.5;text-decoration:none;border-radius:24px">${escapeHtml(label)}</a></td></tr></table>`;
}

function renderEmail(
  kind,
  payload = {},
  { localTesting = false, env = process.env } = {},
) {
  if (!kinds.has(kind)) throw new Error("Unknown email kind.");
  const firstName = String(payload.firstName || "Hacker")
    .trim()
    .slice(0, 100);
  let portalUrl = String(payload.portalUrl || "https://winghacks.com/portal");
  try {
    const parsed = new URL(portalUrl);
    const production =
      parsed.protocol === "https:" &&
      ["winghacks.com", "www.winghacks.com"].includes(parsed.hostname);
    const development =
      localTesting &&
      parsed.protocol === "http:" &&
      ["localhost", "127.0.0.1"].includes(parsed.hostname);
    if ((!production && !development) || parsed.username || parsed.password)
      throw new Error();
    portalUrl = parsed.toString();
  } catch {
    portalUrl = "https://winghacks.com/portal";
  }
  if (kind === "decision_accepted") {
    const destination = new URL(portalUrl);
    destination.searchParams.set("tab", "application");
    return renderAcceptance(firstName, destination.toString(), {
      localTesting,
      env,
    });
  }
  if (kind === "decision_rejected") {
    return renderRejection(firstName, { localTesting, env });
  }
  const messages = {
    application_received: [
      "We received your WiNGHacks application",
      "Thanks for applying to WiNGHacks! Your application has been submitted successfully. We’ll email you when your decision is ready. You can view your submitted application in the hacker portal.",
    ],
    rsvp_reminder: [
      "Reminder: confirm your WiNGHacks attendance",
      "We haven’t received your RSVP yet. Please let us know whether you can attend WiNGHacks by submitting your RSVP in the hacker portal.",
    ],
    rsvp_confirmed: [
      "Your WiNGHacks attendance is confirmed",
      "You’re all set! We’ve received your RSVP confirming that you’ll attend WiNGHacks. We’re excited to see you there. Keep an eye on your inbox and the hacker portal for event updates.",
    ],
    rsvp_declined: [
      "Your WiNGHacks RSVP has been updated",
      "We’ve recorded that you won’t be attending WiNGHacks. Thank you for letting us know. We hope to see you at a future event!",
    ],
  };
  const content = [
    ...(messages[kind] || [
      "Your WiNGHacks application update",
      "There is an update to your WiNGHacks application. Sign in and select View my application to see the details and any next steps.",
    ]),
  ];
  if (localTesting) content[0] = `[Local test: ${kind}] ${content[0]}`;
  const destination = new URL(portalUrl);
  destination.searchParams.set("tab", "application");
  portalUrl = destination.toString();
  const deadlineInstruction = kind === 'rsvp_reminder' ? rsvpResponseInstruction(env) : '';
  const text = `Hi ${firstName},\n\n${content[1]}${deadlineInstruction ? `\n\n${deadlineInstruction}` : ''}\n\nHacker portal: ${portalUrl}\n\n${questionFooter}\n\n${signOffText}`;
  const html = renderLayout({
    subject: content[0], heading: content[0], portalUrl, buttonText: kind === 'rsvp_reminder' ? 'Submit your RSVP' : 'Open hacker portal',
    body: `<p style="margin:0 0 18px">Hi ${escapeHtml(firstName)},</p><p style="margin:0 0 26px">${escapeHtml(content[1])}</p>${deadlineInstruction ? renderRsvpDeadline(deadlineInstruction) : ''}`,
  });
  return { subject: content[0], text, html, attachments: bannerAttachments() };
}

function rsvpResponseInstruction(env) {
  const deadline = configuredDate("RSVP_DEADLINE", env, { required: false });
  const deadlineLabel = deadline
    ? new Intl.DateTimeFormat("en-US", {
        timeZone: "America/New_York",
        month: "long",
        day: "numeric",
        year: "numeric",
        hour: "numeric",
        minute: "2-digit",
        timeZoneName: "short",
      }).format(deadline)
    : null;
  return deadlineLabel
    ? `Please respond by ${deadlineLabel}.`
    : "Please check the hacker portal for your RSVP deadline.";
}

function renderRsvpDeadline(instruction) {
  return `<p style="margin:0 0 26px;font-weight:700;color:#a1302b">${escapeHtml(instruction)}</p>`;
}

function renderAcceptance(firstName, portalUrl, { localTesting, env }) {
  const season = String(env.APPLICATION_SEASON || "2027")
    .trim()
    .slice(0, 40);
  const rsvpInstruction = rsvpResponseInstruction(env);
  const subject = `${localTesting ? "[Local test: decision_accepted] " : ""}🎉 You’re accepted to WiNGHacks ${season}!`;
  const welcome = `Congratulations, you’ve been accepted to participate in WiNGHacks ${season}! We are happy to welcome you to our cohort of hackers.`;
  const instructions =
    "Use the link below to RSVP and submit final details about your participation.";
  const discordUrl = "https://discord.gg/EwYqTQx9M";
  const discord =
    "If you’re attending, make sure to join our Discord. It will be our primary communication channel.";
  const text = `You’re in, ${firstName}!\n\n${welcome}\n\n${instructions} ${rsvpInstruction}\n\nRSVP in the Hacker portal: ${portalUrl}\n\n${discord}\nJoin Discord: ${discordUrl}\n\n${questionFooter}\n\n${signOffText}`;
  const html = renderLayout({
    subject, heading: `You’re in, ${firstName}!`,
    body: `<p style="margin:0 0 18px">${escapeHtml(welcome)}</p>
<p style="margin:0 0 12px">${escapeHtml(instructions)}</p>
${renderRsvpDeadline(rsvpInstruction)}
${renderButton(portalUrl, 'RSVP in the hacker portal')}
<p style="margin:26px 0 8px">${escapeHtml(discord)}</p>
<p style="margin:0"><a href="${discordUrl}" style="color:#294c39;text-decoration:underline;text-underline-offset:3px;font-weight:600">Join our Discord</a></p>`,
  });
  return {
    subject,
    text,
    html,
    attachments: bannerAttachments(),
  };
}

function bannerAttachments() {
  return [{
    filename: 'winghacks-banner.jpg', content: notificationBanner,
    contentType: 'image/jpeg', contentDisposition: 'inline',
    cid: 'winghacks-acceptance-banner',
  }];
}

function renderRejection(firstName, { localTesting, env }) {
  const season = String(env.APPLICATION_SEASON || '2027').trim().slice(0, 40);
  const subject = `${localTesting ? '[Local test: decision_rejected] ' : ''}WiNGHacks ${season} Application Update`;
  const paragraphs = [
    `Thank you for your time in applying to participate in WiNGHacks ${season}! While we were impressed with your application, due to the large amount of applications we've received, we are unable to offer you a spot in this year's event.`,
    "We recommend checking out MLH's list of 2027 hackathons for your next adventure. WiNGHacks will also come back again next year!",
    'We greatly appreciate your interest in being a part of WiNGHacks and hope to see you in our next hacking season.',
  ];
  const mlhUrl = 'https://www.mlh.com/seasons/2027/events';
  const text = `Hi ${firstName},\n\n${paragraphs.join('\n\n')}\n\nMLH 2027 hackathons: ${mlhUrl}\n\n${questionFooter}\n\n${signOffText}`;
  const html = renderLayout({
    subject, heading: 'Application Update',
    body: `<p style="margin:0 0 18px">Hi ${escapeHtml(firstName)},</p>
<p style="margin:0 0 18px">${escapeHtml(paragraphs[0])}</p>
<p style="margin:0 0 18px">We recommend checking out <a href="${mlhUrl}" style="color:#294c39;text-decoration:underline;font-weight:600">MLH’s list of 2027 hackathons</a> for your next adventure. WiNGHacks will also come back again next year!</p>
<p style="margin:0">${escapeHtml(paragraphs[2])}</p>`,
  });
  return { subject, text, html, attachments: bannerAttachments() };
}

module.exports = { kinds, renderEmail };
