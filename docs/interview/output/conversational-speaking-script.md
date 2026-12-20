# WiNGHacks — Conversational presentation script

Post-launch rehearsal version. Replace every bracketed metric with actual measurements before presenting. Each paragraph is a natural place to pause.

## Slide 1 — Project overview

So, to give a little background, WiNGHacks is a hackathon at my college, the University of Florida. It supports women, nonbinary, and gender-nonconforming students in technology.

I was tasked with building the application portal.

The idea was to give students one place to apply, then give our organizing team a way to manage those applications through to the event.

What made this interesting was the reliability side. Someone might spend half an hour writing their answers. They need to know that work is safe. And when an organizer sends out a decision, we need a way to handle it if the email fails.

I’ll walk through the overall design, then spend a bit more time on those two problems.

First, let’s look at who we built this for.

## Slide 2 — Users and requirements

On the applicant side, the main goal was to make the process easy to pick up again.

Someone might start an application between classes, then finish it later that evening. They shouldn’t have to think about saving each answer. They should come back and find their work where they left it.

For organizers, the main goal was visibility.

They need to open an application, review it, and make a decision. From there, they need to know who’s actually coming to the event.

The third box covers the non-functional requirements.

Security mattered because these applications contain personal information. So access checks happen on the backend, even if the frontend already hides an organizer-only page.

Reliability mattered because losing an application would directly affect someone’s chance to attend.

And performance mattered throughout the experience. Saving an answer shouldn’t interrupt someone’s typing.

Those requirements shaped the architecture.

## Slide 3 — System architecture

Let me walk through this with a normal request.

The applicant is using the React frontend here on the left. When they save an answer, the browser sends a request to our Express API, which runs on Render.

Before the API handles that request, it checks who’s making it.

That’s where Clerk comes in. Clerk handles sign-in and gives the browser a session token. The browser sends that token with its API requests.

Our backend verifies it, then checks the user’s permissions in MongoDB.

So Clerk establishes their identity. Our application decides what they can access.

Once those checks pass, the API reads or updates the application in MongoDB Atlas.

The bottom half of the diagram is the email path.

When we need to send a notification, we create a job in MongoDB. A separate worker picks it up later.

That worker runs through GitHub Actions. Cron-job.org triggers the workflow on a schedule, and GitHub runs the worker code.

The worker connects directly to MongoDB and sends through Gmail.

The useful part of that separation is that an applicant doesn’t have to wait for an email to send before their submission succeeds.

I’ll come back to that in a moment. First, I want to explain what happens while they’re still writing their application.

## Slide 4 — Challenge 1: Reliable autosave

The first challenge was making autosave something the user could trust.

Take a simple example. Someone has been writing an answer, and their connection drops.

If we only save to the server, their latest work might never reach us.

So every edit also updates a local backup in their browser. That gives us a recovery copy while the server save is still pending.

For the server save, we wait until they’ve stopped typing for about 800 milliseconds.

If they type again, that timer restarts. That’s the debounce. It avoids sending a request for every keystroke.

There’s also a periodic check to retry work that hasn’t saved.

The more interesting problem was handling two tabs.

Imagine both tabs open the same application at revision seven.

The user makes a change in Tab A and saves it. The backend updates the record and moves it to revision eight.

Then Tab B tries to save its older copy.

Without a check, that could overwrite the change from Tab A.

Instead, the save request includes the revision it started from. The backend sees that revision seven is now out of date and returns a conflict.

The frontend can merge edits when they affect different fields. If both tabs changed the same answer, the user has to choose which version to keep.

That adds complexity, but it makes the conflict visible instead of silently losing someone’s work.

There are limits, too. Browser storage can be cleared, and the local backup doesn’t include the resume PDF. So the interface distinguishes a local backup from a confirmed server save.

## Slide 5 — Challenge 2: Reliable email delivery

The second challenge was what happens after submission.

Suppose the application saves successfully, but Gmail is down.

We don’t want the applicant to submit again just because their confirmation email couldn’t send.

So we save the application and create its email job in the same database transaction.

That means we can’t successfully save the submission and accidentally forget to queue the notification. Those changes happen together.

The worker handles delivery separately.

It claims a job before sending it, which prevents two workers from taking the same waiting job.

If a send fails and it’s safe to retry, the worker tries again later. The delay increases between attempts.

But there’s one case where retrying gets tricky.

Gmail might accept the email, and then the worker could crash before saving that result.

Now our database doesn’t know whether the email went out.

If we automatically send it again, the applicant could get a duplicate.

So that job gets marked as uncertain. It needs to be checked before we decide whether to resend it.

The key tradeoff is that notifications can arrive a little later. In return, an email problem doesn’t block a successful application.

We also avoid claiming exactly-once delivery, because there’s still a failure boundary between Gmail and our database.

## Slide 6 — Results and what we learned

Applications opened in mid-December. Over [measurement period], we received [number] completed applications.

That gave us a chance to check how the portal behaved outside our local tests.

The first thing we looked at was submission reliability.

[Percentage] of valid submission requests succeeded. We also checked that acknowledged submissions could be retrieved afterward.

That second check mattered. A successful response is only useful if the application is actually there.

We also measured the mobile experience.

Our page-load measurement was [value] seconds at the 75th percentile. So roughly three out of four measured visits reached that loading milestone within that time.

For user feedback, we used Discord. During that period, we recorded [number] confirmed issues, with [number] affecting application completion.

We tracked those alongside the request data. Discord helped explain what people were experiencing, while the telemetry helped us see how widespread a problem was.

The main lesson for me was that the difficult part came at the failure boundaries.

The form itself was fairly straightforward. The harder questions were what happens when a save arrives late, or when an email sends but we don’t record the result.

Working through those cases made the application much more dependable.

That’s the overview. I’m happy to go deeper into either of those designs.
