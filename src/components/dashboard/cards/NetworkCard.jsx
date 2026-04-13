import React from 'react';
import { Users } from 'lucide-react';
import Card from '../../ui/Card';

const getNetworkHealth = (contact) => {
  const interactions = contact.interactions || [];
  const lastDate = interactions.length > 0 ? interactions[interactions.length - 1].date : (contact.lastContact || Date.now());
  if (!contact.frequency || contact.frequency <= 0) return 0;
  const daysSince = Math.floor((Date.now() - new Date(lastDate).getTime()) / (1000 * 60 * 60 * 24));
  return daysSince / contact.frequency; 
};

export const NetworkCard = ({ contacts = [] }) => {
  const urgentContacts = contacts
    ? contacts
        .map(c => ({ ...c, healthRatio: getNetworkHealth(c) }))
        .filter(c => c.healthRatio >= 0.8)
        .sort((a, b) => b.healthRatio - a.healthRatio)
    : [];

  const getContactBadge = (ratio) => {
    // DARK MODE : Badges adaptés pour la nuit (fonds translucides, textes clairs)
    if (ratio >= 1) return <span className="text-[9px] font-bold px-1.5 py-0.5 rounded border bg-rose-50 dark:bg-rose-900/40 text-rose-600 dark:text-rose-400 border-rose-200 dark:border-rose-800/50 transition-colors duration-300">URGENT</span>;
    return <span className="text-[9px] font-bold px-1.5 py-0.5 rounded border bg-orange-50 dark:bg-orange-900/40 text-orange-600 dark:text-orange-400 border-orange-200 dark:border-orange-800/50 transition-colors duration-300">À CONT.</span>;
  };

  return (
    <Card title="Réseau" icon={<Users />} color="indigo" to="/network">
      <div className="flex justify-between items-center mb-3">
        <span className="text-xs text-slate-400 dark:text-slate-500 font-bold uppercase tracking-wider transition-colors duration-300">Priorités</span>
        {/* DARK MODE : Le compteur en attente */}
        <span className="text-[10px] font-black bg-indigo-50 dark:bg-indigo-900/40 text-indigo-600 dark:text-indigo-400 px-2 py-0.5 rounded-full transition-colors duration-300">
          {urgentContacts.length} en attente
        </span>
      </div>
      <div className="space-y-2 max-h-[140px] overflow-y-auto pr-1">
        {urgentContacts.length > 0 ? (
          urgentContacts.slice(0, 4).map((contact) => (
            // DARK MODE : Les lignes de contacts passent au gris profond
            <div key={contact.id || contact.name} className="flex justify-between items-center text-sm p-2 rounded-lg bg-slate-50 dark:bg-slate-800/40 border border-slate-100/50 dark:border-slate-700/50 hover:bg-white dark:hover:bg-slate-700/60 transition-colors duration-300">
              <div className="flex items-center gap-2">
                <div className={`w-2 h-2 rounded-full ${contact.category === 'business' ? 'bg-blue-400' : 'bg-indigo-400'}`} />
                <span className="font-bold text-slate-700 dark:text-slate-200 text-xs transition-colors duration-300">{contact.name}</span>
              </div>
              {getContactBadge(contact.healthRatio)}
            </div>
          ))
        ) : (
          // DARK MODE : L'état vide (Ajouter un contact)
          <div className="flex flex-col items-center justify-center py-6 bg-slate-50/50 dark:bg-slate-800/30 rounded-xl border border-dashed border-slate-200 dark:border-slate-700/50 hover:bg-indigo-50/50 dark:hover:bg-indigo-900/20 hover:border-indigo-300 dark:hover:border-indigo-700/50 transition-all cursor-pointer group">
            <Users size={20} className="text-slate-300 dark:text-slate-500 group-hover:text-indigo-500 dark:group-hover:text-indigo-400 mb-1 group-hover:scale-110 transition-all duration-300" />
            <span className="text-xs font-bold text-slate-400 dark:text-slate-400/80 group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors duration-300">Ajouter un contact</span>
          </div>
        )}
      </div>
    </Card>
  );
};