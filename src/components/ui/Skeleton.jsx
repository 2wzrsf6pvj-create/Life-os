import React from 'react';

/**
 * <Skeleton /> — Placeholder pulse pendant le chargement.
 *
 * Évite le flash "tout à zéro" pendant le count-up initial.
 *
 * Usage :
 *   <Skeleton className="h-8 w-32" />
 *   <Skeleton variant="circle" size={40} />
 *   <Skeleton variant="card" />  — block 3 lignes typique
 */
const BASE = 'animate-pulse bg-slate-200 dark:bg-slate-800';

const Skeleton = ({
  variant = 'rect',
  size = 20,
  className = '',
}) => {
  if (variant === 'circle') {
    return (
      <span
        className={`${BASE} rounded-full inline-block ${className}`}
        style={{ width: size, height: size }}
      />
    );
  }
  if (variant === 'card') {
    return (
      <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/60 dark:border-slate-800 shadow-sm space-y-3">
        <div className={`${BASE} h-4 w-1/3 rounded`} />
        <div className={`${BASE} h-8 w-2/3 rounded`} />
        <div className={`${BASE} h-3 w-1/2 rounded`} />
      </div>
    );
  }
  return <span className={`${BASE} rounded ${className}`} />;
};

export default Skeleton;
