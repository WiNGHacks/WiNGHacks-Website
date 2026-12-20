import React from 'react';
import { createRoot } from 'react-dom/client';
import { act, Simulate } from 'react-dom/test-utils';
import HackerApplication from './HackerApplication';
import { useSession } from '../auth/SessionProvider';

jest.mock('../auth/SessionProvider', () => ({ useSession: jest.fn() }));
let container, root, api;
const user = { clerkUserId: 'closed-test' };
beforeEach(() => {
  localStorage.clear();
  container = document.createElement('div'); document.body.appendChild(container);
  root = createRoot(container);
  api = { get: jest.fn(), post: jest.fn(), patch: jest.fn() };
  useSession.mockReturnValue({ api, user });
});
afterEach(() => { act(() => root.unmount()); container.remove(); });
function configure(open, doc) {
  api.get.mockImplementation(async path => ({ data: path.endsWith('/config') ? {
    open, season: '2027', fields: [{ key: 'firstName', label: 'First name', section: 'About you', type: 'text' }],
  } : doc }));
}
test.each([null, { state: 'draft', answers: { firstName: 'Saved draft' } }])('closed applications hide the form without creating or autosaving drafts: %p', async doc => {
  configure(false, doc);
  await act(async () => root.render(<HackerApplication />));
  expect(container.textContent).toContain('Applications are currently closed');
  expect(container.textContent).toContain('Come back later!');
  expect(container.querySelector('input, textarea, select')).toBeNull();
  expect(container.querySelector('img').getAttribute('alt')).toBe('');
  expect(api.post).not.toHaveBeenCalled();
  expect(api.patch).not.toHaveBeenCalled();
});
test('closed applications keep submitted answers accessible', async () => {
  configure(false, { state: 'submitted', answers: { firstName: 'Saved submission' }, submittedAt: '2026-12-09T12:00:00Z', reviewStatus: 'pending', revision: 1 });
  await act(async () => root.render(<HackerApplication />));
  expect(container.textContent).toContain('Application received');
  act(() => container.querySelector('.application-accordion button').click());
  expect(container.textContent).toContain('Saved submission');
  expect(container.textContent).not.toContain('Applications are currently closed');
});
test('check again reveals the saved draft after applications reopen', async () => {
  const doc = { state: 'draft', answers: { firstName: 'Preserved' }, revision: 0 };
  configure(false, doc);
  await act(async () => root.render(<HackerApplication />));
  configure(true, doc);
  await act(async () => container.querySelector('button').click());
  expect(container.textContent).not.toContain('Applications are currently closed');
  expect(container.querySelector('input').value).toBe('Preserved');
  expect(api.post).not.toHaveBeenCalled();
});

test('a stale revision shows two choices and periodic autosave stays paused', async () => {
  jest.useFakeTimers();
  try {
    const doc = { state: 'draft', answers: { firstName: 'Original' }, revision: 0 };
    configure(true, doc);
    api.patch.mockRejectedValue({ response: { status: 409, data: { current: { ...doc, revision: 1, answers: { firstName: 'Saved elsewhere' } } } } });
    await act(async () => root.render(<HackerApplication />));
    act(() => Simulate.change(container.querySelector('input'), { target: { value: 'My edit' } }));
    await act(async () => jest.advanceTimersByTime(800));
    expect(container.textContent).toContain('Autosaving paused');
    expect(container.querySelector('input').disabled).toBe(true);
    await act(async () => jest.advanceTimersByTime(15000));
    expect(api.patch).toHaveBeenCalledTimes(1);
    const load = [...container.querySelectorAll('button')].find(button => button.textContent === 'Load saved answers');
    await act(async () => load.click());
    expect(container.querySelector('input').value).toBe('Saved elsewhere');
    expect(container.querySelector('input').disabled).toBe(false);
    expect(container.textContent).not.toContain('Autosaving paused');
  } finally { jest.useRealTimers(); }
});
