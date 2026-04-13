import React from 'react';
import { Check } from 'lucide-react';

const VARIANTS = {
  rose: { border: "border-rose-100", hoverBorder: "hover:border-rose-200" },
  emerald: { border: "border-emerald-100", hoverBorder: "hover:border-emerald-200" },
  orange: { border: "border-orange-100", hoverBorder: "hover:border-orange-200" },
  blue: { border: "border-blue-100", hoverBorder: "hover:border-blue-200" },
  indigo: { border: "border-indigo-100", hoverBorder: "hover:border-indigo-200" },
  purple: { border: "border-purple-100", hoverBorder: "hover:border-purple-200" }
};

const TaskItem = ({ task, onToggle, color = "blue", showUrgency, tag }) => {
    const theme = VARIANTS[color] || VARIANTS.blue;
    return (
        <div 
            onClick={(e) => { 
                e.preventDefault(); 
                e.stopPropagation(); 
                onToggle(); 
            }}
            className={`
                group flex items-center justify-between p-2.5 rounded-xl border transition-all cursor-pointer select-none relative z-20
                ${task.done 
                ? 'bg-slate-50 border-transparent opacity-60' 
                : `bg-white border-slate-100 hover:shadow-sm ${theme.hoverBorder}`
                }
            `}
        >
        <div className="flex items-center gap-3 overflow-hidden">
            <div className={`
                w-4 h-4 rounded border flex items-center justify-center transition-colors
                ${task.done 
                    ? 'bg-slate-400 border-slate-400' 
                    : `border-slate-300 group-hover:${theme.border.replace('hover:', '')}`
                }
            `}>
                {task.done && <Check size={10} className="text-white" />}
            </div>
            <span className={`text-xs font-medium truncate ${task.done ? 'text-slate-400 line-through' : 'text-slate-700'}`}>
                {task.text}
            </span>
        </div>
        <div className="flex items-center gap-2">
            {showUrgency && !task.done && (
                 <div className={`w-1.5 h-1.5 rounded-full ${task.urgency === 'high' ? 'bg-red-500' : task.urgency === 'medium' ? 'bg-orange-400' : 'bg-green-500'}`}></div>
            )}
            {tag && <span className="text-[9px] font-bold text-red-500 bg-red-50 px-1.5 py-0.5 rounded border border-red-100">{tag}</span>}
        </div>
        </div>
    );
};

export default TaskItem;