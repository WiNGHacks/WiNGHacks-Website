import React, { useState } from 'react';
import { createRoot } from 'react-dom/client';
import { act, Simulate } from 'react-dom/test-utils';
import { ApplicationFields } from './ApplicationFields';
import { loadCities } from '../../utils/citySuggestions';
jest.mock('../../utils/citySuggestions', () => ({ ...jest.requireActual('../../utils/citySuggestions'), loadCities: jest.fn() }));
const fields = [
  { key: 'city', type: 'text', label: 'City', required: true, maxLength: 200 },
  { key: 'country', type: 'select', label: 'Country', required: true, options: ['United States', 'Canada', 'Other'] },
];
let container, root, changes;
function Form({ country = 'United States', city = '' }) {
  const [answers, setAnswers] = useState({ city });
  return <ApplicationFields fields={fields} answers={{ ...answers, country }} onChange={(key, value) => {
    changes(key, value);
    setAnswers(old => ({ ...old, [key]: value }));
  }} />;
}
beforeEach(() => {
  changes = jest.fn();
  loadCities.mockReset().mockResolvedValue([['Gainesville', 'Florida'], ['Gainesville', 'Georgia'], ['São Paulo', 'São Paulo']]);
  container = document.createElement('div'); document.body.appendChild(container); root = createRoot(container);
});
afterEach(() => { act(() => root.unmount()); container.remove(); });
const render = props => act(() => root.render(<Form {...props} />));
const input = () => container.querySelector('#answer-city');
async function type(value) {
  await act(async () => { Simulate.focus(input()); Simulate.change(input(), { target: { value } }); });
}

test('country appears first, loads suggestions on focus, and keyboard selection saves city and region', async () => {
  render();
  expect([...container.querySelectorAll('label')].map(label => label.textContent)).toEqual(['Country*', 'City*']);
  expect(loadCities).not.toHaveBeenCalled();
  await type('gaines');
  expect(loadCities).toHaveBeenCalledWith('United States');
  expect(document.querySelectorAll('[role=option]')).toHaveLength(2);
  expect(input().getAttribute('aria-expanded')).toBe('true');
  act(() => Simulate.keyDown(input(), { key: 'ArrowDown', preventDefault: jest.fn() }));
  act(() => Simulate.keyDown(input(), { key: 'Enter', preventDefault: jest.fn() }));
  expect(input().value).toBe('Gainesville, Florida');
  expect(changes).toHaveBeenLastCalledWith('city', 'Gainesville, Florida');
  expect(input().getAttribute('aria-expanded')).toBe('false');
});

test('custom towns and accented searches remain supported', async () => {
  render();
  await type('sao');
  expect(document.querySelector('[role=option]').textContent).toContain('São Paulo');
  await type('tiny unlisted town');
  expect(input().value).toBe('Tiny Unlisted Town');
  expect(document.querySelector('[role=listbox]')).toBeNull();
  expect(container.textContent).not.toContain('keep your own city name');
});

test('failed downloads never block manual entry', async () => {
  loadCities.mockRejectedValue(new Error('Offline'));
  render();
  await type('my town');
  expect(input().value).toBe('My Town');
  expect(container.textContent).not.toContain('Suggestions unavailable');
});

test('country changes discard stale suggestions but preserve the entered city', async () => {
  let resolveUS;
  loadCities.mockImplementation(country => country === 'United States' ? new Promise(resolve => { resolveUS = resolve; }) : Promise.resolve([['Toronto', 'Ontario']]));
  render({ city: 'To' });
  await act(async () => Simulate.focus(input()));
  await act(async () => root.render(<Form country="Canada" />));
  await act(async () => resolveUS([['Toledo', 'Ohio']]));
  expect(input().value).toBe('To');
  expect(document.querySelector('[role=listbox]').textContent).toContain('Toronto');
  expect(document.querySelector('[role=listbox]').textContent).not.toContain('Toledo');
});

test('Escape closes suggestions and Other country allows manual entry', async () => {
  render();
  await type('gaines');
  act(() => Simulate.keyDown(input(), { key: 'Escape' }));
  expect(document.querySelector('[role=listbox]')).toBeNull();
  act(() => root.render(<Form country="Other" />));
  await type('rural place');
  expect(input().value).toBe('Rural Place');
  expect(document.querySelector('[role=listbox]')).toBeNull();
});
