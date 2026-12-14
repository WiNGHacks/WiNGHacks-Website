// Preserve user-supplied capitals; only uppercase lowercase word initials.
export const capitalizedFields = new Set(['firstName', 'lastName', 'preferredName', 'city', 'schoolOther', 'major']);
export function capitalizeWords(value) {
  return typeof value === 'string' ? value.replace(/(^|[\s-])(\p{Ll})/gu, (_, prefix, letter) => prefix + letter.toUpperCase()) : value;
}
