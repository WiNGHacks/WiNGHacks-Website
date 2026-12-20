const { configuredDate } = require('../utils/scheduleConfig');
const express = require('express');
const router = express.Router();
const RSVP = require('../models/RSVP');
const Users = require('../models/Users');
const mongoose = require('mongoose');
const { scheduleEmail } = require('../emails/jobs');
const { season } = require('../applications/definition');
const { requireAuth, requireAdmin, requirePortalAccess, requireOwner } = require('../middleware/auth');

const shirtSizes = new Set(['XS', 'S', 'M', 'L', 'XL', 'XXL']);
const mealOptions = new Set(['Friday Dinner', 'Saturday Breakfast', 'Saturday Lunch', 'Saturday Dinner', 'Sunday Breakfast/Brunch', "I don't plan to eat at the venue"]);
function validMeals(value) {
    if (typeof value !== 'string' || value.length > 500) return false;
    const selected = value.split(',').map(meal => meal.trim());
    return selected.length > 0 && selected.every(meal => mealOptions.has(meal)) && new Set(selected).size === selected.length && !(selected.length > 1 && selected.includes("I don't plan to eat at the venue"));
}
const decisions = new Set(['yes', 'no']);
const cleanText = (value, max) => typeof value === 'string' ? value.trim().slice(0, max) : '';

async function transaction(operation) {
    const session = await mongoose.connection.startSession();
    try { return await session.withTransaction(() => operation(session)); }
    finally { await session.endSession(); }
}

function createSubmitRsvp({ rsvps = RSVP, users = Users, transact = transaction,
    now = () => new Date(),
    enqueue = (input, options) => scheduleEmail(mongoose.connection.db, input, options) } = {}) {
    return async (req, res) => {
        try {
        const acceptedRSVP = req.body.acceptedRSVP;
        const deadline = configuredDate('RSVP_DEADLINE');
        if (!Number.isFinite(deadline.getTime()) || now() >= deadline) return res.status(403).json({ message: 'The RSVP deadline has passed.' });
        if (req.user.status !== 'Accepted') {
            return res.status(403).json({ message: 'Only accepted hackers can submit an RSVP.' });
        }
        if (!decisions.has(acceptedRSVP)) {
            return res.status(400).json({ message: 'RSVP decision must be yes or no.' });
        }

        // Validate before opening a transaction or writing any records.
        if (acceptedRSVP === 'yes') {
            if (!validMeals(req.body.mealPreference) || !shirtSizes.has(cleanText(req.body.shirtSize, 4)) ||
                req.body.mlhAccept !== true || req.body.mlhShareData !== true) {
                return res.status(400).json({ message: 'Required RSVP information is incomplete.' });
            }
        }
        let profile;
        await transact(async session => {
        if (acceptedRSVP === 'yes') {
            const mealPreference = cleanText(req.body.mealPreference, 500);
            const dietRestriction = cleanText(req.body.dietRestriction, 500);
            const shirtSize = cleanText(req.body.shirtSize, 4);
            if (!validMeals(mealPreference) || !shirtSizes.has(shirtSize) ||
                req.body.mlhAccept !== true || req.body.mlhShareData !== true) {
                return res.status(400).json({ message: 'Required RSVP information is incomplete.' });
            }

            // Upsert first so a retry after a partial failure updates the same record
            // instead of failing on the unique userId index.
            await rsvps.findOneAndUpdate(
                { userId: String(req.user._id) },
                { $set: {
                    firstName: req.user.firstName,
                    lastName: req.user.lastName,
                    email: req.user.email,
                    mealPreference,
                    dietRestriction,
                    mlhAccept: true,
                    mlhShareData: true,
                    mlhSendEmail: req.body.mlhSendEmail === true,
                    shirtSize,
                } },
                { upsert: true, returnDocument: 'after', runValidators: true, setDefaultsOnInsert: true, session },
            );
        }

        // Recheck status in the write filter in case an administrator changed it
        // while this request was running.
        profile = await users.findOneAndUpdate(
            { _id: req.user._id, status: 'Accepted' },
            { $set: { acceptedRSVP } },
            { returnDocument: 'after', session },
        );
        if (!profile) throw Object.assign(new Error('Application status changed.'), { status: 409 });
        if (acceptedRSVP === 'no') {
            // Remove details from a previous “yes” response so declined hackers
            // do not remain in organizer attendance lists.
            await rsvps.deleteOne({ userId: String(req.user._id) }, { session });
        }
        await enqueue({
            kind: acceptedRSVP === 'yes' ? 'rsvp_confirmed' : 'rsvp_declined',
            to: req.user.email,
            idempotencyKey: `rsvp:${season}:${req.user._id}:${acceptedRSVP}`,
            payload: { firstName: req.user.firstName, portalUrl: new URL('/portal', process.env.FRONT_END_URL || 'https://winghacks.com').toString() },
        }, { session });
        });
        return res.status(200).json({ message: 'RSVP saved.', acceptedRSVP });
        } catch (_error) {
            if (_error.code === 'SCHEDULE_CONFIG_INVALID') return res.status(503).json({ message: 'RSVP is temporarily unavailable because its deadline has not been configured.' });
            if (_error.status === 409) return res.status(409).json({ message: 'Your application status changed. Refresh and try again.' });
            return res.status(500).json({ message: 'Unable to save your RSVP. Please try again.' });
        }
    };
}

router.use(requireAuth, requirePortalAccess);
router.get('/config', (_req, res) => {
    try { res.json({ deadline: configuredDate('RSVP_DEADLINE').toISOString() }); }
    catch { res.status(503).json({ message: 'The RSVP deadline has not been configured.' }); }
});

router.post('/submit', createSubmitRsvp());

// Old split-write routes remain authenticated while clients transition, but can
// no longer mutate RSVP data independently.
router.post('/addRsvp', requireOwner, (_req, res) =>
    res.status(410).json({ message: 'Use the RSVP submission endpoint.' }));

router.get('/rsvp', requireAdmin, async (_req, res) => {
    res.send(await RSVP.find());
});

module.exports = router;
module.exports.createSubmitRsvp = createSubmitRsvp;
