const { MongoClient, ObjectId } = require("mongodb");
const { createHash } = require("node:crypto");
const path = require("node:path");
require("dotenv").config({
  path: path.join(__dirname, "../.env.development.local"),
  override: true,
});
const {
  season,
  validateAnswers,
  fields,
} = require("../applications/definition");
const { records } = require("./analytics-seed");
const { analytics } = require("../applications/analytics");

async function run() {
  const url = new URL(process.env.DB_URI);
  if (
    url.pathname !== "/hackathon_dev" ||
    process.env.EXPECTED_DB_NAME !== "hackathon_dev" ||
    url.hostname !== process.env.EXPECTED_DB_HOST
  )
    throw Error("Development database required");
  const client = new MongoClient(process.env.DB_URI);
  const db = client.db("hackathon_dev");
  const seedTag = "analytics-dev-" + season;
  const { apps, users, meals } = records();
  const writes = { users: [], applications: [], rsvp: [] };
  function upsert(collection, doc) {
    writes[collection].push({
      replaceOne: {
        filter: { _id: doc._id, seedTag },
        replacement: { ...doc, seedTag },
        upsert: true,
      },
    });
  }
  const id = (key) =>
    new ObjectId(
      createHash("sha256")
        .update(seedTag + ":" + key)
        .digest()
        .subarray(0, 12),
    );
  const pdf = Buffer.from(
    "%PDF-1.4\n1 0 obj<</Type/Catalog>>endobj\nDevelopment sample\n%%EOF",
  );
  const resume = {
    name: "sample.pdf",
    size: pdf.length,
    data: pdf,
    sha256: createHash("sha256").update(pdf).digest("hex"),
  };
  for (const [i, app] of apps.entries()) {
    const profileId = id("profile" + i);
    const clerkUserId = "dev_seed_" + season + "_analytics_" + i;
    const email = clerkUserId + "@example.invalid";
    const firstName = [
      "Alex",
      "Jordan",
      "Jamie",
      "Casey",
      "Lily",
      "Morgan",
      "Avery",
      "Jess",
    ][i % 8];
    const lastName = "Sample " + (i + 1);
    const status =
      app.state === "draft"
        ? "Not Applied"
        : {
            pending: "Applied",
            accepted: "Accepted",
            waitlisted: "Waitlisted",
            rejected: "Rejected",
          }[app.reviewStatus];
    upsert("users", {
      _id: profileId,
      clerkUserId,
      email,
      firstName,
      lastName,
      admin: false,
      status,
      acceptedRSVP: users[i].acceptedRSVP,
    });
    const answers = {
      ...app.answers,
      firstName,
      lastName,
      phone: "+1 352 555 0123",
      instagramFollow: "Yes",
      motivation: "Sample application for testing the organizer dashboard.",
    };
    for (const f of fields) {
      if (
        f.requiredWhen &&
        answers[f.requiredWhen.field] === f.requiredWhen.value
      )
        answers[f.key] = "Other response";
      if (f.type === "checkbox") answers[f.key] = f.required;
    }
    const errors = validateAnswers(answers, true);
    if (Object.keys(errors).length) throw Error(JSON.stringify(errors));
    upsert("applications", {
      ...app,
      _id: id("app" + i),
      season,
      clerkUserId,
      email,
      profileId,
      answers,
      revision: 1,
      updatedAt: app.submittedAt || app.createdAt,
      deletedAt: null,
      reviews: [],
      audit: [],
      ...(app.submittedAt
        ? {
            resume,
            submissionSnapshot: {
              answers,
              resume: { name: resume.name, sha256: resume.sha256 },
            },
          }
        : { resume: null }),
    });
    if (users[i].acceptedRSVP === "yes") {
      upsert("rsvp", {
        _id: id("meal" + i),
        userId: String(profileId),
        email,
        firstName,
        lastName,
        mealPreference: meals[i].mealPreference,
        dietRestriction: "None",
        mlhAccept: true,
        shareData: true,
        mlhSendEmail: false,
        shirtSize: "M",
      });
    }
  }
  try {
    await client.connect();
    await client.withSession((session) =>
      session.withTransaction(async () => {
        for (const [name, operations] of Object.entries(writes))
          await db.collection(name).bulkWrite(operations, { session });
      }),
    );
    const stats = await analytics(db, season, {});
    console.log({
      season,
      started: stats.started,
      submitted: stats.cohorts.submitted.total,
      accepted: stats.cohorts.accepted.total,
      confirmed: stats.cohorts.confirmed.total,
      days: stats.timeline.length,
      peak: Math.max(...stats.timeline.map((r) => r.count)),
      first: stats.timeline[0],
      last: stats.timeline.at(-1),
    });
  } finally {
    await client.close();
  }
}
run().catch((e) => {
  console.error(e.name, e.code, e.name === "Error" ? e.message : "");
  process.exitCode = 1;
});
