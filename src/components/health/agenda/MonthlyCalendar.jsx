import React, { useState } from 'react';
import { ChevronLeft, ChevronRight, Check, Flame } from 'lucide-react';

const MonthlyCalendar = ({ selectedDate, setSelectedDate, healthData, setIsSessionActive }) => {
  const [currentMonthDate, setCurrentMonthDate] = useState(new Date());

  const year = currentMonthDate.getFullYear();
  const month = currentMonthDate.getMonth();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const firstDayIndex = new Date(year, month, 1).getDay();
  const startOffset = firstDayIndex === 0 ? 6 : firstDayIndex - 1;

  const calendarDays = Array.from({ length: 42 }, (_, i) => {
    const dayNumber = i - startOffset + 1;
    return (dayNumber > 0 && dayNumber <= daysInMonth) ? dayNumber : null;
  });

  const prevMonth = () => setCurrentMonthDate(new Date(year, month - 1, 1));
  const nextMonth = () => setCurrentMonthDate(new Date(year, month + 1, 1));

  const selectDay = (dayNum) => {
    if (!dayNum) return;
    setSelectedDate(new Date(year, month, dayNum));
    setIsSessionActive(false);
  };

  // Fix #1 + #2 : en-CA (YYYY-MM-DD) — cohérent avec Agenda.jsx Fix #4
  const selectedIso = selectedDate.toLocaleDateString('en-CA');
  const todayIso = new Date().toLocaleDateString('en-CA');

  // Fix #3 : Compteur de séances — parse la date en-CA et compare year/month directement
  const sessionsThisMonth = (healthData.history || []).filter(h => {
    // h.date est au format en-CA : "2026-01-24"
    const [y, m] = (h.date || '').split('-').map(Number);
    return y === year && m === month + 1;
  }).length;

  return (
    <div className="bg-white rounded-[2rem] p-6 shadow-sm border border-slate-200/60">
      <div className="flex justify-between items-center mb-6">
        <button onClick={prevMonth} className="p-2 rounded-xl hover:bg-slate-100 text-slate-500">
          <ChevronLeft size={20} />
        </button>
        <h3 className="font-bold text-slate-800 uppercase tracking-widest text-sm">
          {currentMonthDate.toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' })}
        </h3>
        <button onClick={nextMonth} className="p-2 rounded-xl hover:bg-slate-100 text-slate-500">
          <ChevronRight size={20} />
        </button>
      </div>

      <div className="grid grid-cols-7 gap-1 mb-2">
        {['Lu', 'Ma', 'Me', 'Je', 'Ve', 'Sa', 'Di'].map(day => (
          <div key={day} className="text-[10px] font-black text-center text-slate-400">{day}</div>
        ))}
      </div>

      <div className="grid grid-cols-7 gap-1">
        {calendarDays.map((dayNum, index) => {
          if (!dayNum) return <div key={index} className="aspect-square"></div>;

          // Fix #1 : Comparaison en en-CA
          const thisIso = new Date(year, month, dayNum).toLocaleDateString('en-CA');
          const isSelected = thisIso === selectedIso;
          const isTodayLocal = thisIso === todayIso;
          // Fix #1 : hasHistory compare maintenant le bon format
          const hasHistory = (healthData.history || []).some(h => h.date === thisIso);

          return (
            <div
              key={index}
              onClick={() => selectDay(dayNum)}
              className={`relative aspect-square flex items-center justify-center rounded-xl text-sm font-bold cursor-pointer transition-all border-2
                ${isSelected ? 'border-red-800 bg-red-50 text-red-800 shadow-sm' : 'border-transparent hover:border-slate-200 text-slate-600'}
                ${isTodayLocal && !isSelected ? 'bg-slate-100 text-slate-900' : ''}`}
            >
              {dayNum}
              {hasHistory && (
                <div className="absolute -bottom-1 -right-1 bg-emerald-500 text-white rounded-full p-0.5 shadow-sm">
                  <Check size={10} strokeWidth={4} />
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Fix #3 + Bonus : garde || [] + compteur par parsing de date en-CA */}
      <div className="mt-6 pt-4 border-t border-slate-100 flex items-center justify-between">
        <span className="text-xs font-bold text-slate-400">Total Séances</span>
        <div className="flex items-center gap-1.5 text-emerald-600 font-black bg-emerald-50 px-2 py-1 rounded-lg">
          <Flame size={14} />
          {sessionsThisMonth}
        </div>
      </div>
    </div>
  );
};

export default MonthlyCalendar;