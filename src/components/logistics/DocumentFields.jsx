import React from 'react';
import { Calendar, RefreshCw, AlignLeft } from 'lucide-react';
import SmartSelect from './SmartSelect';

const DocumentFields = ({ formData, setFormData, labelClass, inputClass, docTypes }) => {
  // Préréglages rapides pour la récurrence (en jours)
  const cyclePresets = [
    { label: '1m', days: 30 },
    { label: '3m', days: 90 },
    { label: '6m', days: 180 },
    { label: '1an', days: 365 },
  ];

  // Classe spécifique pour les champs avec une icône à l'intérieur
  const inputIconClass = (color = 'purple') =>
    `w-full pl-9 pr-3 py-3 bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-xl text-sm text-slate-800 dark:text-slate-200 outline-none focus:ring-2 focus:ring-${color}-100 dark:focus:ring-${color}-900/50 transition-all placeholder:text-slate-400 dark:placeholder:text-slate-500`;

  return (
    <div className="space-y-6">
      
      {/* ── SECTION 1 : IDENTIFICATION ── */}
      <div className="space-y-4">
        <div>
          <label htmlFor="add-title" className={labelClass}>Nom du document / Démarche</label>
          <input
            id="add-title"
            required
            autoFocus
            value={formData.title || ''}
            onChange={e => setFormData({ ...formData, title: e.target.value })}
            className={inputClass('purple') + " font-bold text-base"}
            placeholder="Ex: Déclaration TVA, Renouvellement Assurance..."
          />
        </div>
        
        <div>
          <label htmlFor="add-doctype" className={labelClass}>Type de démarche</label>
          <SmartSelect
            id="add-doctype"
            value={formData.docType}
            onChange={val => setFormData({ ...formData, docType: val })}
            options={docTypes}
            placeholder="Choisir..."
          />
        </div>
      </div>

      {/* ── SECTION 2 : PLANIFICATION ── */}
      <div className="p-4 bg-purple-50/50 dark:bg-purple-900/10 rounded-2xl border border-purple-100 dark:border-purple-900/30 space-y-4 transition-colors">
        <h4 className="text-[10px] font-black text-purple-500 uppercase tracking-widest flex items-center gap-1.5">
          <Calendar size={12} aria-hidden="true" /> Échéances
        </h4>
        
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="add-due-doc" className={labelClass}>Date limite</label>
            <div className="relative">
              <Calendar size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" aria-hidden="true" />
              <input
                id="add-due-doc"
                type="date"
                required
                value={formData.due || ''}
                onChange={e => setFormData({ ...formData, due: e.target.value })}
                className={inputIconClass('purple') + ' cursor-pointer'}
              />
            </div>
          </div>
          
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label htmlFor="add-cycle-doc" className="block text-[10px] font-black text-slate-500 dark:text-slate-400 uppercase tracking-widest">
                Répétition (Jours)
              </label>
              {/* Boutons de saisie rapide */}
              <div className="flex gap-1">
                {cyclePresets.map(p => (
                  <button
                    key={p.label}
                    type="button"
                    tabIndex={-1}
                    onClick={() => setFormData({ ...formData, cycle: p.days })}
                    className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-500 hover:text-purple-600 dark:hover:text-purple-400 hover:border-purple-300 dark:hover:border-purple-700 transition-colors shadow-sm"
                  >
                    {p.label}
                  </button>
                ))}
              </div>
            </div>
            <div className="relative">
              <RefreshCw size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" aria-hidden="true" />
              <input
                id="add-cycle-doc"
                type="number" min="1" max="3650"
                value={formData.cycle || ''}
                onChange={e => setFormData({ ...formData, cycle: e.target.value })}
                className={inputIconClass('purple')}
                placeholder="Ex: 30"
              />
            </div>
          </div>
        </div>
      </div>

      {/* ── SECTION 3 : NOTES ── */}
      <div>
        <label htmlFor="add-notes-doc" className={labelClass + " flex items-center gap-1.5"}>
          <AlignLeft size={12} aria-hidden="true" /> Notes & Références
        </label>
        <textarea
          id="add-notes-doc"
          rows={2}
          value={formData.notes || ''}
          onChange={e => setFormData({ ...formData, notes: e.target.value })}
          className={inputClass('purple') + ' resize-none'}
          placeholder="Ex: Numéro de contrat, identifiants, lien de paiement..."
        />
      </div>

    </div>
  );
};

export default DocumentFields;