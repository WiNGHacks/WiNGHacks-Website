const { configuredDate } = require('../utils/scheduleConfig');
const ageEligibilityAt = configuredDate('AGE_ELIGIBILITY_AT', process.env, { required: false });
const ageEligibilityLabel = ageEligibilityAt ? ageEligibilityAt.toLocaleDateString('en-US', { timeZone: 'America/New_York', month: 'long', day: 'numeric', year: 'numeric' }) : 'the start of the event';
const countries = ['United States', 'Canada'];
const universities = ['University of Florida','Florida State University','University of Central Florida','University of South Florida','Florida International University','University of Miami','Florida Atlantic University','Florida A&M University','Georgia Institute of Technology','University of Georgia','Massachusetts Institute of Technology','Stanford University','Harvard University','Carnegie Mellon University','University of Michigan','University of California, Berkeley','University of Illinois Urbana-Champaign','Purdue University','University of Texas at Austin','Cornell University','Columbia University','University of Pennsylvania','New York University','Princeton University','Yale University','Duke University','University of North Carolina at Chapel Hill','Virginia Tech','University of Virginia','Ohio State University','University of Washington','University of California, Los Angeles','University of Southern California','California Institute of Technology','Rice University','Emory University','Vanderbilt University','University of Wisconsin-Madison','University of Minnesota','University of Maryland','Rutgers University','Penn State University','Boston University','Northeastern University','University of Toronto','University of Waterloo','University of British Columbia','McGill University','Other'];
const fields = [
  ['firstName', 'Personal information', 'First name', 'text', 100, true],
  ['lastName', 'Personal information', 'Last name', 'text', 100, true],
  ['pronouns', 'Personal information', 'Pronouns (optional)', 'text', 200, false],
  ['country', 'Personal information', 'Country', 'select', 100, true, countries],
  ['city', 'Personal information', 'City', 'text', 200, true],
  ['phone', 'Personal information', 'Phone number', 'tel', 40, true],
  ['genderIdentity', 'Personal information', 'Gender identity', 'select', 100, true, ['Female', 'Male', 'Non binary', 'Genderfluid', 'Transgender', 'I do not want to disclose', 'Other']],
  ['raceEthnicity', 'Personal information', 'Race / ethnicity (select all that apply, optional)', 'multiselect', 100, false, ['American Indian / Alaskan Native', 'Asian / Pacific Islander', 'Black / African American', 'Hispanic / Latino', 'Middle Eastern / North African', 'White / Caucasian']],
  ['genderIdentityOther', 'Personal information', 'Your gender identity', 'text', 200],
  ['school', 'Education & experience', 'School / university', 'select', 200, true, universities],
  ['schoolOther', 'Education & experience', 'Your school name', 'text', 200],
  ['degree', 'Education & experience', 'Level of study (optional)', 'select', 120, false, ['Less than secondary / high school', 'Secondary / high school', 'Undergraduate university (2 year – community college or similar)', 'Undergraduate university (3+ year)', 'Graduate university (masters, professional, doctoral, etc)', 'Code school / bootcamp', 'Other vocational / trade program or apprenticeship', 'Post doctorate', 'Other', 'I’m not currently a student', 'Prefer not to answer']],
  ['major', 'Education & experience', 'Major / area of study', 'text', 200, true],
  ['minor', 'Education & experience', 'Minor (if applicable)', 'text', 200],
  ['collegeYear', 'Education & experience', 'Year in college', 'select', 80, true, ['Freshman', 'Sophomore', 'Junior', 'Senior', 'Super senior (4+)', 'Graduate', 'Other']],
  ['collegeYearOther', 'Education & experience', 'Your year in college', 'text', 200],
  ['hackathonCount', 'Education & experience', 'How many hackathons have you participated in before?', 'select', 80, true, ['This will be my first hackathon!', '1', '2', '3+']],
  ['independentProject', 'Education & experience', 'Have you created an independent programming project before?', 'select', 120, true, ['No, this is my first programming experience', 'No, but I have experience programming in my classes', 'Yes!']],
  ['codingExperience', 'Education & experience', 'What is your level of coding experience?', 'select', 80, true, ['I’ve never coded before', '1–2 years', '3–5 years', '6+ years']],
  ['githubUrl', 'Resume & links', 'GitHub / code profile (optional)', 'url', 1000],
  ['linkedinUrl', 'Resume & links', 'LinkedIn (optional)', 'url', 1000],
  ['motivation', 'Short answers', 'Why do you want to participate in WiNGHacks?', 'textarea', 2500, true],
  ['project', 'Short answers', 'What’s something you’ve worked on that you’re proud of? (optional)', 'textarea', 2500, false, null, 'Include any projects, leadership roles, work experience, or anything else you’re proud of.'],
  ['accessibility', 'Short answers', 'Any suggestions or accessibility requests to make WiNGHacks the best in-person hacking experience for you? (optional)', 'textarea', 2000],
  ['eventIdeas', 'Short answers', 'What workshop topics or social event ideas would you like to see at WiNGHacks this year? (technical or nontechnical, optional)', 'textarea', 2500, false, null, 'Please share any suggestions. We’ll use them to host sessions that are more valuable for you.'],
  ['instagramFollow', 'Short answers', 'Do you follow us on Instagram?', 'select', 80, true, ['Yes', 'No, but doing this right now!'], 'Make sure to follow WiNGHacks. We’ll be posting important application and hackathon updates you won’t want to miss!'],
  ['referralSource', 'Short answers', 'How did you learn about WiNGHacks? (optional)', 'select', 80, false, ['Instagram', 'Discord / Slack', 'LinkedIn', 'Word of mouth', 'Website', 'Class shoutout', 'Other']],
  ['referralSourceOther', 'Short answers', 'How else did you hear about WiNGHacks?', 'text', 200],
  ['finalComments', 'Short answers', 'Final comments (optional)', 'textarea', 2500, false, null, 'Anything else you’d like to share!'],
  ['ageConfirmation', 'Review & agreements', `I confirm I will be 18 years or older by ${ageEligibilityLabel}, as required to participate in WiNGHacks.`, 'checkbox', null, true],
  ['photoVideoConsent', 'Review & agreements', 'I consent to WiNGHacks taking photos and videos throughout the event for promotional use.', 'checkbox', null, true],
  ['inPersonAcknowledgment', 'Review & agreements', 'I understand WiNGHacks is an in-person-only event and my in-person attendance is expected if I am accepted. WiNGHacks provides free meals but does not cover transportation costs.', 'checkbox', null, true],
  ['codeOfConduct', 'Review & agreements', 'I have read and agree to the MLH Code of Conduct.', 'checkbox', null, true],
  ['mlhShareData', 'Review & agreements', 'I authorize WiNGHacks to share my application and registration information with Major League Hacking for event administration and agree to the MLH Contest Terms and Privacy Policy.', 'checkbox', null, true],
  ['mlhSendEmail', 'Review & agreements', 'I authorize MLH to send me occasional emails about relevant events, career opportunities, and community announcements.', 'checkbox', null, false],
].map(([key, section, label, type, maxLength, required = false, options, description]) => ({ key, section, label, type, maxLength, required, ...(options ? { options } : {}), ...(description ? { description } : {}) }));
const otherFields = { genderIdentityOther: 'genderIdentity', collegeYearOther: 'collegeYear', referralSourceOther: 'referralSource' };
for (const field of fields) if (otherFields[field.key]) field.requiredWhen = { field: otherFields[field.key], value: 'Other' };
const season = process.env.APPLICATION_SEASON || '2027';
const statuses = ['pending', 'accepted', 'waitlisted', 'rejected'];
// Keep the former value valid at the storage layer until any old records have
// been normalized; the API no longer offers or accepts it.
const storedStatuses = [...statuses, 'in_review'];
const maxResumeBytes = 512 * 1024;
const indexes = [
  { key: { season: 1, clerkUserId: 1 }, name: 'one_application_per_user_season', unique: true },
  { key: { season: 1, deletedAt: 1, state: 1, reviewStatus: 1, submittedAt: -1 }, name: 'review_queue' },
];
const retiredTextFields = { preferredName: 100, pronounsOther: 200, discord: 200, graduationYear: 4, resumeUrl: 1000, portfolioUrl: 1000, collaboration: 2500 };
const retiredAgreements = ['accurate', 'reviewConsent', 'sponsorConsent'];
const answerProperties = Object.fromEntries(fields.map(f => [f.key, f.type === 'checkbox' ? { bsonType: 'bool' } : f.type === 'multiselect' ? { anyOf: [{ bsonType: 'array', maxItems: f.options.length, uniqueItems: true, items: { enum: f.options } }, { bsonType: 'string', maxLength: f.maxLength }] } : { bsonType: 'string', maxLength: f.maxLength }]));
// Preserve historical answers without presenting the retired question.
for (const [key, maxLength] of Object.entries(retiredTextFields)) answerProperties[key] = { bsonType: 'string', maxLength };
for (const key of retiredAgreements) answerProperties[key] = { bsonType: 'bool' };
answerProperties.experience = { bsonType: 'string', maxLength: 80 };
const validator = { $jsonSchema: {
  bsonType: 'object', required: ['season', 'clerkUserId', 'profileId', 'email', 'answers', 'revision', 'state', 'createdAt', 'updatedAt', 'reviewStatus'],
  properties: {
    season: { bsonType: 'string' }, clerkUserId: { bsonType: 'string' }, profileId: { bsonType: 'objectId' }, email: { bsonType: 'string' },
    answers: { bsonType: 'object', additionalProperties: false, properties: answerProperties },
    revision: { bsonType: ['int', 'long', 'double'], minimum: 0 }, state: { enum: ['draft', 'submitted'] },
    reviewStatus: { enum: storedStatuses }, createdAt: { bsonType: 'date' }, updatedAt: { bsonType: 'date' },
    deletedAt: { bsonType: ['date', 'null'] }, submittedAt: { bsonType: ['date', 'null'] },
    resume: { bsonType: ['object', 'null'], properties: { data: { bsonType: 'binData' }, size: { bsonType: ['int', 'double'], maximum: maxResumeBytes }, name: { bsonType: 'string' } } },
  }
} };
function validPhone(value, country) {
  if (!/^\+?[\d\s().-]+$/.test(value.trim())) return false;
  const digits = value.replace(/\D/g, '');
  if (['United States', 'Canada'].includes(country)) {
    if (value.includes('+') && !value.trim().startsWith('+1')) return false;
    const national = digits.length === 11 && digits.startsWith('1') ? digits.slice(1) : digits;
    return /^[2-9]\d{2}[2-9]\d{6}$/.test(national);
  }
  return /^\+[1-9][\d\s().-]*$/.test(value.trim()) && digits.length >= 8 && digits.length <= 15;
}
function validateAnswers(answers, complete = false) {
  const errors = {};
  if (!answers || Array.isArray(answers) || typeof answers !== 'object') return { _form: 'Answers must be an object.' };
  for (const key of Object.keys(answers)) if (key !== 'experience' && !Object.hasOwn(retiredTextFields, key) && !retiredAgreements.includes(key) && !fields.some(f => f.key === key)) errors[key] = 'Unknown field.';
  if (answers.experience !== undefined && (typeof answers.experience !== 'string' || answers.experience.length > 80 || /\u0000/.test(answers.experience))) errors.experience = 'Use text up to 80 characters.';
  for (const [key, maxLength] of Object.entries(retiredTextFields)) if (answers[key] !== undefined && (typeof answers[key] !== 'string' || answers[key].length > maxLength || /\u0000/.test(answers[key]))) errors[key] = `Use text up to ${maxLength} characters.`;
  for (const key of retiredAgreements) if (answers[key] !== undefined && typeof answers[key] !== 'boolean') errors[key] = 'Use a boolean value.';
  for (const f of fields) {
    const value = answers[f.key];
    // schoolOther is conditionally required when school === 'Other'
    const isSchoolOtherReq = f.key === 'schoolOther' && answers.school === 'Other';
    // pronounsOther is conditionally required when pronouns === 'Prefer to self-describe'
    const isPronounsOtherReq = f.key === 'pronounsOther' && answers.pronouns === 'Prefer to self-describe';
    const isConditionallyRequired = isSchoolOtherReq || isPronounsOtherReq || Boolean(f.requiredWhen && answers[f.requiredWhen.field] === f.requiredWhen.value);
    if (value === undefined) { if (complete && (f.required || isConditionallyRequired)) errors[f.key] = 'Required.'; continue; }
    if (f.type === 'multiselect') {
      const selected = Array.isArray(value) ? value : typeof value === 'string' ? (value ? [value] : []) : null;
      if (!selected || selected.length > f.options.length || new Set(selected).size !== selected.length || selected.some(option => !f.options.includes(option))) errors[f.key] = 'Choose available options only.';
      continue;
    }
    if (f.type === 'checkbox') { if (typeof value !== 'boolean' || (complete && f.required && !value)) errors[f.key] = 'Please confirm this agreement.'; continue; }
    if (typeof value !== 'string' || value.length > f.maxLength || /\u0000/.test(value)) { errors[f.key] = `Use text up to ${f.maxLength} characters.`; continue; }
    // Incomplete URLs and selections can be saved as drafts without losing work.
    if (!complete) continue;
    if ((f.required || isConditionallyRequired) && !value.trim()) errors[f.key] = 'Required.';
    if (value && f.options && !f.options.includes(value) && !(f.key === 'degree' && ['High school', 'Undergraduate', 'Graduate'].includes(value))) errors[f.key] = 'Choose an available option.';
    if (value && f.type === 'url') { try { const url = new URL(value.trim()); if (url.protocol !== 'https:' || url.username || url.password) throw Error(); } catch { errors[f.key] = 'Enter a full HTTPS URL without credentials.'; } }
    if (f.key === 'phone' && value.trim() && !validPhone(value, answers.country)) errors[f.key] = ['United States', 'Canada'].includes(answers.country) ? 'Enter a valid 10-digit US or Canadian number, optionally beginning with +1.' : 'Enter a phone number with its country calling code (for example, +44 20 7946 0958).';
    if (f.key === 'graduationYear' && value && !/^(20[2-9]\d|2100)$/.test(value.trim())) errors[f.key] = 'Enter a year between 2020 and 2100.';
  }
  return errors;
}
function publicApplication(doc, admin = false) {
  if (!doc) return null;
  const { resume, reviews, audit, submissionSnapshot, previousAnswers, ...rest } = doc;
  return { ...rest, reviewStatus: rest.reviewStatus === 'in_review' ? 'pending' : rest.reviewStatus,
    resume: resume ? { name: resume.name, size: resume.size, sha256: resume.sha256 } : null,
    ...(admin ? { reviews: reviews || [], audit: audit || [], submissionSnapshot, previousAnswers } : {}) };
}
module.exports = { fields, retiredAgreements, season, statuses, indexes, validator, maxResumeBytes, validateAnswers, publicApplication };
