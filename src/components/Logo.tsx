import React from 'react';

export const Logo = ({ className = "", iconSize = "w-8 h-8", color = "currentColor" }) => {
  return (
    <div className={`flex items-center gap-3 font-sans ${className}`}>
      {/* L'Icône - Utilise currentColor pour hériter de la couleur du texte parent */}
      <svg 
        viewBox="0 0 24 24" 
        fill="none" 
        xmlns="http://www.w3.org/2000/svg" 
        className={`${iconSize} shrink-0 transition-colors duration-500`} 
      >
        <path d="M4 4H20V20H4V4Z" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="opacity-30" />
        <path d="M4 10V4H10" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M20 14V20H14" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        <rect x="10" y="10" width="4" height="4" fill={color} />
      </svg>
      
      {/* Texte + Slogan */}
      <div className="hidden sm:flex flex-col leading-none">
        {/* DARK MODE : Le nom passe de slate-900 à blanc (ou slate-100) */}
        <span className="font-bold tracking-tight text-xl text-slate-900 dark:text-white transition-colors duration-500">
          STRUCTURA
        </span>
        {/* DARK MODE : Le slogan s'adapte légèrement */}
        <span className="text-[10px] font-medium text-slate-400 dark:text-slate-500 tracking-wider uppercase mt-0.5 transition-colors duration-500">
          Structure your life
        </span>
      </div>
    </div>
  );
};