const { configuredDate } = require('../utils/scheduleConfig');
const { scheduleEmail } = require('./jobs');

function reminderSettings(env = process.env) {
  const deadline = configuredDate('RSVP_DEADLINE', env);
  const dates = (env.RSVP_REMINDER_DATES || '').split(',').map(value => value.trim()).filter(Boolean).map(value => configuredDate('RSVP_REMINDER_DATES', { RSVP_REMINDER_DATES: value }));
  if (!Number.isFinite(deadline.getTime()) || dates.some(date => !Number.isFinite(date.getTime()) || date >= deadline)) throw new Error('Invalid RSVP reminder dates.');
  return { deadline, dates, season: env.APPLICATION_SEASON || '2027' };
}

async function scheduleRsvpReminders(db, { now = new Date(), env = process.env } = {}) {
  const { deadline, dates, season } = reminderSettings(env);
  if (now >= deadline) return { created: 0 };
  let created = 0;
  // Queue only due reminders, within a 24-hour catch-up window. This avoids
  // sending old batches together after a prolonged scheduler outage.
  const dueDates = dates.filter(date => date <= now && now - date < 86400000);
  if (!dueDates.length) return { created };
  for await (const application of db.collection('applications').find({ season, state: 'submitted', reviewStatus: 'accepted', deletedAt: null }, { projection: { profileId: 1 } })) {
    const profile = await db.collection('users').findOne({ _id: application.profileId, status: 'Accepted', acceptedRSVP: { $nin: ['yes', 'no'] } });
    if (!profile) continue;
    for (const date of dueDates) {
      const result = await scheduleEmail(db, {
        kind: 'rsvp_reminder', to: profile.email,
        idempotencyKey: `rsvp-reminder:${season}:${profile._id}:${date.getTime()}`,
        scheduledFor: date,
        payload: { firstName: profile.firstName, profileId: String(profile._id), season, portalUrl: new URL('/portal', env.FRONT_END_URL || 'https://winghacks.com').toString() },
      });
      if (result.created) created++;
    }
  }
  return { created };
}

module.exports = { scheduleRsvpReminders, reminderSettings };
