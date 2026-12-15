import countryCodes from '../data/city-countries.json';

const cache = new Map();
export function countryCodeFor(country) { return countryCodes[country] || null; }
export function normalizeCitySearch(value) {
  return value.normalize('NFD').replace(/\p{M}/gu, '').toLocaleLowerCase().trim();
}
export function searchCities(cities, query) {
  const search = normalizeCitySearch(query);
  if (search.length < 2) return [];
  return cities.filter(([city, region]) => normalizeCitySearch(`${city}, ${region}`).includes(search))
    .sort((a, b) => Number(normalizeCitySearch(b[0]).startsWith(search)) - Number(normalizeCitySearch(a[0]).startsWith(search)))
    .slice(0, 12);
}
export function cityLabel([city, region]) { return region ? `${city}, ${region}` : city; }
export function loadCities(country) {
  const code = countryCodeFor(country);
  if (!code) return Promise.resolve([]);
  if (!cache.has(code)) {
    const request = fetch(`/data/cities/${code}.json`).then(response => {
      if (!response.ok) throw new Error('City suggestions unavailable');
      return response.json();
    }).catch(error => { cache.delete(code); throw error; });
    cache.set(code, request);
  }
  return cache.get(code);
}
