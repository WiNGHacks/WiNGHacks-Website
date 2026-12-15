import React, { useState } from 'react';
import { createRoot } from 'react-dom/client';
import { act, Simulate } from 'react-dom/test-utils';
import PhoneInput from './PhoneInput';

test('phone segments advance focus, preserve empty segments and accept full pasted numbers', () => {
  const container = document.createElement('div'); document.body.appendChild(container);
  const root = createRoot(container);
  function Form() { const [value, setValue] = useState(''); return <PhoneInput id="phone" country="Canada" value={value} onChange={setValue} />; }
  act(() => root.render(<Form />));
  expect(container.textContent).toContain('CA');
  expect(container.textContent).toContain('+1');
  const inputs = container.querySelectorAll('input');
  act(() => Simulate.change(inputs[0], { target: { value: '352' } }));
  expect(document.activeElement).toBe(inputs[1]);
  act(() => Simulate.change(inputs[1], { target: { value: '555' } }));
  expect(document.activeElement).toBe(inputs[2]);
  act(() => Simulate.change(inputs[2], { target: { value: '0123' } }));
  act(() => Simulate.change(inputs[1], { target: { value: '' } }));
  expect(inputs[2].value).toBe('0123');
  act(() => Simulate.paste(inputs[0], { clipboardData: { getData: () => '+1 (416) 555-1234' } }));
  expect(Array.from(inputs, input => input.value)).toEqual(['416', '555', '1234']);
  act(() => root.unmount()); container.remove();
});
