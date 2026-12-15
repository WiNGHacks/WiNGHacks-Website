import React, { useRef } from 'react';
import './phone-input.css';

export default function PhoneInput({ id, country = '', value = '', onChange, disabled, required, invalid, describedBy }) {
  const refs = useRef([]);
  const digits = value.replace(/\D/g, '');
  const national = digits.length === 11 && digits.startsWith('1') ? digits.slice(1) : digits;
  const parts = value.includes('-') && value.split('-').length === 3 && !value.includes('(') && !value.includes('+')
    ? value.split('-') : [national.slice(0, 3), national.slice(3, 6), national.slice(6, 10)];
  const update = (index, raw) => {
    const clean = raw.replace(/\D/g, '');
    const next = [...parts];
    next[index] = clean.slice(0, index === 2 ? 4 : 3);
    onChange(next.every(part => !part) ? '' : next.join('-'));
    if (next[index].length === (index === 2 ? 4 : 3) && index < 2) refs.current[index + 1]?.focus();
  };
  return <div className={`application-phone${invalid ? ' application-phone-invalid' : ''}${disabled ? ' application-phone-disabled' : ''}`} role="group" aria-label={`Phone number${country ? `, ${country}, calling code +1` : ', calling code +1'}`}>
    <span className="application-phone-country" aria-hidden="true">{country === 'Canada' ? 'CA' : country === 'United States' ? 'US' : ''}<span>+1</span></span>
    {['Area code', 'Phone prefix', 'Last four digits'].map((label, index) => <React.Fragment key={label}>
      {index > 0 && <span aria-hidden="true">–</span>}
      <input ref={node => { refs.current[index] = node; }} id={index === 0 ? id : `${id}-${index}`} type="tel" inputMode="numeric"
        aria-label={label} aria-required={required} aria-invalid={invalid} aria-describedby={describedBy}
        autoComplete={index === 0 ? 'tel-area-code' : index === 1 ? 'tel-local-prefix' : 'tel-local-suffix'}
        placeholder={['123', '456', '7890'][index]} value={parts[index] || ''} disabled={disabled}
        onChange={event => update(index, event.target.value)}
        onKeyDown={event => { if (event.key === 'Backspace' && !parts[index] && index > 0) refs.current[index - 1]?.focus(); }}
        onPaste={event => {
          const pasted = event.clipboardData.getData('text').replace(/\D/g, '');
          const number = pasted.length === 11 && pasted.startsWith('1') ? pasted.slice(1) : pasted;
          if (number.length === 10) {
            event.preventDefault();
            onChange(`${number.slice(0, 3)}-${number.slice(3, 6)}-${number.slice(6)}`);
            refs.current[2]?.focus();
          }
        }} />
    </React.Fragment>)}
  </div>;
}
