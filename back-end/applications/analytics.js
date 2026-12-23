const dimensions = [
  "school",
  "affiliation",
  "city",
  "country",
  "genderIdentity",
  "raceEthnicity",
  "major",
  "collegeYear",
  "hackathonCount",
  "independentProject",
  "codingExperience",
  "referralSource",
  "topics",
];
const day = new Intl.DateTimeFormat("sv-SE", {
  timeZone: "America/New_York",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});
const topics = {
  "Web development": /web|react|html/i,
  "AI and ML": /\b(ai|ml)\b|machine learning/i,
  Design: /design|figma|\bux\b/i,
  Careers: /resume|career|interview/i,
  Socials: /social|bingo|craft/i,
  "Git and GitHub": /\bgit(hub)?\b/i,
};
function distribution(rows, field) {
  const counts = new Map();
  for (const { answers } of rows) {
    let value = answers[field];
    if (field === "mealPreference") value = value?.split(",");
    if (field === "affiliation") {
      const school =
        answers.school === "Other" ? answers.schoolOther : answers.school;
      value = !school
        ? "Unanswered"
        : school.trim().toLowerCase() === "university of florida"
          ? "University of Florida"
          : "Other schools";
    }
    if (field === "school" && value === "Other") value = answers.schoolOther;
    if (field === "topics")
      value = !answers.eventIdeas?.trim()
        ? []
        : Object.keys(topics).filter((key) =>
            topics[key].test(answers.eventIdeas),
          );
    if (!Array.isArray(value)) value = [value];
    if (!value.length)
      value = [
        field === "topics" && answers.eventIdeas?.trim()
          ? "Other ideas"
          : "Unanswered",
      ];
    for (const item of new Set(value)) {
      const name = item?.trim() || "Unanswered";
      const key = name.toLowerCase();
      const entry = counts.get(key) || { name, count: 0 };
      entry.count++;
      counts.set(key, entry);
    }
  }
  return [...counts.values()]
    .filter((row) => row.count >= 5)
    .sort((a, b) => b.count - a.count);
}
function percentile(values, p) {
  return values.length
    ? values.sort((a, b) => a - b)[Math.ceil(values.length * p) - 1]
    : null;
}
function summarize({ season, apps, users, meals, jobs, performance }) {
  const responses = new Map(users.map((u) => [String(u._id), u.acceptedRSVP]));
  const submitted = apps.filter((a) => a.state === "submitted");
  const accepted = submitted.filter((a) => a.reviewStatus === "accepted");
  const confirmed = accepted.filter(
    (a) => responses.get(String(a.profileId)) === "yes",
  );
  const declined = accepted.filter(
    (a) => responses.get(String(a.profileId)) === "no",
  ).length;
  const ids = new Set(confirmed.map((a) => String(a.profileId)));
  const days = new Map();
  for (const app of submitted) {
    if (!app.submittedAt) continue;
    const date = day.format(app.submittedAt);
    days.set(date, (days.get(date) || 0) + 1);
  }
  const timeline = [];
  const dates = [...days.keys()].sort();
  for (
    let date = dates[0];
    date && date <= dates.at(-1);
    date = new Date(Date.parse(date) + 86400000).toISOString().slice(0, 10)
  ) {
    timeline.push({ date, count: days.get(date) || 0 });
  }
  const sent = jobs.filter((j) => j.state === "sent" && j.sentAt);
  return {
    season,
    started: apps.length,
    declined,
    timeline,
    performance,
    pending: accepted.length - confirmed.length - declined,
    waitlisted: submitted.filter((a) => a.reviewStatus === "waitlisted").length,
    rejected: submitted.filter((a) => a.reviewStatus === "rejected").length,
    elapsed: percentile(
      submitted
        .filter((a) => a.createdAt && a.submittedAt >= a.createdAt)
        .map((a) => a.submittedAt - a.createdAt),
      0.5,
    ),
    mail: {
      sent: sent.length,
      uncertain: jobs.filter((j) => j.state === "delivery_uncertain").length,
      failed: jobs.filter((j) => j.state === "failed").length,
      delay: percentile(
        sent.map((j) => Math.max(0, j.sentAt - j.scheduledFor)),
        0.95,
      ),
    },
    meals: distribution(
      meals.filter((m) => ids.has(m.userId)).map((answers) => ({ answers })),
      "mealPreference",
    ),
    cohorts: Object.fromEntries(
      Object.entries({ submitted, accepted, confirmed }).map(([key, rows]) => [
        key,
        {
          total: rows.length,
          ...Object.fromEntries(
            dimensions.map((field) => [field, distribution(rows, field)]),
          ),
        },
      ]),
    ),
  };
}
async function analytics(db, season, performance) {
  const projection = {
    profileId: 1,
    state: 1,
    reviewStatus: 1,
    submittedAt: 1,
    createdAt: 1,
  };
  for (const key of [...dimensions, "schoolOther", "eventIdeas"])
    projection["answers." + key] = 1;
  const apps = await db
    .collection("applications")
    .find(
      { season, deletedAt: null, state: { $in: ["draft", "submitted"] } },
      { projection },
    )
    .toArray();
  const ids = apps
    .filter((a) => a.reviewStatus === "accepted")
    .map((a) => a.profileId);
  const [users, meals, jobs] = await Promise.all([
    db
      .collection("users")
      .find({ _id: { $in: ids } }, { projection: { acceptedRSVP: 1 } })
      .toArray(),
    db
      .collection("rsvp")
      .find(
        { userId: { $in: ids.map(String) } },
        { projection: { userId: 1, mealPreference: 1 } },
      )
      .toArray(),
    db
      .collection("email_jobs")
      .find(
        { createdAt: { $gte: new Date(Date.now() - 86400000) } },
        { projection: { state: 1, sentAt: 1, scheduledFor: 1 } },
      )
      .toArray(),
  ]);
  return summarize({ apps, users, meals, jobs, season, performance });
}
module.exports = { analytics, summarize, percentile };
