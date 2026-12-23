// Local preview only. No database, authentication or mail client.
const { fields } = require("../applications/definition");
const { summarize } = require("../applications/analytics");
function records(now = Date.now()) {
  let n = 2027;
  const random = () => (n = (n * 16807) % 2147483647) / 2147483647;
  const pick = (list) => list[Math.floor(random() * list.length)];
  const options = (key) => fields.find((f) => f.key === key).options;
  const users = [],
    apps = [],
    meals = [],
    jobs = [];
  for (let i = 0; i < 1500; i++) {
    const accepted = i < 786;
    const confirmed = i < 603;
    users.push({
      _id: i,
      acceptedRSVP: confirmed ? "yes" : i < 698 ? "no" : "n/a",
    });
    if (confirmed)
      meals.push({
        userId: String(i),
        mealPreference: pick([
          "Friday Dinner,Saturday Lunch,Saturday Dinner,Sunday Breakfast/Brunch",
          "Friday Dinner,Saturday Breakfast,Saturday Lunch,Saturday Dinner",
          "Saturday Lunch,Saturday Dinner",
          "Friday Dinner,Saturday Lunch",
          "Saturday Breakfast,Saturday Lunch,Sunday Breakfast/Brunch",
          "I don't plan to eat at the venue",
        ]),
      });
    const city = pick([
      "Gainesville, FL",
      "Gainesville, FL",
      "Gainesville, FL",
      "Orlando, FL",
      "Tampa, FL",
      "Miami, FL",
      "Toronto, ON",
      "Atlanta, GA",
    ]);
    const answers = {
      city,
      country: city.includes("ON") ? "Canada" : "United States",
      school: city.includes("ON")
        ? "University of Toronto"
        : random() < 0.48
          ? "University of Florida"
          : pick(options("school").slice(1, 9)),
      genderIdentity:
        random() < 0.65 ? "Female" : pick(options("genderIdentity")),
      major: pick([
        "Computer Science",
        "Computer Science",
        "Data Science",
        "Design",
        "Engineering",
        "Mathematics",
      ]),
      raceEthnicity: [
        ...new Set([
          pick(options("raceEthnicity")),
          ...(random() < 0.25 ? [pick(options("raceEthnicity"))] : []),
        ]),
      ],
      eventIdeas: pick([
        "AI and web",
        "GitHub",
        "Figma",
        "careers",
        "bingo",
        "AI",
        "",
      ]),
    };
    for (const key of [
      "collegeYear",
      "hackathonCount",
      "codingExperience",
      "independentProject",
      "referralSource",
    ])
      answers[key] = pick(options(key));
    // Eight weeks with launch, outreach and deadline surges.
    const wave = random();
    const daysAgo =
      wave < 0.48
        ? random() * 56
        : wave < 0.63
          ? 56 - random() * 4
          : wave < 0.74
            ? 33 + (random() + random()) * 3
            : wave < 0.84
              ? 14 + (random() + random()) * 2
              : random() ** 2 * 6;
    const date = new Date(now - Math.floor(daysAgo * 86400000));
    apps.push({
      profileId: i,
      answers,
      state: i < 1310 ? "submitted" : "draft",
      reviewStatus: accepted
        ? "accepted"
        : i < 963
          ? "waitlisted"
          : i < 1200
            ? "rejected"
            : "pending",
      createdAt: new Date(+date - (5 + random() ** 4 * 2880) * 60000),
      submittedAt: i < 1310 ? date : null,
    });
    jobs.push({
      state: i < 1498 ? "sent" : i === 1498 ? "failed" : "delivery_uncertain",
      scheduledFor: date,
      sentAt: new Date(+date + random() * 145000),
    });
  }
  return {
    season: 2027,
    users,
    apps,
    meals,
    jobs,
    performance: { requests: 3241, errors: 4, p50: 86, p95: 314, peak: 122 },
  };
}
module.exports = () => summarize(records());
module.exports.records = records;
