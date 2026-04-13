import React, { useState } from 'react';
import { ICONS } from '../../utils/icons';

const { X, UserPlus, ChevronDown, ChevronUp, MapPin, Users, Link: LinkIcon, Info, AlertCircle } = ICONS;

// Validation email légère
const isValidEmail = (email) => !email || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

const AddContactModal = ({ isOpen, onClose, onAdd, theme }) => {
  const defaultValues = {
    name: '', role: '', phone: '', email: '', notes: '', frequency: 30,
    location: '', source: '', entourage: '', socialUrl: '',
  };

  const [formData,     setFormData]     = useState(defaultValues);
  const [tagsInput,    setTagsInput]    = useState('');
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [emailError,   setEmailError]   = useState('');

  if (!isOpen) return null;

  const isPerso = theme?.label?.toLowerCase() === 'clan' || theme?.label?.toLowerCase() === 'famille';

  const roleLabel       = isPerso ? 'Lien / Relation'          : 'Rôle / Entreprise';
  const rolePlaceholder = isPerso ? "Ex: Ami d'enfance..."      : 'Ex: Gérant du café X...';
  const notesLabel      = isPerso ? 'Nouvelles & Sujets'        : 'Enjeux & Contexte Pro';
  const locationLabel   = isPerso ? 'Lieu de vie / Ville'       : 'Secteur / Emplacement';
  const sourceLabel     = isPerso ? "Comment on s'est connu ?"  : 'Source (Recommandation...)';
  const entourageLabel  = isPerso ? 'Conjoint(e), Enfants...'   : 'Associé(e), Équipe...';
  const socialLabel     = isPerso ? 'Instagram / Réseaux'       : 'Profil LinkedIn / Site Web';

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!formData.name.trim()) return;

    // Bug fix : validation email avant soumission
    if (formData.email && !isValidEmail(formData.email)) {
      setEmailError('Adresse email invalide');
      return;
    }

    const finalTags = tagsInput.split(',').map(t => t.trim()).filter(Boolean);
    onAdd({ ...formData, tags: finalTags });
    setFormData(defaultValues);
    setTagsInput('');
    setShowAdvanced(false);
    setEmailError('');
  };

  const handleClose = () => {
    setFormData(defaultValues);
    setTagsInput('');
    setShowAdvanced(false);
    setEmailError('');
    onClose();
  };

  const inputCls = 'w-full p-2.5 bg-slate-50 dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 text-sm font-medium text-slate-900 dark:text-slate-100 outline-none focus:bg-white dark:focus:bg-slate-900 focus:ring-2 focus:ring-indigo-100 dark:focus:ring-indigo-900/40 focus:border-indigo-400 transition-all placeholder:text-slate-400 dark:placeholder:text-slate-500';
  const inputErrCls = inputCls.replace('border-slate-200 dark:border-slate-700', 'border-red-300 dark:border-red-500').replace('bg-slate-50 dark:bg-slate-800', 'bg-red-50 dark:bg-red-900/10');

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm animate-in fade-in overflow-y-auto"
      onClick={handleClose}
    >
      <div
        className="bg-white dark:bg-slate-900 w-full max-w-md rounded-3xl shadow-2xl overflow-hidden my-auto border border-slate-200 dark:border-slate-800"
        onClick={e => e.stopPropagation()}
      >
        {/* Header */}
        <div className={`p-6 ${theme.bg} border-b ${theme.border} flex justify-between items-center`}>
          <div className="flex items-center gap-3">
            <div className={`w-10 h-10 rounded-xl bg-white flex items-center justify-center shadow-sm ${theme.color}`}>
              <UserPlus size={20} aria-hidden="true" />
            </div>
            <div>
              <h3 className="font-black text-slate-900 text-lg">Nouveau Contact</h3>
              <p className={`text-xs font-bold ${theme.color}`}>Catégorie : {theme.label}</p>
            </div>
          </div>
          <button type="button" onClick={handleClose} aria-label="Fermer"
            className="p-2 bg-white/50 hover:bg-white rounded-full text-slate-500 transition-colors cursor-pointer">
            <X size={20} aria-hidden="true" />
          </button>
        </div>

        {/* Formulaire */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4 max-h-[70vh] overflow-y-auto" style={{ scrollbarWidth: 'thin' }}>

          <div className="grid grid-cols-2 gap-4">
            {/* Nom */}
            <div className="col-span-2">
              <label htmlFor="contact-name" className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1 block">Nom *</label>
              <input id="contact-name" type="text" required autoFocus
                className={`${inputCls} font-bold`}
                value={formData.name}
                onChange={e => setFormData({ ...formData, name: e.target.value })}
                placeholder="Ex: Jean Dupont" />
            </div>

            {/* Rôle */}
            <div className="col-span-2">
              <label htmlFor="contact-role" className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1 block">{roleLabel}</label>
              <input id="contact-role" type="text" className={inputCls}
                value={formData.role}
                onChange={e => setFormData({ ...formData, role: e.target.value })}
                placeholder={rolePlaceholder} />
            </div>

            {/* Téléphone */}
            <div>
              <label htmlFor="contact-phone" className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1 block">Téléphone</label>
              <input id="contact-phone" type="tel" className={inputCls}
                value={formData.phone}
                onChange={e => setFormData({ ...formData, phone: e.target.value })} />
            </div>

            {/* Email + validation */}
            <div>
              <label htmlFor="contact-email" className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1 block">Email</label>
              <input id="contact-email" type="email"
                className={emailError ? inputErrCls : inputCls}
                value={formData.email}
                onChange={e => {
                  setFormData({ ...formData, email: e.target.value });
                  setEmailError('');
                }} />
              {emailError && (
                <div className="flex items-center gap-1.5 mt-1 animate-in fade-in duration-150">
                  <AlertCircle size={11} className="text-red-500 shrink-0" aria-hidden="true" />
                  <p className="text-[10px] font-black text-red-500 uppercase tracking-wide">{emailError}</p>
                </div>
              )}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4 pt-2 border-t border-slate-100 dark:border-slate-800">
            <div>
              <label htmlFor="contact-freq" className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1 block">Obj. Fréquence</label>
              <div className="flex items-center gap-2 bg-slate-50 dark:bg-slate-800 p-2 rounded-xl border border-slate-200 dark:border-slate-700 focus-within:bg-white dark:focus-within:bg-slate-900 focus-within:ring-2 focus-within:ring-indigo-100 focus-within:border-indigo-400 transition-all">
                <input id="contact-freq" type="number" min="1"
                  className="w-full bg-transparent outline-none text-sm font-black pl-2 text-slate-900 dark:text-slate-100"
                  value={formData.frequency}
                  onChange={e => setFormData({ ...formData, frequency: Math.max(1, parseInt(e.target.value) || 30) })} />
                <span className="text-xs text-slate-400 pr-2">Jours</span>
              </div>
            </div>
            <div>
              <label htmlFor="contact-tags" className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1 block"># Tags</label>
              <input id="contact-tags" type="text" className={inputCls}
                value={tagsInput}
                onChange={e => setTagsInput(e.target.value)}
                placeholder="paris, VIP..." />
            </div>
          </div>

          {/* Détails avancés */}
          <div className="pt-2">
            <button type="button" onClick={() => setShowAdvanced(!showAdvanced)}
              className="w-full flex items-center justify-between p-3 bg-slate-100/50 dark:bg-slate-800/50 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl text-xs font-bold text-slate-500 transition-colors cursor-pointer">
              <span>Détails Avancés (Localisation, Source...)</span>
              {showAdvanced
                ? <ChevronUp size={16} aria-hidden="true" />
                : <ChevronDown size={16} aria-hidden="true" />
              }
            </button>
          </div>

          {showAdvanced && (
            <div className="grid grid-cols-2 gap-4 animate-in fade-in slide-in-from-top-2 duration-200">
              {[
                { label: locationLabel,  icon: MapPin,   key: 'location',  placeholder: 'Ex: Paris 15e...' },
                { label: sourceLabel,    icon: Info,     key: 'source',    placeholder: 'Ex: Soirée réseau...' },
                { label: entourageLabel, icon: Users,    key: 'entourage', placeholder: 'Noms...' },
                { label: socialLabel,    icon: LinkIcon, key: 'socialUrl', placeholder: 'https://...' },
              ].map(({ label, icon: Icon, key, placeholder }) => (
                <div key={key}>
                  <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1 flex items-center gap-1">
                    <Icon size={10} aria-hidden="true" /> {label}
                  </label>
                  <input type="text" className={inputCls}
                    value={formData[key]}
                    onChange={e => setFormData({ ...formData, [key]: e.target.value })}
                    placeholder={placeholder} />
                </div>
              ))}
            </div>
          )}

          {/* Notes */}
          <div>
            <label htmlFor="contact-notes" className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1 block">{notesLabel}</label>
            <textarea id="contact-notes" rows={3}
              className="w-full p-3 bg-slate-50 dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-slate-100 h-20 resize-none outline-none focus:bg-white dark:focus:bg-slate-900 focus:ring-2 focus:ring-indigo-100 focus:border-indigo-400 transition-all placeholder:text-slate-400 dark:placeholder:text-slate-500"
              value={formData.notes}
              onChange={e => setFormData({ ...formData, notes: e.target.value })} />
          </div>

          {/* Actions */}
          <div className="pt-2 flex gap-3 border-t border-slate-100 dark:border-slate-800 mt-4">
            <button type="button" onClick={handleClose}
              className="flex-1 py-3 bg-slate-50 dark:bg-slate-800 text-slate-500 dark:text-slate-400 font-bold text-sm rounded-xl hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors cursor-pointer">
              Annuler
            </button>
            <button type="submit" disabled={!formData.name.trim()}
              className={`flex-1 py-3 font-bold text-sm rounded-xl transition-all ${
                formData.name.trim()
                  ? 'bg-indigo-600 text-white shadow-md shadow-indigo-200 hover:bg-indigo-700 active:scale-95 cursor-pointer'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-400 cursor-not-allowed'
              }`}>
              Ajouter
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default AddContactModal;