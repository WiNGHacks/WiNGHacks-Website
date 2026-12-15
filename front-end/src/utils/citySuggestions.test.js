import { cityLabel, countryCodeFor, loadCities, searchCities } from './citySuggestions';

test('only US and Canada map to local files', () => {
  expect(countryCodeFor('United States')).toBe('US');
  expect(countryCodeFor('Canada')).toBe('CA');
  expect(countryCodeFor('Czech Republic')).toBeNull();
  expect(countryCodeFor('Other')).toBeNull();
});
test('search ignores accents, distinguishes regions and bounds the result count', () => {
  const rows = [['São Paulo', 'São Paulo'], ['Gainesville', 'Florida'], ['Gainesville', 'Georgia']];
  expect(searchCities(rows, 'sao')).toEqual([rows[0]]);
  expect(searchCities(rows, 'gaines')).toHaveLength(2);
  expect(cityLabel(rows[1])).toBe('Gainesville, Florida');
  expect(searchCities(rows, 'g')).toEqual([]);
  expect(searchCities(Array.from({ length: 30 }, (_, i) => [`Town ${i}`, 'Region']), 'town')).toHaveLength(12);
});
test('local downloads are cached and failures can be retried', async () => {
  global.fetch = jest.fn().mockRejectedValueOnce(new Error('Offline')).mockResolvedValueOnce({ ok: true, json: async () => [['Ottawa', 'Ontario']] });
  await expect(loadCities('Canada')).rejects.toThrow('Offline');
  expect(await loadCities('Canada')).toEqual([['Ottawa', 'Ontario']]);
  await loadCities('Canada');
  expect(fetch).toHaveBeenCalledTimes(2);
  expect(fetch).toHaveBeenLastCalledWith('/data/cities/CA.json');
  delete global.fetch;
});
