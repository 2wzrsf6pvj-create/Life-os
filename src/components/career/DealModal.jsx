import React, { useState, useEffect } from 'react';
import { Plus, X, Trash2, Edit3 } from 'lucide-react';

const DealModal = ({ isOpen, onClose, onSave, onDelete, config, dealToEdit }) => {
  const [formData, setFormData] = useState({});

  // Fix #5 : État pour afficher les erreurs de validation
  const [nameError, setNameError] = useState(false);

  // Fix #1 : useEffect déclenché uniquement à l'ouverture
  useEffect(() => {
    if (!isOpen) return;
    setNameError(false);
    if (dealToEdit) {
      setFormData({ ...dealToEdit, tags: dealToEdit.tags ? dealToEdit.tags.join(', ') : '' });
    } else {
      setFormData({ name: '', location: '', price: '', tags: '', nextAction: '' });
    }
  }, [isOpen]);

  // Fix #2 : Fermeture avec la touche Escape
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e) => { if (e.key === 'Escape') onClose(); };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleSubmit = (e) => {
    e.preventDefault();
    // Fix #5 : Feedback visuel si le champ nom est vide
    if (!formData.name?.trim()) {
      setNameError(true);
      return;
    }
    onSave(formData);
  };

  const handleChange = (fieldId, value) => {
    if (fieldId === 'name') setNameError(false);
    setFormData(prev => ({ ...prev, [fieldId]: value }));
  };

  const isEditing = !!dealToEdit;

  const inputClass = "w-full p-3 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold outline-none focus:bg-white focus:border-indigo-400 focus:ring-4 focus:ring-indigo-50 transition-all";

  return (
    // Fix #3 : Clic sur l'overlay ferme la modale
    <div
      className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-50 flex items-center justify-center p-4 animate-in fade-in duration-200"
      onClick={onClose}
      translate="no"
    >
      {/* stopPropagation pour ne pas fermer en cliquant dans la modale */}
      <div
        className="bg-white rounded-3xl w-full max-w-md shadow-2xl overflow-hidden flex flex-col max-h-[90vh]"
        onClick={(e) => e.stopPropagation()}
      >

        {/* HEADER MODALE */}
        <div className="flex justify-between items-center p-6 border-b border-slate-100 shrink-0">
          <h3 className="font-black text-lg text-slate-900 flex items-center gap-2">
            {isEditing ? (
              <><Edit3 size={20} className={config.colorTheme} /> Détails de la carte</>
            ) : (
              <><Plus size={20} className={config.colorTheme} /> {config.actionBtn}</>
            )}
          </h3>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-700 bg-slate-50 hover:bg-slate-100 p-2 rounded-full transition-colors">
            <X size={18} />
          </button>
        </div>

        {/* CORPS DU FORMULAIRE */}
        <div className="p-6 overflow-y-auto">
          <form id="deal-form" onSubmit={handleSubmit} className="space-y-4">

            {/* --- CHAMPS STANDARDS --- */}
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5 uppercase tracking-wide">
                {config.formLabels.name} *
              </label>
              <input
                autoFocus={!isEditing}
                type="text"
                value={formData.name || ''}
                onChange={(e) => handleChange('name', e.target.value)}
                className={`${inputClass} ${nameError ? 'border-red-400 focus:border-red-400 ring-4 ring-red-50 bg-red-50/30' : ''}`}
              />
              {/* Fix #5 : Message d'erreur visible */}
              {nameError && (
                <p className="text-xs text-red-500 font-bold mt-1">Ce champ est obligatoire.</p>
              )}
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5 uppercase tracking-wide">{config.formLabels.location}</label>
                <input type="text" value={formData.location || ''} onChange={(e) => handleChange('location', e.target.value)} className={inputClass} />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5 uppercase tracking-wide">{config.formLabels.price}</label>
                <input type="text" value={formData.price || ''} onChange={(e) => handleChange('price', e.target.value)} className={inputClass} />
              </div>
            </div>

            {/* --- CHAMPS DYNAMIQUES DU MÉTIER --- */}
            {config.customFields && config.customFields.length > 0 && (
              <div className="grid grid-cols-2 gap-4 pt-4 mt-2 border-t border-slate-100">
                {config.customFields.map(field => (
                  <div key={field.id} className={field.type === 'url' ? 'col-span-2' : ''}>
                    <label className="block text-xs font-bold text-slate-700 mb-1.5 uppercase tracking-wide">{field.label}</label>

                    {field.type === 'select' ? (
                      <select
                        value={formData[field.id] || ''}
                        onChange={(e) => handleChange(field.id, e.target.value)}
                        className={`${inputClass} cursor-pointer`}
                      >
                        <option value="">Sélectionner...</option>
                        {field.options.map(opt => <option key={opt} value={opt}>{opt}</option>)}
                      </select>
                    ) : (
                      <input
                        type={field.type}
                        placeholder={field.placeholder || ''}
                        value={formData[field.id] || ''}
                        onChange={(e) => handleChange(field.id, e.target.value)}
                        className={inputClass}
                      />
                    )}
                  </div>
                ))}
              </div>
            )}

            {/* --- TAGS & NEXT ACTION --- */}
            <div className="pt-4 mt-2 border-t border-slate-100">
              <label className="block text-xs font-bold text-slate-700 mb-1.5 uppercase tracking-wide">Tags (séparés par virgule)</label>
              <input
                type="text"
                value={formData.tags || ''}
                onChange={(e) => handleChange('tags', e.target.value)}
                placeholder="Ex: Urgent, VIP..."
                className={inputClass}
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5 uppercase tracking-wide">Prochaine action</label>
              <input
                type="text"
                value={formData.nextAction || ''}
                onChange={(e) => handleChange('nextAction', e.target.value)}
                placeholder="Ex: Rappeler demain..."
                className={inputClass}
              />
            </div>

          </form>
        </div>

        {/* FOOTER MODALE (Boutons) */}
        {/* Fix #4 : justify-end quand pas de bouton Supprimer, justify-between sinon */}
        <div className={`p-6 border-t border-slate-100 bg-slate-50/50 shrink-0 flex items-center rounded-b-3xl ${isEditing ? 'justify-between' : 'justify-end'}`}>
          {isEditing && (
            <button
              type="button"
              onClick={() => onDelete(dealToEdit.id)}
              className="flex items-center gap-2 px-4 py-2 text-xs font-bold text-red-600 hover:bg-red-50 rounded-xl transition-colors"
            >
              <Trash2 size={16} /> Supprimer
            </button>
          )}

          <div className="flex gap-3">
            <button type="button" onClick={onClose} className="px-5 py-2.5 text-sm font-bold text-slate-600 hover:bg-slate-200 rounded-xl transition-colors">
              Annuler
            </button>
            <button type="submit" form="deal-form" className={`px-6 py-2.5 ${config.bgButton} text-white text-sm font-bold rounded-xl transition-all shadow-md active:scale-95`}>
              {isEditing ? 'Enregistrer' : 'Créer'}
            </button>
          </div>
        </div>

      </div>
    </div>
  );
};

export default DealModal;