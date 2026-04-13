import React from 'react';

const KpiRing = ({ value, color }) => (
    <div className="relative w-12 h-12 flex items-center justify-center">
        <svg className="transform -rotate-90 w-full h-full">
            <circle cx="24" cy="24" r="20" stroke="currentColor" strokeWidth="4" fill="transparent" className="text-slate-100" />
            <circle cx="24" cy="24" r="20" stroke="currentColor" strokeWidth="4" fill="transparent" strokeDasharray={125} strokeDashoffset={Math.max(0, 125 - (125 * value) / 100)} className={color} strokeLinecap="round" />
        </svg>
    </div>
);

export default KpiRing;