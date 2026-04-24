import React, { useState, useEffect, useMemo } from 'react';
import {
  Plus, X, Trash2, Edit3, Users, Search, Calendar, AlertCircle, Trophy, XCircle,
  MessageSquare, Send, Heart, Info, History, RotateCcw,
} from 'lucide-react';
import { useLocalStorage } from '../../hooks/useLocalStorage';
import {
  isOverdue, formatDueDate, stageDurations, dealHealthScore, healthScoreCategory,
} from '../../lib/dealHelpers';

// Fallback si config.interactionTypes absent (profil legacy).
const FALLBACK_INTERACTION_TYPES = [
  { id: 'call', label: 'Appel', icon: MessageSquare },
  { id: 'note', label: 'Note',  icon: MessageSquare },
];

// Couleurs de pastille santé par catégorie.
const HEALTH_CLS = {
  good:   'bg-emerald-100 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800/50',
  warn:   'bg-amber-100 dark:bg-amber-900/30 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-800/50',
  danger: 'bg-rose-100 dark:bg-rose-900/30 text-rose-700 dark:text-rose-300 border-rose-200 dark:border-rose-800/50',
};

// Input réutilisable — classes dark mode intégrées.
const inputClass = "w-full p-3 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-sm font-bold text-slate-800 dark:text-slate-100 outline-none focus:bg-white dark:focus:bg-slate-900 focus:border-indigo-400 dark:focus:border-indigo-500 focus:ring-4 focus:ring-indigo-50 dark:focus:ring-indigo-900/30 transition-all placeholder:text-slate-400 dark:placeholder:text-slate-500";

const DealModal = ({
  isOpen, onClose, onSave, onDelete, onArchive, onUnarchive,
  onAddInteraction, onDeleteInteraction,
  config, dealToEdit, healthContext,
}) => {
  const interactionTypes = (config?.interactionTypes?.length > 0
    ? config.interactionTypes
    : FALLBACK_INTERACTION_TYPES);
  const defaultInteractionType = interactionTypes[0]?.id || 'note';

  const [formData,       setFormData]       = useState({});
  const [contactQuery,   setContactQuery]   = useState('');
  const [newInteraction, setNewInteraction] = useState({ note: '', type: defaultInteractionType });
  const [nameError,      setNameError]      = useState(false);
  const [activeTab,      setActiveTab]      = useState('infos'); // 'infos' | 'journal' | 'history'
  const [confirmDeleteInter, setConfirmDeleteInter] = useState(null);

  // Contacts Network pour le sélecteur
  const [contacts] = useLocalStorage('life_os_contacts_v2', []);
  const linkedContact = useMemo(
    () => contacts.find(c => c.id === formData.linkedContactId) || null,
    [contacts, formData.linkedContactId]
  );
  const contactSuggestions = useMemo(() => {
    const q = contactQuery.trim().toLowerCase();
    if (!q) return [];
    return contacts.filter(c => c.name?.toLowerCase().includes(q)).slice(0, 5);
  }, [contacts, contactQuery]);

  // Init form à l'ouverture
  useEffect(() => {
    if (!isOpen) return;
    setNameError(false);
    setContactQuery('');
    setActiveTab('infos');
    setConfirmDeleteInter(null);
    setNewInteraction({ note: '', type: defaultInteractionType });
    if (dealToEdit) {
      setFormData({ ...dealToEdit, tags: dealToEdit.tags ? dealToEdit.tags.join(', ') : '' });
    } else {
      setFormData({ name: '', location: '', price: '', tags: '', nextAction: '', dueDate: '', linkedContactId: null });
    }
  }, [isOpen]);

  // Escape pour fermer + Cmd/Ctrl+Enter pour valider
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
      if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
        e.preventDefault();
        const form = document.getElementById('deal-form');
        if (form) form.requestSubmit();
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  // Sync interactions depuis dealToEdit (source de vérité)
  useEffect(() => {
    if (!isOpen || !dealToEdit) return;
    setFormData(prev => ({ ...prev, interactions: dealToEdit.interactions || [] }));
  }, [isOpen, dealToEdit?.interactions]);

  if (!isOpen) return null;

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!formData.name?.trim()) {
      setNameError(true);
      setActiveTab('infos');
      return;
    }
    onSave(formData);
  };

  const handleChange = (fieldId, value) => {
    if (fieldId === 'name') setNameError(false);
    setFormData(prev => ({ ...prev, [fieldId]: value }));
  };

  const isEditing = !!dealToEdit;
  const isArchived = isEditing && dealToEdit.archived;

  // Score santé (uniquement si deal actif, pas archivé)
  const score = isEditing ? dealHealthScore(dealToEdit, healthContext) : null;
  const scoreCat = healthScoreCategory(score);

  // Labels métier
  const itemSingular = config?.itemSingular || 'fiche';
  const wonLabel  = config?.archiveLabels?.won  || 'Gagné';
  const lostLabel = config?.archiveLabels?.lost || 'Perdu';

  const interactionsCount = formData.interactions?.length || 0;
  const hasHistory = isEditing && formData.stageHistory?.length > 1;

  return (
    <div
      className="fixed inset-0 bg-slate-900/40 dark:bg-slate-950/70 backdrop-blur-sm z-50 flex items-center justify-center p-4 animate-in fade-in duration-200"
      onClick={onClose}
      translate="no"
      role="dialog"
      aria-modal="true"
    >
      <div
        className="bg-white dark:bg-slate-900 rounded-3xl w-full max-w-md shadow-2xl overflow-hidden flex flex-col max-h-[90vh] border border-slate-200 dark:border-slate-800 transition-colors"
        onClick={(e) => e.stopPropagation()}
      >

        {/* HEADER */}
        <div className="flex justify-between items-center p-6 border-b border-slate-100 dark:border-slate-800 shrink-0">
          <h3 className="font-black text-lg text-slate-900 dark:text-white flex items-center gap-2 min-w-0">
            {isEditing ? (
              <>
                <Edit3 size={20} className={`${config.colorTheme} shrink-0`} />
                <span className="truncate">Détails — {itemSingular}</span>
                {scoreCat && !isArchived && (
                  <span
                    title={`Santé : ${score}/100`}
                    className={`shrink-0 inline-flex items-center gap-1 text-[10px] font-black px-2 py-0.5 rounded-md border ${HEALTH_CLS[scoreCat]}`}
                  >
                    <Heart size={9} className="fill-current" /> {score}
                  </span>
                )}
              </>
            ) : (
              <>
                <Plus size={20} className={`${config.colorTheme} shrink-0`} />
                <span className="truncate">{config.actionBtn}</span>
              </>
            )}
          </h3>
          <button
            onClick={onClose}
            className="text-slate-400 dark:text-slate-500 hover:text-slate-700 dark:hover:text-slate-200 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 p-2 rounded-full transition-colors shrink-0 ml-2"
          >
            <X size={18} />
          </button>
        </div>

        {/* BANDEAU ARCHIVÉ — visible uniquement si deal archivé */}
        {isArchived && (
          <div className={`px-6 py-3 border-b transition-colors ${
            dealToEdit.archivedAs === 'won'
              ? 'bg-emerald-50 dark:bg-emerald-900/20 border-emerald-200 dark:border-emerald-800/50'
              : 'bg-rose-50 dark:bg-rose-900/20 border-rose-200 dark:border-rose-800/50'
          }`}>
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div className="flex items-center gap-2">
                {dealToEdit.archivedAs === 'won'
                  ? <Trophy size={14} className="text-emerald-600 dark:text-emerald-400" />
                  : <XCircle size={14} className="text-rose-600 dark:text-rose-400" />}
                <span className={`text-xs font-black uppercase tracking-wider ${
                  dealToEdit.archivedAs === 'won'
                    ? 'text-emerald-700 dark:text-emerald-300'
                    : 'text-rose-700 dark:text-rose-300'
                }`}>
                  {dealToEdit.archivedAs === 'won' ? wonLabel : lostLabel}
                </span>
                {dealToEdit.archivedAt && (
                  <span className={`text-[10px] font-medium ${
                    dealToEdit.archivedAs === 'won'
                      ? 'text-emerald-600/80 dark:text-emerald-400/70'
                      : 'text-rose-600/80 dark:text-rose-400/70'
                  }`}>
                    le {new Date(dealToEdit.archivedAt).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' })}
                  </span>
                )}
              </div>
              {onUnarchive && (
                <button
                  type="button"
                  onClick={() => onUnarchive(dealToEdit.id)}
                  className="inline-flex items-center gap-1 text-[10px] font-bold text-slate-500 dark:text-slate-400 hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors"
                >
                  <RotateCcw size={11} /> Réactiver
                </button>
              )}
            </div>
          </div>
        )}

        {/* TABS (uniquement en édition) */}
        {isEditing && (
          <div className="flex border-b border-slate-100 dark:border-slate-800 shrink-0 bg-slate-50/50 dark:bg-slate-950/30">
            {[
              { id: 'infos',   label: 'Infos',     icon: Info },
              { id: 'journal', label: `Journal${interactionsCount > 0 ? ` (${interactionsCount})` : ''}`, icon: MessageSquare },
              ...(hasHistory ? [{ id: 'history', label: 'Historique', icon: History }] : []),
            ].map(tab => {
              const Icon = tab.icon;
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex-1 flex items-center justify-center gap-1.5 px-3 py-2.5 text-xs font-bold transition-colors ${
                    active
                      ? 'text-indigo-600 dark:text-indigo-400 border-b-2 border-indigo-500 dark:border-indigo-400 -mb-px'
                      : 'text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 border-b-2 border-transparent'
                  }`}
                >
                  <Icon size={12} /> {tab.label}
                </button>
              );
            })}
          </div>
        )}

        {/* CORPS */}
        <div className="p-6 overflow-y-auto flex-1">

          {/* ── TAB INFOS (toujours en création, conditionnel en édition) ── */}
          {(!isEditing || activeTab === 'infos') && (
            <form id="deal-form" onSubmit={handleSubmit} className="space-y-4">

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5 uppercase tracking-wide">
                  {config.formLabels.name} *
                </label>
                <input
                  autoFocus={!isEditing}
                  type="text"
                  value={formData.name || ''}
                  onChange={(e) => handleChange('name', e.target.value)}
                  disabled={isArchived}
                  className={`${inputClass} ${nameError ? 'border-red-400 focus:border-red-400 ring-4 ring-red-50 dark:ring-red-900/30 bg-red-50/30 dark:bg-red-900/10' : ''} ${isArchived ? 'opacity-60 cursor-not-allowed' : ''}`}
                />
                {nameError && (
                  <p className="text-xs text-red-500 dark:text-red-400 font-bold mt-1">Ce champ est obligatoire.</p>
                )}
              </div>

              {/* Contact lié (pont Network) */}
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5 uppercase tracking-wide flex items-center gap-1">
                  <Users size={11} /> Contact lié (réseau)
                </label>
                {linkedContact ? (
                  <div className="flex items-center justify-between gap-2 p-3 bg-indigo-50 dark:bg-indigo-900/30 border border-indigo-200 dark:border-indigo-800/50 rounded-xl">
                    <div className="flex items-center gap-2 min-w-0">
                      <div className="w-7 h-7 rounded-full bg-indigo-500 text-white flex items-center justify-center text-xs font-black shrink-0">
                        {linkedContact.name?.[0]?.toUpperCase() || '?'}
                      </div>
                      <span className="text-sm font-bold text-indigo-900 dark:text-indigo-200 truncate">{linkedContact.name}</span>
                    </div>
                    {!isArchived && (
                      <button type="button"
                        onClick={() => handleChange('linkedContactId', null)}
                        title="Délier le contact"
                        className="p-1.5 text-indigo-400 dark:text-indigo-300 hover:text-indigo-700 dark:hover:text-indigo-100 hover:bg-indigo-100 dark:hover:bg-indigo-900/50 rounded-lg transition-colors shrink-0">
                        <X size={13} />
                      </button>
                    )}
                  </div>
                ) : !isArchived ? (
                  <div className="relative">
                    <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 dark:text-slate-500" />
                    <input
                      type="text"
                      value={contactQuery}
                      onChange={(e) => setContactQuery(e.target.value)}
                      placeholder="Rechercher un contact…"
                      className={`${inputClass} pl-9`}
                    />
                    {contactQuery && contactSuggestions.length > 0 && (
                      <div className="absolute z-10 left-0 right-0 top-full mt-1 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl shadow-lg overflow-hidden">
                        {contactSuggestions.map(c => (
                          <button key={c.id} type="button"
                            onClick={() => { handleChange('linkedContactId', c.id); setContactQuery(''); }}
                            className="w-full text-left px-3 py-2 hover:bg-indigo-50 dark:hover:bg-indigo-900/30 transition-colors flex items-center gap-2">
                            <div className="w-6 h-6 rounded-full bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-300 flex items-center justify-center text-xs font-black">
                              {c.name?.[0]?.toUpperCase() || '?'}
                            </div>
                            <span className="text-sm font-bold text-slate-700 dark:text-slate-200">{c.name}</span>
                          </button>
                        ))}
                      </div>
                    )}
                    {contactQuery && contactSuggestions.length === 0 && (
                      <p className="text-[10px] text-slate-400 dark:text-slate-500 italic mt-1 ml-1">Aucun contact trouvé. Ajoute-le d'abord dans Network.</p>
                    )}
                  </div>
                ) : (
                  <p className="text-xs text-slate-400 dark:text-slate-500 italic">Aucun contact lié.</p>
                )}
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5 uppercase tracking-wide">{config.formLabels.location}</label>
                  <input type="text" value={formData.location || ''} onChange={(e) => handleChange('location', e.target.value)} disabled={isArchived} className={`${inputClass} ${isArchived ? 'opacity-60 cursor-not-allowed' : ''}`} />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5 uppercase tracking-wide">{config.formLabels.price}</label>
                  <input type="text" value={formData.price || ''} onChange={(e) => handleChange('price', e.target.value)} disabled={isArchived} className={`${inputClass} ${isArchived ? 'opacity-60 cursor-not-allowed' : ''}`} />
                </div>
              </div>

              {/* Champs métier */}
              {config.customFields && config.customFields.length > 0 && (
                <div className="grid grid-cols-2 gap-4 pt-4 mt-2 border-t border-slate-100 dark:border-slate-800">
                  {config.customFields.map(field => (
                    <div key={field.id} className={field.type === 'url' ? 'col-span-2' : ''}>
                      <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5 uppercase tracking-wide">{field.label}</label>
                      {field.type === 'select' ? (
                        <select
                          value={formData[field.id] || ''}
                          onChange={(e) => handleChange(field.id, e.target.value)}
                          disabled={isArchived}
                          className={`${inputClass} cursor-pointer ${isArchived ? 'opacity-60 cursor-not-allowed' : ''}`}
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
                          disabled={isArchived}
                          className={`${inputClass} ${isArchived ? 'opacity-60 cursor-not-allowed' : ''}`}
                        />
                      )}
                    </div>
                  ))}
                </div>
              )}

              {/* Tags */}
              <div className="pt-4 mt-2 border-t border-slate-100 dark:border-slate-800">
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5 uppercase tracking-wide">Tags (séparés par virgule)</label>
                <input
                  type="text"
                  value={formData.tags || ''}
                  onChange={(e) => handleChange('tags', e.target.value)}
                  placeholder="Ex: Urgent, VIP..."
                  disabled={isArchived}
                  className={`${inputClass} ${isArchived ? 'opacity-60 cursor-not-allowed' : ''}`}
                />
              </div>

              {/* Next action + dueDate */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5 uppercase tracking-wide">Prochaine action</label>
                  <input
                    type="text"
                    value={formData.nextAction || ''}
                    onChange={(e) => handleChange('nextAction', e.target.value)}
                    placeholder={config.nextActionPlaceholder || 'Ex: Relancer...'}
                    disabled={isArchived}
                    className={`${inputClass} ${isArchived ? 'opacity-60 cursor-not-allowed' : ''}`}
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5 uppercase tracking-wide flex items-center gap-1">
                    <Calendar size={11} /> Échéance
                  </label>
                  <input
                    type="date"
                    value={formData.dueDate || ''}
                    onChange={(e) => handleChange('dueDate', e.target.value)}
                    disabled={isArchived}
                    className={`${inputClass} ${isArchived ? 'opacity-60 cursor-not-allowed' : ''}`}
                  />
                  {formData.dueDate && isOverdue(formData.dueDate) && !isArchived && (
                    <p className="text-[10px] text-red-500 dark:text-red-400 font-bold mt-1 flex items-center gap-1">
                      <AlertCircle size={10} /> En retard — {formatDueDate(formData.dueDate)}
                    </p>
                  )}
                </div>
              </div>
            </form>
          )}

          {/* ── TAB JOURNAL ── */}
          {isEditing && activeTab === 'journal' && (
            <div>
              {/* Ajout rapide (masqué si archivé) */}
              {!isArchived && (
                <div className="space-y-2 mb-4">
                  <div className="flex gap-1.5 flex-wrap">
                    {interactionTypes.map(t => {
                      const Icon = t.icon;
                      const isActive = newInteraction.type === t.id;
                      return (
                        <button key={t.id} type="button"
                          onClick={() => setNewInteraction(prev => ({ ...prev, type: t.id }))}
                          title={t.label}
                          className={`flex items-center gap-1 px-2 py-1.5 rounded-lg border text-[10px] font-bold transition-colors cursor-pointer ${
                            isActive
                              ? 'bg-indigo-500 text-white border-indigo-500'
                              : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-indigo-300 dark:hover:border-indigo-700'
                          }`}>
                          <Icon size={11} /> {t.label}
                        </button>
                      );
                    })}
                  </div>
                  <div className="flex gap-2">
                    <input type="text"
                      value={newInteraction.note}
                      onChange={(e) => setNewInteraction(prev => ({ ...prev, note: e.target.value }))}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' && newInteraction.note.trim() && onAddInteraction) {
                          e.preventDefault();
                          onAddInteraction(dealToEdit.id, newInteraction);
                          setNewInteraction({ note: '', type: newInteraction.type });
                        }
                      }}
                      placeholder="Note rapide… (Entrée pour valider)"
                      className={`${inputClass} flex-1`}
                    />
                    <button type="button"
                      onClick={() => {
                        if (!newInteraction.note.trim() || !onAddInteraction) return;
                        onAddInteraction(dealToEdit.id, newInteraction);
                        setNewInteraction({ note: '', type: newInteraction.type });
                      }}
                      disabled={!newInteraction.note.trim()}
                      className="px-3 bg-indigo-500 hover:bg-indigo-600 text-white rounded-xl disabled:opacity-40 disabled:cursor-not-allowed transition-colors">
                      <Send size={13} />
                    </button>
                  </div>
                </div>
              )}

              {/* Timeline — scroll large */}
              {formData.interactions && formData.interactions.length > 0 ? (
                <div className="space-y-1.5 max-h-[50vh] overflow-y-auto">
                  {formData.interactions.map(i => {
                    const typeMeta = interactionTypes.find(t => t.id === i.type)
                      || { id: i.type, label: i.type || 'Note', icon: MessageSquare };
                    const Icon = typeMeta.icon;
                    const dateStr = new Date(i.date).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
                    const isConfirming = confirmDeleteInter === i.id;
                    return (
                      <div key={i.id} className="flex gap-2 p-2 bg-slate-50 dark:bg-slate-800/50 rounded-lg border border-slate-100 dark:border-slate-700/50 group">
                        <div className="p-1 bg-white dark:bg-slate-700 rounded shrink-0 h-fit">
                          <Icon size={11} className="text-slate-500 dark:text-slate-300" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-xs text-slate-700 dark:text-slate-200">{i.note}</p>
                          <p className="text-[9px] text-slate-400 dark:text-slate-500 mt-0.5">
                            <span className="font-bold">{typeMeta.label}</span> · {dateStr}
                          </p>
                        </div>
                        {onDeleteInteraction && !isArchived && (
                          isConfirming ? (
                            <div className="flex gap-1 items-center shrink-0">
                              <button
                                type="button"
                                onClick={() => { onDeleteInteraction(dealToEdit.id, i.id); setConfirmDeleteInter(null); }}
                                className="text-[9px] font-bold text-red-600 dark:text-red-400 hover:underline"
                              >OK</button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteInter(null)}
                                className="text-[9px] text-slate-400 dark:text-slate-500 hover:underline"
                              >Annuler</button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteInter(i.id)}
                              title="Supprimer cette interaction"
                              className="opacity-0 group-hover:opacity-100 p-1 text-slate-300 dark:text-slate-600 hover:text-red-500 dark:hover:text-red-400 transition-all shrink-0"
                            >
                              <Trash2 size={11} />
                            </button>
                          )
                        )}
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="text-center py-8 text-slate-400 dark:text-slate-500">
                  <MessageSquare size={24} className="mx-auto mb-2 opacity-40" />
                  <p className="text-xs font-bold">Aucune interaction enregistrée</p>
                  {!isArchived && <p className="text-[10px] mt-1">Ajoutez-en une ci-dessus pour tracer vos échanges.</p>}
                </div>
              )}
            </div>
          )}

          {/* ── TAB HISTORIQUE ── */}
          {isEditing && activeTab === 'history' && hasHistory && (() => {
            const durations = stageDurations(dealToEdit);
            const dayMs = 24 * 60 * 60 * 1000;
            return (
              <div>
                <p className="text-[10px] font-black uppercase tracking-wider text-slate-400 dark:text-slate-500 mb-3">Parcours dans le pipeline</p>
                <div className="space-y-2">
                  {formData.stageHistory.map((h, idx) => {
                    const colLabel = config.cols?.[{col1:0, col2:1, col3:2}[h.stage]] || h.stage;
                    const timeInStage = durations[h.stage] || 0;
                    const days = Math.round(timeInStage / dayMs);
                    const isCurrent = idx === formData.stageHistory.length - 1;
                    return (
                      <div key={idx} className={`flex items-center justify-between p-2 rounded-lg border transition-colors ${
                        isCurrent
                          ? 'bg-indigo-50 dark:bg-indigo-900/30 border-indigo-200 dark:border-indigo-800/50'
                          : 'bg-slate-50 dark:bg-slate-800/50 border-slate-200 dark:border-slate-700/50'
                      }`}>
                        <div className="min-w-0">
                          <p className={`text-xs font-bold truncate ${isCurrent ? 'text-indigo-700 dark:text-indigo-300' : 'text-slate-700 dark:text-slate-200'}`}>
                            {colLabel}
                          </p>
                          <p className="text-[10px] text-slate-500 dark:text-slate-400">
                            Entré le {new Date(h.enteredAt).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' })}
                          </p>
                        </div>
                        <span className={`text-[10px] font-bold shrink-0 ml-2 ${isCurrent ? 'text-indigo-600 dark:text-indigo-400' : 'text-slate-400 dark:text-slate-500'}`}>
                          {isCurrent ? `${days}j en cours` : `${days}j`}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })()}

        </div>

        {/* FOOTER — actions */}
        <div className="p-4 border-t border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/40 shrink-0 flex items-center rounded-b-3xl flex-wrap gap-3 justify-between">
          {/* Zone gauche : actions destructives, toujours isolées */}
          <div className="flex items-center gap-1">
            {isEditing && (
              <button
                type="button"
                onClick={() => onDelete(dealToEdit.id)}
                title="Supprimer définitivement"
                className="flex items-center gap-1.5 px-3 py-2 text-xs font-bold text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-xl transition-colors"
              >
                <Trash2 size={14} /> Supprimer
              </button>
            )}
          </div>

          {/* Zone droite : annuler / archive / enregistrer */}
          <div className="flex gap-2 items-center flex-wrap">
            {isEditing && onArchive && !isArchived && (
              <>
                <button
                  type="button"
                  onClick={() => onArchive(dealToEdit.id, 'won')}
                  title={`Clôturer comme ${wonLabel.toLowerCase()}`}
                  className="flex items-center gap-1.5 px-3 py-2 text-xs font-bold text-emerald-600 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-900/20 rounded-xl transition-colors"
                >
                  <Trophy size={14} /> {wonLabel}
                </button>
                <button
                  type="button"
                  onClick={() => onArchive(dealToEdit.id, 'lost')}
                  title={`Clôturer comme ${lostLabel.toLowerCase()}`}
                  className="flex items-center gap-1.5 px-3 py-2 text-xs font-bold text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition-colors"
                >
                  <XCircle size={14} /> {lostLabel}
                </button>
                <div className="w-px h-6 bg-slate-200 dark:bg-slate-700 mx-1" />
              </>
            )}
            <button type="button" onClick={onClose} className="px-4 py-2 text-sm font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-800 rounded-xl transition-colors">
              {isArchived ? 'Fermer' : 'Annuler'}
            </button>
            {!isArchived && (
              <button
                type="submit"
                form="deal-form"
                title="Raccourci : ⌘/Ctrl+Entrée"
                className={`px-5 py-2 ${config.bgButton} text-white text-sm font-bold rounded-xl transition-all active:scale-95`}
              >
                {isEditing ? 'Enregistrer' : 'Créer'}
              </button>
            )}
          </div>
        </div>

      </div>
    </div>
  );
};

export default DealModal;
