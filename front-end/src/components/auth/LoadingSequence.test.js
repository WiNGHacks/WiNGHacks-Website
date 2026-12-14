import React from 'react';
import { createRoot } from 'react-dom/client';
import { act } from 'react-dom/test-utils';
import { LoadingSequence, LoadingSignal } from './LoadingSequence';

let container, root;
beforeEach(() => {
  jest.useFakeTimers();
  window.matchMedia = jest.fn(() => ({ matches: false, addEventListener: jest.fn(), removeEventListener: jest.fn() }));
  container = document.createElement('div');
  document.body.appendChild(container);
  root = createRoot(container);
});
afterEach(() => {
  act(() => root.unmount());
  container.remove();
  jest.useRealTimers();
  delete window.matchMedia;
});
const render = busy => act(() => root.render(<LoadingSequence>{busy ? <LoadingSignal /> : <p>Ready</p>}</LoadingSequence>));
const tick = ms => act(() => jest.advanceTimersByTime(ms));
const frame = () => [...container.querySelectorAll('.session-flower-frame')].findIndex(image => image.style.opacity === '1');

test('a fast request finishes every petal before revealing content', () => {
  render(true);
  expect(frame()).toBe(0);
  render(false);
  for (let index = 1; index <= 4; index++) {
    tick(80);
    expect(frame()).toBe(index);
    expect(container.firstChild.hidden).toBe(true);
  }
  tick(80);
  expect(container.querySelector('[role="status"]')).toBeNull();
  expect(container.firstChild.hidden).toBe(false);
});

test('long requests loop and complete their remaining frames quickly', () => {
  render(true);
  for (let index = 1; index <= 5; index++) {
    tick(800);
    expect(frame()).toBe(index % 5);
  }
  tick(800);
  expect(frame()).toBe(1);
  render(false);
  for (let index = 2; index <= 4; index++) {
    tick(80);
    expect(frame()).toBe(index);
  }
  tick(80);
  expect(container.querySelector('[role="status"]')).toBeNull();
});

test('reduced motion shows the full flower and reveals results immediately', () => {
  window.matchMedia.mockReturnValue({ matches: true, addEventListener: jest.fn(), removeEventListener: jest.fn() });
  render(true);
  tick(1600);
  expect(frame()).toBe(0);
  render(false);
  expect(container.querySelector('[role="status"]')).toBeNull();
});
