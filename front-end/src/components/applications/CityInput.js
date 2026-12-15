import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { capitalizeWords } from '../../utils/capitalization';
import { cityLabel, countryCodeFor, loadCities, searchCities } from '../../utils/citySuggestions';
import './city-input.css';

export default function CityInput({ id, country, value, onChange, disabled, maxLength = 200, required, invalid, describedBy }) {
  const [cities, setCities] = useState([]);
  const [loadedCountry, setLoadedCountry] = useState('');
  const [focused, setFocused] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [active, setActive] = useState(-1);
  const [position, setPosition] = useState(null);
  const input = useRef(null);
  const list = useRef(null);
  const code = countryCodeFor(country);
  const options = useMemo(() => loadedCountry === country ? searchCities(cities, value) : [], [cities, value, country, loadedCountry]);
  const open = focused && expanded && !disabled && options.length > 0;
  const listId = `${id}-suggestions`;

  useEffect(() => {
    if (!focused || !code || loadedCountry === country) return;
    let current = true;
    loadCities(country).then(data => {
      if (!current) return;
      setCities(data);
      setLoadedCountry(country);
    }).catch(() => { /* Manual entry remains available if suggestions cannot load. */ });
    return () => { current = false; };
  }, [country, code, focused, loadedCountry]);

  useEffect(() => { setActive(-1); }, [value, country]);
  useLayoutEffect(() => {
    if (!open) return;
    const place = () => {
      const rect = input.current.getBoundingClientRect();
      const below = window.innerHeight - rect.bottom - 12;
      const above = rect.top - 12;
      const flip = below < 160 && above > below;
      setPosition({ left: rect.left, width: rect.width, maxHeight: Math.max(80, Math.min(260, flip ? above : below)),
        ...(flip ? { bottom: window.innerHeight - rect.top + 4 } : { top: rect.bottom + 4 }) });
    };
    place();
    window.addEventListener('resize', place);
    window.addEventListener('scroll', place, true);
    return () => { window.removeEventListener('resize', place); window.removeEventListener('scroll', place, true); };
  }, [open]);
  useEffect(() => {
    if (active >= 0) list.current?.children[active]?.scrollIntoView?.({ block: 'nearest' });
  }, [active]);

  const select = option => {
    onChange(cityLabel(option).slice(0, maxLength));
    input.current?.focus();
    setExpanded(false);
    setActive(-1);
  };
  const keyDown = event => {
    if (event.key === 'Escape') { setExpanded(false); setActive(-1); }
    if (['ArrowDown', 'ArrowUp'].includes(event.key) && options.length) {
      event.preventDefault();
      setExpanded(true);
      setActive(index => event.key === 'ArrowDown' ? (index + 1) % options.length : (index <= 0 ? options.length - 1 : index - 1));
    }
    if (event.key === 'Enter' && open && active >= 0) {
      event.preventDefault();
      select(options[active]);
    }
  };

  return <>
    <input ref={input} id={id} type="text" value={value} disabled={disabled} maxLength={maxLength}
      role="combobox" aria-autocomplete="list" aria-expanded={open}
      aria-controls={open ? listId : undefined}
      aria-activedescendant={open && active >= 0 ? `${listId}-${active}` : undefined}
      aria-required={required} aria-invalid={invalid}
      aria-describedby={describedBy}
      autoComplete="off" autoCapitalize="words" placeholder="Start typing your city"
      onChange={event => { onChange(capitalizeWords(event.target.value.replace(/[\r\n]/g, '')).slice(0, maxLength)); setExpanded(true); }}
      onFocus={() => { setFocused(true); setExpanded(true); }}
      onBlur={event => {
        if (list.current?.contains(event.relatedTarget)) return;
        setFocused(false); setExpanded(false);
      }}
      onKeyDown={keyDown}
    />
    {open && position && createPortal(
      <ul ref={list} id={listId} role="listbox" aria-label="City suggestions" className="city-input-options" style={position}>
        {options.map((option, index) => <li key={cityLabel(option)} id={`${listId}-${index}`} role="option"
          aria-selected={active === index} tabIndex={-1}
          onMouseDown={event => event.preventDefault()} onClick={() => select(option)}>
          <span>{option[0]}</span>{option[1] && <small>{option[1]}</small>}
        </li>)}
      </ul>, document.body)}
  </>;
}
