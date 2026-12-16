function configuredDate(name, env = process.env, { required = true } = {}) {
  const raw = env[name];
  const value = typeof raw === 'string' ? raw.trim() : '';
  if (!value && !required && (raw === undefined || raw === null || typeof raw === 'string')) return null;
  const invalid = () => {
    throw Object.assign(new Error(`${name} must be configured as an ISO timestamp with a timezone.`), { code: 'SCHEDULE_CONFIG_INVALID' });
  };
  // Validate the written calendar date before Date.parse can normalize an
  // impossible date (for example, February 30) into the following month.
  const parts = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2})(?:\.(\d{1,3}))?)?(Z|[+-]\d{2}:\d{2})$/i.exec(value);
  if (!parts) return invalid();
  const [, yearText, monthText, dayText, hourText, minuteText, secondText = '0', , zone] = parts;
  const [year, month, day, hour, minute, second] = [yearText, monthText, dayText, hourText, minuteText, secondText].map(Number);
  const leapYear = year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0);
  const daysInMonth = [31, leapYear ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  if (month < 1 || month > 12 || day < 1 || day > daysInMonth[month - 1] || hour > 23 || minute > 59 || second > 59) return invalid();
  if (zone.toUpperCase() !== 'Z' && (Number(zone.slice(1, 3)) > 23 || Number(zone.slice(4)) > 59)) return invalid();
  const timestamp = Date.parse(value);
  if (!Number.isFinite(timestamp)) return invalid();
  return new Date(timestamp);
}
module.exports = { configuredDate };
