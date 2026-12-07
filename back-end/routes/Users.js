const express = require('express')
const router = express.Router()
const { requireAuth, requireAdmin, requireOwner } = require('../middleware/auth');
const Users = require('../models/Users')

// Retire the password/JWT API explicitly so stale clients cannot use it.
const authMoved = (_req, res) => res.status(410).json({ message: "Authentication is now managed by Clerk. Please update your client." });
router.post('/signup', authMoved);
router.post('/login', authMoved);
router.put('/verifyEmail/:token', authMoved);
router.put('/updatePassword/:id', authMoved);

router.get('/me', requireAuth, (req, res) => res.json(req.user));

const resultsRetired = (_req, res) => res.status(410).json({ message: 'The old results flow is retired. Submit decisions through application review.' });
router.post('/sendEmail/status', requireAuth, requireAdmin, resultsRetired);
router.post('/sendEmail/:token', authMoved);
router.put('/updateStatus/:id', requireAuth, requireAdmin, resultsRetired);

router.put("/updateRSVP/:id", requireAuth, requireOwner, async (req, res) => {
    res.status(410).json({ message: 'Use the RSVP submission endpoint.' });
})

router.post("/findUser", requireAuth, requireAdmin, async (req, res) => {
    const email = req.body.email.toLowerCase();

    Users.findOne({ email: email.toLowerCase() })
    .then((response) => {
        // return success response
        res.status(200).send({
            message: "User found",
            email: response.email,
            id: response._id,
        });
    })
    .catch((e) => {
        res.status(404).send({
            message: "User not found",
        });

    })
})

router.get("/finduser/:id", requireAuth, requireOwner, async (req, res) => {
    var id = req.params.id;
    Users.findOne({ _id: id })
    .then((response) => {
        // return success response
        res.status(200).send({
            message: "User found",
            firstName: response.firstName,
            lastName: response.lastName,
            email: response.email,
            status: response.status,
            acceptedRSVP: response.acceptedRSVP,
        });
    })
    .catch((e) => {
        res.status(404).send({
            message: "User not found",
        });

    })
})

router.get("/users", requireAuth, requireAdmin, async (req, res) => {
	const posts = await Users.find().select('-password -emailToken')
	res.send(posts)
})

router.get("/trigger", async (req, res) => {
	res.send("Trigger to wake up API")
})


module.exports = router
