import { useEffect, useRef, useState } from 'react';
import Icon from './Icon.jsx';

export default function DropdownSelect({ id, label, value, options, onChange, className = '', hideLabel = false }) {
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const rootRef = useRef(null);
  const triggerRef = useRef(null);
  const selectedIndex = Math.max(0, options.findIndex((option) => option.value === value));
  const selectedOption = options[selectedIndex];

  useEffect(() => {
    if (!open) return undefined;
    const closeOnOutsideClick = (event) => {
      if (rootRef.current && !rootRef.current.contains(event.target)) setOpen(false);
    };
    document.addEventListener('pointerdown', closeOnOutsideClick);
    return () => document.removeEventListener('pointerdown', closeOnOutsideClick);
  }, [open]);

  const selectOption = (index) => {
    onChange(options[index].value);
    setOpen(false);
    triggerRef.current?.focus();
  };

  const handleKeyDown = (event) => {
    if (event.key === 'Escape' && open) {
      event.preventDefault();
      setOpen(false);
      return;
    }
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      const direction = event.key === 'ArrowDown' ? 1 : -1;
      if (!open) {
        setActiveIndex(selectedIndex);
        setOpen(true);
      } else {
        setActiveIndex((index) => (index + direction + options.length) % options.length);
      }
      return;
    }
    if (event.key === 'Home' || event.key === 'End') {
      event.preventDefault();
      setActiveIndex(event.key === 'Home' ? 0 : options.length - 1);
      setOpen(true);
      return;
    }
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      if (open) selectOption(activeIndex);
      else {
        setActiveIndex(selectedIndex);
        setOpen(true);
      }
    }
  };

  return (
    <div
      className={`dropdown-select ${className} ${open ? 'open' : ''}`}
      ref={rootRef}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false);
      }}
    >
      {!hideLabel && <span className="dropdown-select-label">{label}</span>}
      <button
        ref={triggerRef}
        className="dropdown-select-trigger"
        type="button"
        role="combobox"
        aria-label={label}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={`${id}-options`}
        aria-activedescendant={open ? `${id}-option-${activeIndex}` : undefined}
        onClick={() => {
          if (open) setOpen(false);
          else {
            setActiveIndex(selectedIndex);
            setOpen(true);
          }
        }}
        onKeyDown={handleKeyDown}
      >
        <span className="dropdown-select-value">{selectedOption.label}</span>
        <Icon name="chevron" size={16} className="dropdown-select-chevron" />
      </button>
      <div className="dropdown-select-menu" id={`${id}-options`} role="listbox" aria-label={label} hidden={!open}>
        {options.map((option, index) => (
          <div
            id={`${id}-option-${index}`}
            className={`dropdown-select-option ${value === option.value ? 'selected' : ''} ${activeIndex === index ? 'active' : ''}`}
            key={option.value || 'all'}
            role="option"
            aria-selected={value === option.value}
            onMouseDown={(event) => event.preventDefault()}
            onMouseEnter={() => setActiveIndex(index)}
            onClick={() => selectOption(index)}
          >
            <span>{option.label}</span>
            {value === option.value && <Icon name="check" size={15} />}
          </div>
        ))}
      </div>
    </div>
  );
}
