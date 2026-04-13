import React, { useMemo } from 'react';
import { Calendar } from 'lucide-react';

/**
 * <ChargesCalendar /> — Vue calendrier mensuelle avec marqueurs colorés
 * aux dates de prélèvement des charges et abonnements.
 *
 * #17 — Permet de voir d'un coup d'œil "quand tombe quoi" dans le mois.
 *
 * Props :
 *   - charges : [{ label, amount, dueDay? }]
 *   - subs    : [{ name, cost, dueDay? }]
 *
 * Si dueDay n'est pas renseigné, la charge n'apparaît pas sur la vue (invariant :
 * seuls les éléments avec un jour connu sont positionnés).
 */

const DAYS_SHORT = ['L', 'M', 'M', 'J', 'V', 'S', 'D'];

const ChargesCalendar = ({ charges = [], subs = [] }) => {
  const now = new Date();
  const year  = now.getFullYear();
  const month = now.getMonth();
  const today = now.getDate();

  // 1er du mois, nombre de jours, offset weekday
  const firstDay   = new Date(year, month, 1);
  const lastDay    = new Date(year, month + 1, 0);
  const totalDays  = lastDay.getDate();
  // Mon = 0, Sun = 6 (format FR)
  const firstWeekday = (firstDay.getDay() + 6) % 7;

  // Index des événements par jour
  const eventsByDay = useMemo(() => {
    const map = new Map();
    const push = (day, entry) => {
      if (!day || day < 1 || day > 31) return;
      if (!map.has(day)) map.set(day, []);
      map.get(day).push(entry);
    };

    charges.forEach(c => {
      const day = c.dueDay ?? (/urssaf/i.test(c.label || '') ? 15 : null);
      if (day) push(day, { label: c.label, amount: c.amount, color: 'bg-rose-500' });
    });
    subs.forEach(s => {
      // subs n'ont pas de dueDay natif : on utilise le 1er comme défaut
      // (ex: prélèvements récurrents début de mois). À améliorer en saisie manuelle.
      const day = s.dueDay ?? 1;
      push(day, { label: s.name, amount: s.cost, color: 'bg-purple-500' });
    });
    return map;
  }, [charges, subs]);

  const cells = [];
  for (let i = 0; i < firstWeekday; i++) cells.push(null);
  for (let d = 1; d <= totalDays; d++) cells.push(d);
  while (cells.length % 7 !== 0) cells.push(null);

  const monthLabel = firstDay.toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' });

  return (
    <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4">
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <Calendar size={14} className="text-indigo-500" />
          <span className="text-[10px] font-black uppercase tracking-widest text-slate-500 dark:text-slate-400">
            Calendrier des prélèvements
          </span>
        </div>
        <span className="text-[11px] font-bold text-slate-600 dark:text-slate-300 capitalize">
          {monthLabel}
        </span>
      </div>

      {/* Jours de semaine */}
      <div className="grid grid-cols-7 gap-1 mb-1">
        {DAYS_SHORT.map((d, i) => (
          <div key={i} className="text-[9px] font-black text-slate-400 dark:text-slate-500 text-center py-1">
            {d}
          </div>
        ))}
      </div>

      {/* Grille des jours */}
      <div className="grid grid-cols-7 gap-1">
        {cells.map((day, i) => {
          if (day === null) return <div key={i} />;
          const events = eventsByDay.get(day) || [];
          const isToday = day === today;
          const isPast  = day < today;

          return (
            <div
              key={i}
              className={`
                relative aspect-square flex flex-col items-center justify-start p-1 rounded-lg border
                ${isToday
                  ? 'bg-indigo-50 dark:bg-indigo-900/20 border-indigo-300 dark:border-indigo-700'
                  : 'bg-slate-50/50 dark:bg-slate-800/30 border-slate-100 dark:border-slate-800/50'
                }
                ${isPast ? 'opacity-50' : ''}
              `}
              title={events.map(e => `${e.label} — ${e.amount} €`).join('\n') || undefined}
            >
              <span className={`text-[10px] font-bold ${
                isToday
                  ? 'text-indigo-700 dark:text-indigo-300'
                  : 'text-slate-600 dark:text-slate-400'
              }`}>
                {day}
              </span>
              {events.length > 0 && (
                <div className="flex flex-wrap gap-0.5 mt-0.5 justify-center">
                  {events.slice(0, 3).map((e, idx) => (
                    <span
                      key={idx}
                      className={`w-1 h-1 rounded-full ${e.color}`}
                      aria-hidden="true"
                    />
                  ))}
                  {events.length > 3 && (
                    <span className="text-[7px] font-bold text-slate-400 leading-none">
                      +{events.length - 3}
                    </span>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Légende */}
      <div className="flex items-center gap-3 mt-3 pt-3 border-t border-slate-100 dark:border-slate-800">
        <div className="flex items-center gap-1 text-[9px] font-bold text-slate-500">
          <span className="w-1.5 h-1.5 rounded-full bg-rose-500" /> Charges
        </div>
        <div className="flex items-center gap-1 text-[9px] font-bold text-slate-500">
          <span className="w-1.5 h-1.5 rounded-full bg-purple-500" /> Abonnements
        </div>
      </div>
    </div>
  );
};

export default ChargesCalendar;
