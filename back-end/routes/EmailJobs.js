const express = require('express');
const mongoose = require('mongoose');
const { requireAuth, requireAdmin } = require('../middleware/auth');
const { createGmailMailer } = require('../services/gmail');
const { states, processDueEmailJobs, retryEmailJob, cancelEmailJob, reconcileEmailJob } = require('../emails/jobs');

function createEmailJobsRouter({ db = () => mongoose.connection.db, mailer = createGmailMailer() } = {}) {
  const router = express.Router();
  router.use(requireAuth, requireAdmin, (_req, res, next) => { res.set('Cache-Control', 'no-store'); next(); });

  router.get('/', async (req, res) => {
    try {
      const page = Math.max(1, Math.floor(Number(req.query.page) || 1));
      const filter = states.includes(req.query.state) ? { state: req.query.state } : {};
      if (typeof req.query.to === 'string') filter.to = req.query.to.trim().toLowerCase();
      const [items, total] = await Promise.all([
        db().collection('email_jobs').find(filter).sort({ createdAt: -1 }).skip((page - 1) * 50).limit(50).toArray(),
        db().collection('email_jobs').countDocuments(filter),
      ]);
      res.json({ items, total, page, pageSize: 50 });
    } catch (_error) { res.status(503).json({ message: 'Unable to load email jobs.' }); }
  });

  router.post('/', (_req, res) => res.status(410).json({ message: 'Schedule emails through application submission and review.' }));

  router.post('/run-due', async (req, res) => {
    try { res.json(await processDueEmailJobs(db(), mailer, { limit: Number(req.body?.limit) || 25 })); }
    catch (_error) { res.status(503).json({ message: 'Unable to process email jobs.' }); }
  });

  router.post('/:id/retry', async (req, res) => {
    try { const job = await retryEmailJob(db(), req.params.id); return job ? res.json(job) : res.status(409).json({ message: 'Only failed email jobs can be retried.' }); }
    catch (_error) { return res.status(503).json({ message: 'Unable to retry this email job.' }); }
  });

  router.post('/:id/reconcile', async (req, res) => {
    try {
      const job = await reconcileEmailJob(db(), req.params.id, { ...req.body, actor: req.user.clerkUserId });
      return job ? res.json(job) : res.status(409).json({ message: 'Choose sent or retry and provide a reason after checking the sender Sent folder.' });
    } catch (_error) { return res.status(503).json({ message: 'Unable to reconcile this job.' }); }
  });

  router.post('/:id/cancel', async (req, res) => {
    try { const job = await cancelEmailJob(db(), req.params.id); return job ? res.json(job) : res.status(409).json({ message: 'Only waiting email jobs can be cancelled.' }); }
    catch (_error) { return res.status(503).json({ message: 'Unable to cancel this email job.' }); }
  });
  return router;
}

module.exports = createEmailJobsRouter();
module.exports.createEmailJobsRouter = createEmailJobsRouter;
