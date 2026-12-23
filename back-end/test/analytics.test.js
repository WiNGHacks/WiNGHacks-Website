const { test } = require("node:test");
const assert = require("node:assert/strict");
const { summarize } = require("../applications/analytics");

test("cohorts count each applicant once and separate meal selections", () => {
  const apps = Array.from({ length: 8 }, (_, profileId) => ({
    profileId,
    state: profileId === 7 ? "draft" : "submitted",
    reviewStatus: "accepted",
    submittedAt: new Date("2027-01-03T02:00:00Z"),
    answers: {
      city: profileId === 1 ? "Rare city" : "Gainesville",
      raceEthnicity: ["A", "B"],
      eventIdeas: "web and AI, private note",
    },
  }));
  const users = apps.map(({ profileId: _id }) => ({
    _id,
    acceptedRSVP: _id === 6 ? "no" : _id === 5 ? "n/a" : "yes",
  }));
  const meals = users.map((u) => ({
    userId: String(u._id),
    mealPreference: "Friday Dinner, Saturday Lunch",
  }));
  const data = summarize({ apps, users, meals, jobs: [] });
  assert.equal(data.cohorts.confirmed.total, 5);
  assert.equal(data.pending, 1);
  assert.equal(data.declined, 1);
  assert.deepEqual(data.timeline, [{ date: "2027-01-02", count: 7 }]);
  assert.deepEqual(
    data.meals.map((m) => m.count),
    [5, 5],
  );
  assert.deepEqual(
    data.cohorts.submitted.raceEthnicity.map((r) => r.count),
    [7, 7],
  );
  assert.doesNotMatch(JSON.stringify(data), /Rare city|private note/);
});
