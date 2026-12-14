import { capitalizeWords, capitalizedFields } from './capitalization';
test('capitalizes names and places without lowercasing intentional capitals', () => {
  expect(capitalizeWords('stanley ke')).toBe('Stanley Ke');
  expect(capitalizeWords('new york')).toBe('New York');
  expect(capitalizeWords('winston-salem')).toBe('Winston-Salem');
  expect(capitalizeWords('élise McDonald UF')).toBe('Élise McDonald UF');
  expect(capitalizeWords('  san josé ')).toBe('  San José ');
  for (const field of ['email', 'password', 'discord', 'githubUrl', 'motivation', 'pronounsOther']) expect(capitalizedFields.has(field)).toBe(false);
});
