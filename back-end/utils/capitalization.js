function capitalizeWords(value) {
  return typeof value === 'string' ? value.replace(/(^|[\s-])(\p{Ll})/gu, (_, prefix, letter) => prefix + letter.toUpperCase()) : value;
}
module.exports = { capitalizeWords };
