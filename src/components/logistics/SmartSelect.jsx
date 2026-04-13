import React, { useState, useEffect, useRef } from 'react';
import { ICONS } from '../../utils/icons';
const { ChevronDown, Plus } = ICONS;

const SmartSelect = ({ id, value, onChange, options, placeholder }) => {
  const [inputVal, setInputVal] = useState(value || '');
  const [isOpen,   setIsOpen]   = useState(false);
  const wrapperRef = useRef(null);
  const listId = `${id}-list`;

  useEffect(() => setInputVal(value || ''), [value]);

  useEffect(() => {
    const handler = (e) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target)) setIsOpen(false);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const available = options.filter(o => o.toLowerCase().includes(inputVal.toLowerCase()));

  const handleSelect = (val) => {
    setInputVal(val);
    onChange(val);
    setIsOpen(false);
  };

  const handleKeyDown = (e, val) => {
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); handleSelect(val); }
  };

  return (
    <div className="relative" ref={wrapperRef}>
      <div className="relative">
        <input
          id={id}
          type="text"
          role="combobox"
          aria-expanded={isOpen}
          aria-autocomplete="list"
          aria-controls={listId}
          value={inputVal}
          onChange={e => { setInputVal(e.target.value); onChange(e.target.value); setIsOpen(true); }}
          onFocus={() => setIsOpen(true)}
          onKeyDown={e => {
            if (e.key === 'Enter') {
              e.preventDefault(); // empêche la soumission du formulaire parent
              if (available.length > 0) handleSelect(available[0]);
              else if (inputVal)        handleSelect(inputVal);
            }
            if (e.key === 'Escape') setIsOpen(false);
          }}
          placeholder={placeholder}
          className="w-full p-3 pr-10 bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-xl text-sm text-slate-800 dark:text-slate-200 focus:ring-2 focus:ring-orange-100 dark:focus:ring-orange-900/50 outline-none transition-all placeholder:text-slate-400 dark:placeholder:text-slate-500"
        />
        <button
          type="button"
          tabIndex={-1}
          aria-hidden="true"
          onClick={() => setIsOpen(o => !o)}
          className="absolute right-0 top-0 bottom-0 px-3 flex items-center justify-center text-slate-400 hover:text-slate-600 dark:hover:text-slate-300"
        >
          <ChevronDown size={16} className={`transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`} />
        </button>
      </div>

      {isOpen && (available.length > 0 || inputVal) && (
        <div
          id={listId}
          role="listbox"
          className="absolute top-[calc(100%+4px)] left-0 right-0 z-[100] bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl shadow-xl max-h-48 overflow-y-auto animate-in fade-in slide-in-from-top-1"
        >
          {available.map(opt => (
            <button
              key={opt}
              type="button"
              role="option"
              aria-selected={inputVal === opt}
              onClick={() => handleSelect(opt)}
              onKeyDown={e => handleKeyDown(e, opt)}
              className="w-full text-left px-4 py-2.5 hover:bg-slate-50 dark:hover:bg-slate-700 text-sm text-slate-700 dark:text-slate-300 font-medium border-b border-slate-100 dark:border-slate-700/50 last:border-0 transition-colors"
            >
              {opt}
            </button>
          ))}
          {inputVal && !options.includes(inputVal) && (
            <button
              type="button"
              role="option"
              aria-selected={false}
              onClick={() => handleSelect(inputVal)}
              className="w-full text-left px-4 py-2.5 hover:bg-orange-50 dark:hover:bg-orange-900/20 text-sm text-orange-600 dark:text-orange-400 font-bold flex items-center gap-2 transition-colors"
            >
              <Plus size={14} aria-hidden="true" /> Créer "{inputVal}"
            </button>
          )}
        </div>
      )}
    </div>
  );
};

export default SmartSelect;