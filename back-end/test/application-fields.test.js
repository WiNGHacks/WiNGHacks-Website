const { test } = require('node:test');
const assert = require('node:assert/strict');
process.env.AGE_ELIGIBILITY_AT = '2027-02-05T00:00:00-05:00';
const { fields, validateAnswers, validator } = require('../applications/definition');
const check = (phone, country) => validateAnswers({ phone, country }, true).phone;
test('US and Canada phone number validation', () => {
  for (const country of ['United States', 'Canada']) {
    for (const phone of ['3525550123', '(416) 555-0123', '+1 604-555-0123', '13525550123']) assert.equal(check(phone, country), undefined);
    for (const phone of ['12345', '1234567890', '3521550123', '+44 20 7946 0958', '35255501234', '3525550123 ext 2', '+1+3525550123']) assert.ok(check(phone, country), phone);
  }
});
test('international numbers and partial draft numbers', () => {
  assert.equal(check('+44 20 7946 0958', 'United Kingdom'), undefined);
  assert.ok(check('02079460958', 'United Kingdom'));
  assert.equal(validateAnswers({ phone: '+1 (35' }).phone, undefined);
  assert.equal(validateAnswers({}, true).phone, 'Required.');
});
test('schema includes new fields; demographics and minor remain optional', () => {
  for (const key of ['phone', 'genderIdentity', 'raceEthnicity', 'collegeYear', 'minor']) assert.ok(validator.$jsonSchema.properties.answers.properties[key]);
  for (const key of ['raceEthnicity', 'minor']) assert.equal(validateAnswers({}, true)[key], undefined);
  assert.equal(validateAnswers({}, true).collegeYear, 'Required.');
  assert.ok(validateAnswers({ genderIdentity: 'not an option' }, true).genderIdentity);
});
test('expanded and legacy level of study selections', () => {
  for (const degree of [...fields.find(f => f.key === 'degree').options, 'High school', 'Undergraduate', 'Graduate']) assert.equal(validateAnswers({ degree }, true).degree, undefined);
});

test('new application questions and agreements are validated without discarding legacy experience', () => {
  for (const key of ['independentProject', 'codingExperience', 'instagramFollow', 'referralSource', 'eventIdeas', 'ageConfirmation', 'photoVideoConsent', 'inPersonAcknowledgment']) {
    assert.ok(validator.$jsonSchema.properties.answers.properties[key]);
  }
  assert.equal(fields.some(field => field.key === 'experience'), false);
  assert.equal(validateAnswers({ experience: 'First hackathon' }).experience, undefined);
  for (const key of ['independentProject', 'codingExperience', 'instagramFollow', 'ageConfirmation', 'photoVideoConsent', 'inPersonAcknowledgment']) assert.equal(validateAnswers({}, true)[key], 'Required.');
  for (const key of ['ageConfirmation', 'photoVideoConsent', 'inPersonAcknowledgment']) {
    assert.ok(validateAnswers({ [key]: false }, true)[key]);
    assert.equal(validateAnswers({ [key]: true }, true)[key], undefined);
  }
  assert.equal(validateAnswers({}, true).eventIdeas, undefined);
  assert.match(fields.find(field => field.key === 'ageConfirmation').label, /February 5, 2027/);
});

test('race supports multiple choices and retains legacy single selections', () => {
  const options = fields.find(field => field.key === 'raceEthnicity').options;
  assert.equal(validateAnswers({ raceEthnicity: options.slice(0, 2) }, true).raceEthnicity, undefined);
  assert.equal(validateAnswers({ raceEthnicity: options[0] }, true).raceEthnicity, undefined);
  assert.equal(validateAnswers({ raceEthnicity: [] }, true).raceEthnicity, undefined);
  assert.ok(validateAnswers({ raceEthnicity: ['unknown'] }).raceEthnicity);
  assert.ok(validateAnswers({ raceEthnicity: [options[0], options[0]] }).raceEthnicity);
});
test('Other descriptions are required only when selected and can autosave empty drafts', () => {
  for (const [parent, child] of [['genderIdentity', 'genderIdentityOther'], ['collegeYear', 'collegeYearOther'], ['referralSource', 'referralSourceOther']]) {
    assert.equal(validateAnswers({ [parent]: 'Other' }, true)[child], 'Required.');
    assert.equal(validateAnswers({ [parent]: 'Other', [child]: 'Custom answer' }, true)[child], undefined);
    assert.equal(validateAnswers({ [parent]: 'Other' })[child], undefined);
    assert.equal(validateAnswers({}, true)[child], undefined);
  }
  assert.equal(validateAnswers({}, true).hackathonCount, 'Required.');
  assert.equal(validateAnswers({}, true).finalComments, undefined);
});

test('application matches last year questions while historical extra answers remain compatible', () => {
  for (const key of ['preferredName', 'discord', 'graduationYear', 'resumeUrl', 'portfolioUrl', 'collaboration']) {
    assert.equal(fields.some(field => field.key === key), false);
    assert.equal(validateAnswers({ [key]: '2027' })[key], undefined);
  }
  assert.equal(fields.find(field => field.key === 'project').required, false);
  assert.equal(fields.find(field => field.key === 'genderIdentity').required, true);
  assert.equal(fields.find(field => field.key === 'degree').required, false);
  assert.equal(fields.find(field => field.key === 'referralSource').required, false);
});

test('city is active and required for submission while incomplete drafts remain valid', () => {
  const city = fields.find(field => field.key === 'city');
  assert.equal(city.required, true);
  assert.equal(city.type, 'text');
  assert.equal(city.maxLength, 200);
  assert.equal(validateAnswers({}, true).city, 'Required.');
  assert.equal(validateAnswers({ city: '   ' }, true).city, 'Required.');
  assert.equal(validateAnswers({ city: 'Gainesville, Florida' }, true).city, undefined);
  assert.equal(validateAnswers({ city: 'Toronto, Ontario' }, true).city, undefined);
  assert.equal(validateAnswers({}).city, undefined);
  assert.ok(validateAnswers({ city: 'x'.repeat(201) }).city);
  assert.deepEqual(validator.$jsonSchema.properties.answers.properties.city, { bsonType: 'string', maxLength: 200 });
});
