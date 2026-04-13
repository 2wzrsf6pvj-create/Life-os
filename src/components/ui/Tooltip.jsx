import React, { useState, useRef, useEffect } from 'react';

/**
 * <Tooltip /> — Tooltip léger déclenché au hover / focus.
 *
 * Pas de dépendance (ni Radix ni Floating-UI). Positionnement CSS absolu
 * avec fallback au-dessus puis en-dessous si proche du viewport.
 *
 * Props :
 *   - content  : ReactNode — contenu affiché
 *   - children : élément cible (obligatoire)
 *   - side     : 'top' | 'bottom'
 *   - align    : 'start' | 'center' | 'end'
 *   - delay    : ms avant apparition (défaut 200)
 */
const Tooltip = ({
  content,
  children,
  side = 'top',
  align = 'center',
  delay = 200,
  className = '',
}) => {
  const [visible, setVisible] = useState(false);
  const timerRef = useRef(null);

  const show = () => {
    clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => setVisible(true), delay);
  };
  const hide = () => {
    clearTimeout(timerRef.current);
    setVisible(false);
  };

  useEffect(() => () => clearTimeout(timerRef.current), []);

  const sideCls = side === 'bottom'
    ? 'top-full mt-2'
    : 'bottom-full mb-2';

  const alignCls = align === 'start'
    ? 'left-0'
    : align === 'end'
    ? 'right-0'
    : 'left-1/2 -translate-x-1/2';

  return (
    <span
      className="relative inline-flex"
      onMouseEnter={show}
      onMouseLeave={hide}
      onFocus={show}
      onBlur={hide}
    >
      {children}
      {visible && content && (
        <span
          role="tooltip"
          className={`
            absolute z-50 ${sideCls} ${alignCls}
            px-3 py-2 rounded-xl shadow-xl
            bg-slate-900 dark:bg-slate-800 text-white
            text-[11px] font-medium whitespace-nowrap
            animate-in fade-in zoom-in-95 duration-150
            pointer-events-none
            ${className}
          `}
        >
          {content}
        </span>
      )}
    </span>
  );
};

export default Tooltip;
