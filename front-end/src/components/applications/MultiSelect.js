import React from 'react';

export default function MultiSelect({ id, label, options, value, onChange, disabled, invalid, describedBy }) {
  const selected = Array.isArray(value) ? value : value ? [value] : [];
  return <fieldset id={id} className="application-multiselect" aria-label={label} aria-invalid={invalid} aria-describedby={describedBy} disabled={disabled}>
    {options.map((option, index) => <label key={option} htmlFor={`${id}-${index}`}>
      <input id={`${id}-${index}`} type="checkbox" checked={selected.includes(option)}
        onChange={event => onChange(event.target.checked ? [...selected, option] : selected.filter(item => item !== option))} />
      <span>{option}</span>
    </label>)}
  </fieldset>;
}
