import React, { useState, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { ICONS } from '../../utils/icons';
import { getHealthScore, getHealthColor, getDaysSince, THEMES } from '../../lib/networkUtils';
import { SubTaskProgress } from '../shared/SubTaskList';
import { useLocalStorage } from '../../hooks/useLocalStorage';
import { dealsLinkedToContact } from '../../lib/careerNetworkBridge';

const {
  X, Phone, Mail, Edit3, Trash2, Check, CheckCircle2,
  AlertTriangle, MessageSquare, Calendar,
  MapPin, Info, Users, ExternalLink, Plus, ChevronDown,
} = ICONS;

// ─────────────────────────────────────────────────────────────────────────────
// HELPERS
// ─────────────────────────────────────────────────────────────────────────────
const genId = () => `task_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;

const CAT_STYLES = {
  'Logistique': 'bg-amber-50 dark:bg-amber-900/20 text-amber-600 dark:text-amber-400 border-amber-200 dark:border-amber-700/50',
  'Santé'     : 'bg-rose-50 dark:bg-rose-900/20 text-rose-600 dark:text-rose-400 border-rose-200 dark:border-rose-700/50',
  'Finance'   : 'bg-green-50 dark:bg-green-900/20 text-green-600 dark:text-green-400 border-green-200 dark:border-green-700/50',
  'Famille'   : 'bg-pink-50 dark:bg-pink-900/20 text-pink-600 dark:text-pink-400 border-pink-200 dark:border-pink-700/50',
  'Travail'   : 'bg-blue-50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400 border-blue-200 dark:border-blue-700/50',
  'Bien-être' : 'bg-teal-50 dark:bg-teal-900/20 text-teal-600 dark:text-teal-400 border-teal-200 dark:border-teal-700/50',
};
const CATS = Object.keys(CAT_STYLES);

// ─────────────────────────────────────────────────────────────────────────────
// MINI FORMULAIRE AJOUT TÂCHE
// ─────────────────────────────────────────────────────────────────────────────
const AddTaskInline = ({ contact, onClose, onAdded }) => {
  const [title,    setTitle]    = useState('');
  const [category, setCategory] = useState('Logistique');
  const [due,      setDue]      = useState('');
  const [saving,   setSaving]   = useState(false);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!title.trim()) return;
    setSaving(true);

    const newTask = {
      id              : genId(),
      title           : title.trim(),
      task            : title.trim(),
      category,
      deadline        : due || null,
      due             : due || null,
      linkedContactId : contact.id,
      linkedContactName: contact.name,
      notes           : '',
      status          : 'actif',
      subTasks        : [],
      createdAt       : new Date().toISOString(),
    };

    try {
      const existing = JSON.parse(localStorage.getItem('life_os_admin_v1') || '[]');
      localStorage.setItem('life_os_admin_v1', JSON.stringify([...existing, newTask]));
      // Notifie les autres composants (Operations, LogisticsFocus...)
      window.dispatchEvent(new StorageEvent('storage', { key: 'life_os_admin_v1' }));
    } catch (err) {
      console.error('AddTaskInline:', err);
    }

    onAdded(newTask);
    setSaving(false);
  };

  const inputCls = 'w-full p-2.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-sm font-medium text-slate-900 dark:text-slate-100 outline-none focus:ring-2 focus:ring-indigo-100 dark:focus:ring-indigo-900/40 focus:border-indigo-400 transition-all placeholder:text-slate-400 dark:placeholder:text-slate-500';

  return (
    <form
      onSubmit={handleSubmit}
      className="mt-3 p-4 bg-white dark:bg-slate-900 border border-indigo-200 dark:border-indigo-800/50 rounded-2xl space-y-3 animate-in fade-in slide-in-from-top-2 duration-200 shadow-sm"
      onClick={e => e.stopPropagation()}
    >
      <p className="text-[10px] font-black text-indigo-600 dark:text-indigo-400 uppercase tracking-widest flex items-center gap-1.5">
        <Plus size={11} aria-hidden="true" />
        Nouvelle tâche pour {contact.name}
      </p>

      {/* Titre */}
      <div>
        <label htmlFor="inline-task-title" className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1 block">
          Tâche *
        </label>
        <input
          id="inline-task-title"
          type="text"
          autoFocus
          required
          placeholder="Ex: Rappeler pour devis, Préparer contrat..."
          value={title}
          onChange={e => setTitle(e.target.value)}
          className={inputCls}
        />
      </div>

      {/* Catégorie + Date sur la même ligne */}
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label htmlFor="inline-task-cat" className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1 block">
            Catégorie
          </label>
          <div className="relative">
            <select
              id="inline-task-cat"
              value={category}
              onChange={e => setCategory(e.target.value)}
              className={`${inputCls} appearance-none pr-7 cursor-pointer`}
            >
              {CATS.map(cat => (
                <option key={cat} value={cat}>{cat}</option>
              ))}
            </select>
            <div className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 dark:text-slate-500" aria-hidden="true">
              <svg width="11" height="11" viewBox="0 0 12 12" fill="none">
                <path d="M2 4l4 4 4-4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
              </svg>
            </div>
          </div>
        </div>

        <div>
          <label htmlFor="inline-task-due" className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1 block">
            Date limite
          </label>
          <input
            id="inline-task-due"
            type="date"
            value={due}
            onChange={e => setDue(e.target.value)}
            className={`${inputCls} cursor-pointer`}
          />
        </div>
      </div>

      {/* Badge catégorie préview */}
      {category && (
        <div className="flex items-center gap-1.5">
          <span className={`text-[9px] font-black px-2 py-1 rounded-lg border ${CAT_STYLES[category] ?? ''}`}>
            {category}
          </span>
          <span className="text-[10px] text-slate-400 dark:text-slate-500">
            · Lié à {contact.name}
          </span>
        </div>
      )}

      {/* Actions */}
      <div className="flex gap-2 pt-1">
        <button
          type="button"
          onClick={onClose}
          className="flex-1 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-500 dark:text-slate-400 text-xs font-bold hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
        >
          Annuler
        </button>
        <button
          type="submit"
          disabled={!title.trim() || saving}
          className="flex-1 py-2.5 rounded-xl bg-indigo-600 text-white text-xs font-bold hover:bg-indigo-700 shadow-md shadow-indigo-200 dark:shadow-none disabled:opacity-50 disabled:cursor-not-allowed active:scale-95 transition-all cursor-pointer flex items-center justify-center gap-1.5"
        >
          <Check size={13} strokeWidth={2.5} aria-hidden="true" />
          Créer la tâche
        </button>
      </div>
    </form>
  );
};

// ─────────────────────────────────────────────────────────────────────────────
// TÂCHES LIÉES
// ─────────────────────────────────────────────────────────────────────────────
// Section : deals Career liés à ce contact (reverse lookup via linkedContactId)
const LinkedDeals = ({ contact }) => {
  const [deals] = useLocalStorage('life_os_deals_v1', []);
  const linkedDeals = useMemo(
    () => dealsLinkedToContact(contact?.id, deals),
    [contact?.id, deals],
  );

  if (linkedDeals.length === 0) return null;

  return (
    <div className="mb-4">
      <h4 className="text-[10px] font-black tracking-widest text-slate-400 uppercase mb-3 flex items-center gap-2">
        <Users size={14} aria-hidden="true" /> Deals liés ({linkedDeals.length})
      </h4>
      <div className="space-y-1.5">
        {linkedDeals.map(deal => (
          <Link key={deal.id} to="/career"
            className="flex items-center justify-between p-3 bg-indigo-50 dark:bg-indigo-900/20 hover:bg-indigo-100 dark:hover:bg-indigo-900/40 border border-indigo-100 dark:border-indigo-800/30 rounded-xl transition-colors group">
            <div className="flex-1 min-w-0">
              <p className="text-sm font-bold text-indigo-900 dark:text-indigo-200 truncate">{deal.name}</p>
              {(deal.location || deal.price) && (
                <p className="text-[10px] text-indigo-600 dark:text-indigo-400 truncate">
                  {[deal.location, deal.price].filter(Boolean).join(' · ')}
                </p>
              )}
            </div>
            <ExternalLink size={13} className="text-indigo-400 group-hover:text-indigo-700 dark:group-hover:text-indigo-300 shrink-0" />
          </Link>
        ))}
      </div>
    </div>
  );
};

const LinkedTasks = ({ contact }) => {
  const [tasks,       setTasks]       = useState([]);
  const [showAddForm, setShowAddForm] = useState(false);

  const loadTasks = React.useCallback(() => {
    if (!contact?.id) return;
    try {
      const maintenance = JSON.parse(localStorage.getItem('life_os_maintenance_v1') || '[]');
      const adminTasks  = JSON.parse(localStorage.getItem('life_os_admin_v1') || '[]');
      const linked = [
        ...maintenance.filter(t => t.linkedContactId === contact.id).map(t => ({
          id: t.id, label: t.task || 'Tâche', due: t.due || null,
          icon: t.icon || '🛠️', source: 'maintenance',
          subTasks: t.subTasks || [],
        })),
        ...adminTasks.filter(t => t.linkedContactId === contact.id).map(t => ({
          id: t.id, label: t.title || t.task || 'Document', due: t.deadline || t.due || null,
          icon: t.icon || '📄', source: 'admin',
          subTasks: t.subTasks || [],
          category: t.category,
        })),
      ].sort((a, b) => {
        if (!a.due && !b.due) return 0;
        if (!a.due) return 1;
        if (!b.due) return -1;
        return new Date(a.due) - new Date(b.due);
      });
      setTasks(linked);
    } catch {}
  }, [contact?.id]);

  useEffect(() => {
    loadTasks();
    window.addEventListener('storage', loadTasks);
    return () => window.removeEventListener('storage', loadTasks);
  }, [loadTasks]);

  const getRelLabel = (due) => {
    if (!due) return null;
    const diff = Math.round((new Date(due + 'T00:00:00') - new Date().setHours(0,0,0,0)) / 86400000);
    if (diff < 0)   return { text: `${Math.abs(diff)}j retard`, cls: 'text-rose-600 bg-rose-50 dark:bg-rose-900/20 border-rose-200 dark:border-rose-800/30' };
    if (diff === 0) return { text: "Auj.",   cls: 'text-orange-600 bg-orange-50 dark:bg-orange-900/20 border-orange-200 dark:border-orange-800/30' };
    if (diff === 1) return { text: 'Demain', cls: 'text-amber-600 bg-amber-50 dark:bg-amber-900/20 border-amber-200 dark:border-amber-800/30' };
    if (diff <= 7)  return { text: `${diff}j`, cls: 'text-blue-600 bg-blue-50 dark:bg-blue-900/20 border-blue-200 dark:border-blue-800/30' };
    return { text: new Date(due + 'T00:00:00').toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' }), cls: 'text-slate-500 bg-slate-100 dark:bg-slate-800 border-slate-200 dark:border-slate-700' };
  };

  const handleAdded = (newTask) => {
    loadTasks();
    setShowAddForm(false);
  };

  return (
    <div>
      {/* Header section */}
      <div className="flex items-center justify-between mb-3">
        <h4 className="text-[10px] font-black tracking-widest text-slate-400 uppercase flex items-center gap-2">
          <CheckCircle2 size={14} className="text-orange-500" aria-hidden="true" />
          Tâches liées{tasks.length > 0 && ` (${tasks.length})`}
        </h4>
        <button
          type="button"
          onClick={() => setShowAddForm(v => !v)}
          aria-label={showAddForm ? 'Annuler' : 'Ajouter une tâche'}
          className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[10px] font-bold border transition-all cursor-pointer active:scale-95 ${
            showAddForm
              ? 'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 border-slate-200 dark:border-slate-700'
              : 'bg-indigo-50 dark:bg-indigo-900/20 text-indigo-600 dark:text-indigo-400 border-indigo-200 dark:border-indigo-700/50 hover:bg-indigo-100 dark:hover:bg-indigo-900/40'
          }`}
        >
          {showAddForm
            ? <><X size={11} aria-hidden="true" /> Annuler</>
            : <><Plus size={11} aria-hidden="true" /> Ajouter</>
          }
        </button>
      </div>

      {/* Formulaire inline */}
      {showAddForm && (
        <AddTaskInline
          contact={contact}
          onClose={() => setShowAddForm(false)}
          onAdded={handleAdded}
        />
      )}

      {/* Liste des tâches */}
      {tasks.length === 0 && !showAddForm ? (
        <div className="flex flex-col items-center justify-center py-5 text-center bg-slate-50/50 dark:bg-slate-800/20 rounded-xl border border-dashed border-slate-200 dark:border-slate-700">
          <p className="text-xs text-slate-400 dark:text-slate-500 font-medium">Aucune tâche liée</p>
          <button
            type="button"
            onClick={() => setShowAddForm(true)}
            className="mt-2 text-[10px] font-bold text-indigo-500 dark:text-indigo-400 hover:underline cursor-pointer"
          >
            + Créer la première
          </button>
        </div>
      ) : (
        <div className="space-y-2 mt-2">
          {tasks.map(task => {
            const rel         = getRelLabel(task.due);
            const hasSubTasks = task.subTasks.length > 0;
            return (
              <div key={task.id}
                className="flex flex-col gap-1.5 px-3 py-2.5 bg-orange-50/60 dark:bg-orange-900/10 border border-orange-100 dark:border-orange-800/30 rounded-xl animate-in fade-in duration-200">
                <div className="flex items-center gap-3">
                  <span className="text-base shrink-0" aria-hidden="true">{task.icon}</span>
                  <span className="flex-1 text-xs font-bold text-slate-700 dark:text-slate-200 truncate">{task.label}</span>
                  {/* Badge catégorie */}
                  {task.category && (
                    <span className={`text-[9px] font-black px-1.5 py-0.5 rounded-md border shrink-0 hidden sm:inline ${CAT_STYLES[task.category] ?? 'bg-slate-50 text-slate-500 border-slate-200'}`}>
                      {task.category}
                    </span>
                  )}
                  {rel && (
                    <span className={`text-[9px] font-black px-2 py-0.5 rounded-full border shrink-0 ${rel.cls}`}>
                      {rel.text}
                    </span>
                  )}
                </div>
                {hasSubTasks && (
                  <div className="pl-8">
                    <SubTaskProgress subTasks={task.subTasks} compact />
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {tasks.length > 0 && (
        <p className="text-[9px] text-slate-400 dark:text-slate-500 mt-2 text-center">
          Gérer les détails dans le module Logistique
        </p>
      )}
    </div>
  );
};

// ─────────────────────────────────────────────────────────────────────────────
// MODAL PRINCIPALE
// ─────────────────────────────────────────────────────────────────────────────
const DEFAULT_FORM_VALUES = {
  name: '', role: '', phone: '', email: '', notes: '', frequency: 30, category: 'clan',
  tags: [], milestone: { date: '', label: '' },
  location: '', source: '', entourage: '', socialUrl: '',
};

const ContactDetailModal = ({ contact, onClose, onDelete, onLog, onUpdate }) => {
  const safeContact = contact || {};
  const [isEditing,         setIsEditing]         = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [editFormData,      setEditFormData]      = useState({ ...DEFAULT_FORM_VALUES, ...safeContact });
  const [tagsInput,         setTagsInput]         = useState('');

  useEffect(() => {
    if (contact) {
      setEditFormData({ ...DEFAULT_FORM_VALUES, ...contact });
      setTagsInput((contact.tags || []).join(', '));
      setIsEditing(false);
      setShowDeleteConfirm(false);
    }
  }, [contact]);

  if (!contact) return null;

  const category     = safeContact.category || 'clan';
  const theme        = THEMES[category] || THEMES.clan;
  const isPerso      = category === 'clan' || category === 'famille';
  const interactions = safeContact.interactions || [];

  const lastInteractionDate = interactions[interactions.length - 1]?.date
    || safeContact.lastContact
    || 0;

  const score = getHealthScore(lastInteractionDate, safeContact.frequency);

  const handleSave = (e) => {
    e.preventDefault();
    const finalTags = tagsInput.split(',').map(t => t.trim()).filter(Boolean);
    onUpdate(safeContact.id, { ...editFormData, tags: finalTags });
    setIsEditing(false);
  };

  const handleDeleteConfirm = () => {
    onDelete(safeContact.id);
    onClose();
  };

  const inputCls = 'w-full p-2.5 bg-slate-50 dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 text-sm font-medium text-slate-900 dark:text-slate-100 outline-none focus:bg-white dark:focus:bg-slate-900 focus:ring-2 focus:ring-indigo-100 focus:border-indigo-400 transition-all';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm animate-in fade-in"
      onClick={onClose}>
      <div className="bg-white dark:bg-slate-900 w-full max-w-lg rounded-3xl shadow-2xl overflow-hidden animate-in zoom-in-95 max-h-[90vh] flex flex-col border border-slate-200 dark:border-slate-800"
        onClick={e => e.stopPropagation()}>

        {/* ── HEADER ── */}
        <div className={`p-6 ${theme.bg} border-b ${theme.border} flex justify-between items-start shrink-0`}>
          <div className="flex items-center gap-4 w-full min-w-0">
            <img
              src={safeContact.avatar} alt={safeContact.name || ''}
              className="w-16 h-16 rounded-full border-4 border-white shadow-md shrink-0 object-cover"
              onError={e => { e.target.style.display = 'none'; }}
            />
            <div className="w-full min-w-0 mr-4">
              <div className={isEditing ? 'block' : 'hidden'}>
                <input type="text"
                  className="text-xl font-black bg-white/60 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-1.5 w-full mb-2 outline-none focus:ring-2 focus:ring-indigo-200 focus:border-indigo-400 text-slate-900 dark:text-white"
                  value={editFormData.name}
                  onChange={e => setEditFormData({ ...editFormData, name: e.target.value })}
                  placeholder="Nom" />
                <input type="text"
                  className="text-xs font-bold bg-white/60 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-1.5 w-full outline-none focus:ring-2 focus:ring-indigo-200 focus:border-indigo-400 text-slate-900 dark:text-white"
                  value={editFormData.role}
                  onChange={e => setEditFormData({ ...editFormData, role: e.target.value })}
                  placeholder={isPerso ? 'Lien / Relation' : 'Rôle / Entreprise'} />
              </div>
              <div className={!isEditing ? 'block' : 'hidden'}>
                <h3 className={`text-2xl font-black truncate ${theme.color}`}>{safeContact.name}</h3>
                <span className="bg-white dark:bg-slate-800 px-2 py-1 rounded-lg text-[10px] font-bold border dark:border-slate-700 shadow-sm mt-1 inline-block truncate max-w-full text-slate-700 dark:text-slate-200">
                  {safeContact.role}
                </span>
              </div>
            </div>
          </div>
          <div className="flex gap-2 shrink-0">
            {!isEditing && (
              <button type="button" onClick={() => setIsEditing(true)} aria-label="Modifier le contact"
                className="p-2 bg-white/50 hover:bg-white dark:hover:bg-slate-800 hover:text-indigo-600 rounded-full text-slate-500 transition-colors cursor-pointer">
                <Edit3 size={20} aria-hidden="true" />
              </button>
            )}
            <button type="button" onClick={onClose} aria-label="Fermer"
              className="p-2 bg-white/50 hover:bg-white dark:hover:bg-slate-800 hover:text-rose-500 rounded-full text-slate-500 transition-colors cursor-pointer">
              <X size={20} aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* ── BODY ── */}
        <div className="p-8 space-y-6 overflow-y-auto" style={{ scrollbarWidth: 'thin' }}>

          {/* Formulaire édition */}
          <form id="edit-form" onSubmit={handleSave} className={`space-y-4 ${isEditing ? 'block' : 'hidden'}`}>
            <div className="grid grid-cols-2 gap-4">
              {[
                { label: 'Téléphone', key: 'phone',    type: 'text' },
                { label: 'Email',     key: 'email',    type: 'text' },
                { label: isPerso ? 'Lieu de vie' : 'Secteur / Bureau', key: 'location',  type: 'text' },
                { label: isPerso ? 'Réseaux / Insta' : 'LinkedIn / Web', key: 'socialUrl', type: 'text' },
                { label: 'Source / Origine', key: 'source',    type: 'text' },
                { label: 'Entourage (Noms)', key: 'entourage', type: 'text' },
              ].map(({ label, key, type }) => (
                <div key={key}>
                  <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1 block">{label}</label>
                  <input type={type} className={inputCls} value={editFormData[key] || ''}
                    onChange={e => setEditFormData({ ...editFormData, [key]: e.target.value })} />
                </div>
              ))}
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1 block">Objectif (Jours)</label>
                <input type="number" className={`${inputCls} font-black`} value={editFormData.frequency || 30}
                  onChange={e => setEditFormData({ ...editFormData, frequency: Math.max(1, parseInt(e.target.value) || 30) })} />
              </div>
              <div>
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1 block">#Tags</label>
                <input type="text" className={inputCls} value={tagsInput} onChange={e => setTagsInput(e.target.value)} />
              </div>
            </div>
            <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50">
              <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-3 flex items-center gap-2">
                <Calendar size={14} aria-hidden="true" /> Événement Déclencheur
              </label>
              <div className="grid grid-cols-2 gap-3">
                <input type="date"
                  className="w-full p-2.5 bg-white dark:bg-slate-900 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-900 dark:text-slate-100 outline-none focus:ring-2 focus:ring-indigo-100 focus:border-indigo-400 cursor-pointer"
                  value={editFormData.milestone?.date || ''}
                  onChange={e => setEditFormData({ ...editFormData, milestone: { ...editFormData.milestone, date: e.target.value } })} />
                <input type="text" placeholder="Titre (ex: Anniversaire)"
                  className="w-full p-2.5 bg-white dark:bg-slate-900 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-900 dark:text-slate-100 outline-none focus:ring-2 focus:ring-indigo-100 focus:border-indigo-400 placeholder:text-slate-400"
                  value={editFormData.milestone?.label || ''}
                  onChange={e => setEditFormData({ ...editFormData, milestone: { ...editFormData.milestone, label: e.target.value } })} />
              </div>
            </div>
            <div>
              <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1 block">Notes</label>
              <textarea
                className="w-full p-3 bg-slate-50 dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-slate-100 h-20 resize-none outline-none focus:bg-white dark:focus:bg-slate-900 focus:ring-2 focus:ring-indigo-100 focus:border-indigo-400 transition-all"
                value={editFormData.notes || ''}
                onChange={e => setEditFormData({ ...editFormData, notes: e.target.value })} />
            </div>
          </form>

          {/* ── VUE LECTURE ── */}
          <div className={`space-y-6 ${!isEditing ? 'block' : 'hidden'}`}>

            {/* Santé + Milestone */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="bg-slate-50 dark:bg-slate-800/50 p-4 rounded-2xl border border-slate-100 dark:border-slate-700/50">
                <div className="flex justify-between items-center mb-2">
                  <h4 className="text-[10px] font-black tracking-widest text-slate-400 uppercase">Santé de la relation</h4>
                  <span className="font-bold text-slate-900 dark:text-slate-100">{score}%</span>
                </div>
                <div className="w-full h-1.5 bg-slate-200 dark:bg-slate-700 rounded-full overflow-hidden">
                  <div className={`h-full transition-all duration-1000 ${getHealthColor(score)}`} style={{ width: `${score}%` }} />
                </div>
                {interactions.length > 0 && (
                  <p className="text-[10px] text-slate-400 dark:text-slate-500 mt-2">
                    {interactions.length} interaction{interactions.length > 1 ? 's' : ''} enregistrée{interactions.length > 1 ? 's' : ''}
                  </p>
                )}
              </div>
              {safeContact.milestone?.label && (
                <div className="bg-rose-50 dark:bg-rose-900/20 p-4 rounded-2xl border border-rose-100 dark:border-rose-800/30 flex items-center gap-3">
                  <Calendar className="text-rose-400 shrink-0" size={20} aria-hidden="true" />
                  <div className="min-w-0">
                    <h4 className="text-[10px] font-black tracking-widest text-rose-400 uppercase mb-0.5">Événement</h4>
                    <p className="font-bold text-rose-900 dark:text-rose-300 text-sm truncate">{safeContact.milestone.label}</p>
                    <p className="text-xs text-rose-700 dark:text-rose-400">
                      {new Date(safeContact.milestone.date).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' })}
                    </p>
                  </div>
                </div>
              )}
            </div>

            {/* Coordonnées */}
            <div className="grid grid-cols-2 gap-3">
              {safeContact.phone && (
                <a href={`tel:${safeContact.phone}`}
                  className="p-3 border border-slate-100 dark:border-slate-700/50 rounded-xl bg-slate-50/50 dark:bg-slate-800/30 hover:bg-indigo-50 dark:hover:bg-indigo-900/20 hover:border-indigo-100 flex flex-col transition-colors group">
                  <span className="text-[10px] font-bold text-slate-400 uppercase mb-1">Téléphone</span>
                  <span className="text-sm font-bold text-slate-700 dark:text-slate-200 group-hover:text-indigo-600 flex items-center gap-2 truncate">
                    <Phone size={14} aria-hidden="true" /> {safeContact.phone}
                  </span>
                </a>
              )}
              {safeContact.email && (
                <a href={`mailto:${safeContact.email}`}
                  className="p-3 border border-slate-100 dark:border-slate-700/50 rounded-xl bg-slate-50/50 dark:bg-slate-800/30 hover:bg-indigo-50 dark:hover:bg-indigo-900/20 hover:border-indigo-100 flex flex-col transition-colors group">
                  <span className="text-[10px] font-bold text-slate-400 uppercase mb-1">Email</span>
                  <span className="text-sm font-bold text-slate-700 dark:text-slate-200 group-hover:text-indigo-600 flex items-center gap-2 truncate">
                    <Mail size={14} aria-hidden="true" /> {safeContact.email}
                  </span>
                </a>
              )}
              {safeContact.location && (
                <div className="p-3 border border-slate-100 dark:border-slate-700/50 rounded-xl bg-slate-50/50 dark:bg-slate-800/30 flex flex-col">
                  <span className="text-[10px] font-bold text-slate-400 uppercase mb-1">{isPerso ? 'Lieu de vie' : 'Secteur'}</span>
                  <span className="text-sm font-medium text-slate-700 dark:text-slate-200 flex items-center gap-2 truncate">
                    <MapPin size={14} className="text-slate-400 shrink-0" aria-hidden="true" /> {safeContact.location}
                  </span>
                </div>
              )}
              {safeContact.socialUrl && (
                <a href={safeContact.socialUrl} target="_blank" rel="noopener noreferrer"
                  className="p-3 border border-slate-100 dark:border-slate-700/50 rounded-xl bg-slate-50/50 dark:bg-slate-800/30 hover:bg-indigo-50 dark:hover:bg-indigo-900/20 hover:border-indigo-100 flex flex-col transition-colors group">
                  <span className="text-[10px] font-bold text-slate-400 uppercase mb-1">{isPerso ? 'Réseaux Sociaux' : 'LinkedIn / Web'}</span>
                  <span className="text-sm font-bold text-slate-700 dark:text-slate-200 group-hover:text-indigo-600 flex items-center gap-2 truncate">
                    <ExternalLink size={14} aria-hidden="true" /> Consulter le profil
                  </span>
                </a>
              )}
            </div>

            {/* Origine & Entourage */}
            {(safeContact.source || safeContact.entourage) && (
              <div className="flex gap-4 p-4 border border-slate-100 dark:border-slate-700/50 rounded-xl bg-slate-50/50 dark:bg-slate-800/30 text-sm">
                {safeContact.source && (
                  <div className="flex-1 min-w-0">
                    <span className="text-[10px] font-bold text-slate-400 uppercase mb-1 flex items-center gap-1.5">
                      <Info size={12} aria-hidden="true" /> Origine
                    </span>
                    <span className="text-slate-700 dark:text-slate-200 font-medium truncate block">{safeContact.source}</span>
                  </div>
                )}
                {safeContact.source && safeContact.entourage && <div className="w-px bg-slate-200 dark:bg-slate-700" />}
                {safeContact.entourage && (
                  <div className="flex-1 min-w-0">
                    <span className="text-[10px] font-bold text-slate-400 uppercase mb-1 flex items-center gap-1.5">
                      <Users size={12} aria-hidden="true" /> Entourage direct
                    </span>
                    <span className="text-slate-700 dark:text-slate-200 font-medium truncate block">{safeContact.entourage}</span>
                  </div>
                )}
              </div>
            )}

            {/* ── DEALS LIÉS (reverse lookup Career) ── */}
            <LinkedDeals contact={safeContact} />

            {/* ── TÂCHES LIÉES avec formulaire ajout inline ── */}
            <LinkedTasks contact={safeContact} />

            {/* Timeline interactions */}
            <div>
              <h4 className="text-[10px] font-black tracking-widest text-slate-400 uppercase mb-3 flex items-center gap-2">
                <MessageSquare size={14} aria-hidden="true" /> Historique des interactions
              </h4>
              {interactions.length === 0 ? (
                <p className="text-xs text-slate-400 dark:text-slate-500 italic text-center py-4 bg-slate-50 dark:bg-slate-800/30 rounded-xl">
                  Aucune interaction enregistrée
                </p>
              ) : (
                <div className="space-y-3">
                  {interactions.slice().reverse().map((interaction, i) => (
                    <div key={`${interaction.date}-${i}`} className="flex gap-4 group">
                      <div className="flex flex-col items-center">
                        <div className={`w-2 h-2 rounded-full mt-1.5 transition-colors ${i === 0 ? 'bg-indigo-500 shadow-[0_0_8px_rgba(99,102,241,0.5)]' : 'bg-slate-200 dark:bg-slate-700 group-hover:bg-slate-300'}`} />
                        {i !== interactions.length - 1 && <div className="w-0.5 h-full bg-slate-100 dark:bg-slate-800 mt-1" />}
                      </div>
                      <div className="pb-3 flex-1">
                        <div className="text-[10px] font-bold text-slate-400 uppercase">
                          {new Date(interaction.date).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' })}
                        </div>
                        <p className={`text-sm mt-0.5 ${i === 0 ? 'text-slate-800 dark:text-slate-200 font-medium' : 'text-slate-500 dark:text-slate-400'}`}>
                          {interaction.note}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* ── FOOTER ── */}
        <div className="p-6 bg-slate-50 dark:bg-slate-800/50 border-t border-slate-100 dark:border-slate-800 flex justify-between items-center shrink-0">
          <div className={`flex gap-3 w-full justify-end ${isEditing ? 'flex' : 'hidden'}`}>
            <button type="button" onClick={() => setIsEditing(false)}
              className="px-5 py-2.5 text-slate-500 font-bold text-sm rounded-xl hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors cursor-pointer">
              Annuler
            </button>
            <button form="edit-form" type="submit"
              className="px-6 py-2.5 bg-indigo-600 text-white rounded-xl font-bold text-sm shadow-md shadow-indigo-200 hover:bg-indigo-700 active:scale-95 transition-all cursor-pointer">
              Sauvegarder
            </button>
          </div>
          <div className={`flex justify-between w-full items-center ${!isEditing ? 'flex' : 'hidden'}`}>
            {showDeleteConfirm ? (
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-slate-500 flex items-center gap-1">
                  <AlertTriangle size={14} className="text-rose-500" aria-hidden="true" /> Sûr ?
                </span>
                <button type="button" onClick={() => setShowDeleteConfirm(false)}
                  className="px-3 py-2 text-slate-500 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-lg text-xs font-bold cursor-pointer">Non</button>
                <button type="button" onClick={handleDeleteConfirm}
                  className="px-3 py-2 bg-rose-500 text-white hover:bg-rose-600 rounded-lg text-xs font-bold shadow-sm cursor-pointer">Oui</button>
              </div>
            ) : (
              <button type="button" onClick={() => setShowDeleteConfirm(true)}
                className="flex items-center gap-2 px-4 py-2 text-slate-400 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-900/20 rounded-xl text-sm font-bold transition-colors cursor-pointer">
                <Trash2 size={16} aria-hidden="true" /> Supprimer
              </button>
            )}
            <button type="button" onClick={() => onLog(safeContact)}
              className="px-6 py-3 rounded-xl text-white font-bold text-sm shadow-lg active:scale-95 transition-all flex items-center gap-2 bg-indigo-600 hover:bg-indigo-700 shadow-indigo-200 cursor-pointer">
              <Check size={18} strokeWidth={2.5} aria-hidden="true" /> Logger interaction
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ContactDetailModal;