import { ICONS } from '../../utils/icons';
import React, { useState, useCallback } from 'react';
import { getMaintenanceDueStatus, getAdminDueStatus } from '../../utils/dueStatus';
import { syncToCalendar, removeFromCalendar } from '../../utils/calendarSync';
import useToast from '../../hooks/useToast';
import Toast from '../shared/Toast';
import SubTaskList, { SubTaskProgress } from '../shared/SubTaskList';

const {
  Check, Trash2, Smartphone, X, Phone, FileText, Mail,
  Wrench, Home, Car, Leaf, Banknote, Clock,
  AlertCircle, Pin, MessageSquare, CalendarDays, PenLine,
  Stethoscope, Eye, Activity, Pill, Dumbbell, Syringe, Microscope,
  Landmark, Shield, Scale, Radio, Building, TrendingUp,
  Zap, Thermometer, Hammer, Sparkles, Key, Truck,
  Bike, Fuel, CreditCard, Plane, Hotel, Train, Film, Gift,
  Monitor, Lock, Cloud, Printer, School, Package, ShoppingBag, Camera,
  ChevronDown, ChevronRight, AlertTriangle,
} = ICONS;

const Undo2           = Wrench;
const FolderOpen      = ICONS.Folder;
const UtensilsCrossed = ICONS.Utensils;
const PiggyBank       = Banknote;
const PawPrint        = ICONS.Heart;
const Baby            = ICONS.Users;
const ParkingSquare   = ICONS.MapPin;

const TASK_ICON_MAP = {
  alert: { Icon: AlertCircle, color: 'bg-red-50 dark:bg-red-900/20 text-red-500 dark:text-red-400' },
  phone: { Icon: Phone, color: 'bg-emerald-50 dark:bg-emerald-900/20 text-emerald-600 dark:text-emerald-400' },
  mail: { Icon: MessageSquare, color: 'bg-sky-50 dark:bg-sky-900/20 text-sky-600 dark:text-sky-400' },
  stethoscope: { Icon: Stethoscope, color: 'bg-rose-50 dark:bg-rose-900/20 text-rose-600 dark:text-rose-400' },
  eye: { Icon: Eye, color: 'bg-teal-50 dark:bg-teal-900/20 text-teal-600 dark:text-teal-400' },
  activity: { Icon: Activity, color: 'bg-pink-50 dark:bg-pink-900/20 text-pink-600 dark:text-pink-400' },
  pill: { Icon: Pill, color: 'bg-rose-50 dark:bg-rose-900/20 text-rose-600 dark:text-rose-400' },
  dumbbell: { Icon: Dumbbell, color: 'bg-orange-50 dark:bg-orange-900/20 text-orange-600 dark:text-orange-400' },
  landmark: { Icon: Landmark, color: 'bg-stone-50 dark:bg-stone-900/20 text-stone-600 dark:text-stone-400' },
  banknote: { Icon: Banknote, color: 'bg-green-50 dark:bg-green-900/20 text-green-600 dark:text-green-400' },
  shield: { Icon: Shield, color: 'bg-blue-50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400' },
  hammer: { Icon: Hammer, color: 'bg-stone-50 dark:bg-stone-900/20 text-stone-600 dark:text-stone-400' },
  sparkles: { Icon: Sparkles, color: 'bg-sky-50 dark:bg-sky-900/20 text-sky-500 dark:text-sky-400' },
  leaf: { Icon: Leaf, color: 'bg-green-50 dark:bg-green-900/20 text-green-600 dark:text-green-400' },
  car: { Icon: Car, color: 'bg-blue-50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400' },
  plane: { Icon: Plane, color: 'bg-sky-50 dark:bg-sky-900/20 text-sky-600 dark:text-sky-400' },
  train: { Icon: Train, color: 'bg-blue-50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400' },
  wrench: { Icon: Wrench, color: 'bg-amber-50 dark:bg-amber-900/20 text-amber-600 dark:text-amber-400' },
  calendar: { Icon: CalendarDays, color: 'bg-violet-50 dark:bg-violet-900/20 text-violet-600 dark:text-violet-400' },
  key: { Icon: Key, color: 'bg-amber-50 dark:bg-amber-900/20 text-amber-600 dark:text-amber-400' },
};

const CAT_STYLE = {
  'Logistique': 'bg-amber-50 dark:bg-amber-900/20 text-amber-600 dark:text-amber-400 border-amber-100 dark:border-amber-800/30',
  'Santé'     : 'bg-rose-50 dark:bg-rose-900/20 text-rose-600 dark:text-rose-400 border-rose-100 dark:border-rose-800/30',
  'Finance'   : 'bg-green-50 dark:bg-green-900/20 text-green-600 dark:text-green-400 border-green-100 dark:border-green-800/30',
  'Famille'   : 'bg-pink-50 dark:bg-pink-900/20 text-pink-600 dark:text-pink-400 border-pink-100 dark:border-pink-800/30',
  'Travail'   : 'bg-blue-50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400 border-blue-100 dark:border-blue-800/30',
  'Bien-être' : 'bg-teal-50 dark:bg-teal-900/20 text-teal-600 dark:text-teal-400 border-teal-100 dark:border-teal-800/30',
};
const FALLBACK_TASK = { Icon: Wrench, color: 'bg-amber-50 dark:bg-amber-900/20 text-amber-600 dark:text-amber-400' };

const checkOverdue = (dateStr) => {
  if (!dateStr) return false;
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const [y, m, d] = dateStr.split('-').map(Number);
  return new Date(y, m - 1, d) < today;
};

const useContactLookup = () => {
  const [contacts, setContacts] = React.useState(() => {
    try {
      const raw = localStorage.getItem('life_os_contacts_v2');
      if (!raw) return {};
      return JSON.parse(raw).reduce((acc, c) => { if (c?.id) acc[c.id] = c; return acc; }, {});
    } catch { return {}; }
  });
  React.useEffect(() => {
    const handler = () => {
      try {
        const raw = localStorage.getItem('life_os_contacts_v2');
        setContacts(raw ? JSON.parse(raw).reduce((acc, c) => { if (c?.id) acc[c.id] = c; return acc; }, {}) : {});
      } catch { setContacts({}); }
    };
    window.addEventListener('storage', handler);
    return () => window.removeEventListener('storage', handler);
  }, []);
  return contacts;
};

// ── MODAL CONFIRMATION SOUS-TÂCHES ───────────────────────────────────────────
const SubTaskConfirmModal = ({ task, onConfirm, onCancel }) => {
  const subTasks = task.subTasks || [];
  const pending  = subTasks.filter(s => !s.done);

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/40 dark:bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-white dark:bg-slate-900 rounded-3xl shadow-2xl border border-slate-200 dark:border-slate-800 p-6 max-w-sm w-full mx-4 animate-in zoom-in-95 duration-200">
        <div className="flex items-start gap-3 mb-4">
          <div className="w-10 h-10 bg-amber-50 dark:bg-amber-900/20 rounded-xl flex items-center justify-center shrink-0">
            <AlertTriangle size={18} className="text-amber-500 dark:text-amber-400" aria-hidden="true" />
          </div>
          <div>
            <p className="font-black text-slate-800 dark:text-white text-sm">Sous-tâches non complétées</p>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              {pending.length} sous-tâche{pending.length > 1 ? 's' : ''} restante{pending.length > 1 ? 's' : ''} sur {subTasks.length}
            </p>
          </div>
        </div>

        {/* Liste des sous-tâches en attente */}
        <div className="space-y-1 mb-5 max-h-36 overflow-y-auto" style={{ scrollbarWidth: 'thin' }}>
          {pending.map(s => (
            <div key={s.id} className="flex items-center gap-2 px-2.5 py-1.5 bg-slate-50 dark:bg-slate-800 rounded-lg">
              <div className="w-3.5 h-3.5 rounded-sm border-2 border-slate-300 dark:border-slate-600 shrink-0" />
              <span className="text-xs text-slate-600 dark:text-slate-300 font-medium truncate">{s.title}</span>
            </div>
          ))}
        </div>

        <div className="flex gap-3">
          <button type="button" onClick={onCancel}
            className="flex-1 px-4 py-2.5 rounded-xl text-xs font-black uppercase tracking-widest border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer active:scale-95">
            Revenir
          </button>
          <button type="button" onClick={onConfirm}
            className="flex-1 px-4 py-2.5 rounded-xl text-xs font-black uppercase tracking-widest bg-emerald-500 text-white hover:bg-emerald-600 transition-all active:scale-95 cursor-pointer shadow-md">
            Compléter quand même
          </button>
        </div>
      </div>
    </div>
  );
};

// ─────────────────────────────────────────────────────────────────────────────
// COMPOSANT PRINCIPAL
// ─────────────────────────────────────────────────────────────────────────────
const Operations = ({ operations, setMaintenance, setAdminTasks, setEditingItem, setCompletedTasks }) => {
  const [confirmDelete,   setConfirmDelete]   = useState(null);
  const [completingId,    setCompletingId]    = useState(null);
  const [deletingId,      setDeletingId]      = useState(null);
  const [expandedId,      setExpandedId]      = useState(null);  // sous-tâches ouvertes
  const [subtaskConfirm,  setSubtaskConfirm]  = useState(null);  // tâche à confirmer
  const contactMap = useContactLookup();
  const { toasts, addToast, removeToast } = useToast();

  const isConfirming = (op) => confirmDelete?.id === op.id && confirmDelete?.source === op._source;

  // ── Mise à jour sous-tâches ───────────────────────────────────────────────
  const handleSubTasksChange = useCallback((op, newSubTasks) => {
    if (op._source === 'maintenance') {
      setMaintenance(prev => prev.map(t => t.id === op.id ? { ...t, subTasks: newSubTasks } : t));
    } else {
      setAdminTasks(prev => prev.map(t => t.id === op.id ? { ...t, subTasks: newSubTasks } : t));
    }
  }, [setMaintenance, setAdminTasks]);

  // ── Completion (avec vérif sous-tâches) ──────────────────────────────────
  const tryComplete = useCallback((item) => {
    const subTasks = item.subTasks || [];
    const pending  = subTasks.filter(s => !s.done);
    if (pending.length > 0) {
      setSubtaskConfirm(item);
      return;
    }
    doComplete(item);
  }, []);

  const doComplete = useCallback((item) => {
    setSubtaskConfirm(null);
    setCompletingId(item.id);

    setTimeout(() => {
      const todayISO = new Date().toISOString().split('T')[0];
      const nowISO   = new Date().toISOString();
      const label    = item.task || item.title || 'Tâche';

      if (item._source === 'maintenance') {
        setMaintenance(prev => prev.map(t => {
          if (t.id !== item.id) return t;
          const newDate = new Date();
          newDate.setDate(newDate.getDate() + (t.cycle || 365));
          const updated = { ...t, due: newDate.toISOString().split('T')[0], lastDone: todayISO, history: [nowISO, ...(t.history || [])] };
          syncToCalendar(updated, updated.id);
          return updated;
        }));
      } else {
        if (item.cycle) {
          setAdminTasks(prev => prev.map(t => {
            if (t.id !== item.id) return t;
            const newDate = new Date();
            newDate.setDate(newDate.getDate() + item.cycle);
            const updated = { ...t, deadline: newDate.toISOString().split('T')[0], lastDone: todayISO, history: [nowISO, ...(t.history || [])] };
            syncToCalendar(updated, updated.id);
            return updated;
          }));
        } else {
          const archived = { ...item, completedAt: new Date().toISOString(), _archived: true };
          setCompletedTasks?.(prev => [archived, ...(prev || [])].slice(0, 500));
          setAdminTasks(prev => prev.filter(t => t.id !== item.id));
          removeFromCalendar(item.id);
        }
      }

      addToast(`✓ "${label}" complétée !`, 'success');
      setCompletingId(null);
      setConfirmDelete(null);
    }, 350);
  }, [setMaintenance, setAdminTasks, setCompletedTasks, addToast]);

  const handleDelete = useCallback((item) => {
    const label = item.task || item.title || 'Tâche';
    setDeletingId(item.id);
    setTimeout(() => {
      removeFromCalendar(item.id);
      if (item._source === 'maintenance') setMaintenance(prev => prev.filter(t => t.id !== item.id));
      else setAdminTasks(prev => prev.filter(t => t.id !== item.id));
      addToast(`"${label}" supprimée`, 'delete');
      setDeletingId(null);
      setConfirmDelete(null);
    }, 300);
  }, [setMaintenance, setAdminTasks, addToast]);

  const sortedOperations = [...(operations || [])].sort((a, b) =>
    new Date(a.due || a.deadline || '2099-12-31') - new Date(b.due || b.deadline || '2099-12-31')
  );

  return (
    <>
      {/* Modale confirmation sous-tâches */}
      {subtaskConfirm && (
        <SubTaskConfirmModal
          task={subtaskConfirm}
          onConfirm={() => doComplete(subtaskConfirm)}
          onCancel={() => setSubtaskConfirm(null)}
        />
      )}

      <div className="flex flex-col gap-3 pb-4">
        {sortedOperations.length > 0 ? sortedOperations.map((op, index) => {
          const isMaintenance = op._source === 'maintenance';
          const status        = isMaintenance ? getMaintenanceDueStatus(op.due) : getAdminDueStatus(op.deadline);
          const StatusIcon    = status.icon;
          const label         = op.task || op.title;
          const hasDate       = !!(op.due || op.deadline);
          const isOverdue     = checkOverdue(op.due || op.deadline);
          const isCompleting  = completingId === op.id;
          const isDeleting    = deletingId   === op.id;
          const isExpanded    = expandedId   === op.id;
          const subTasks      = op.subTasks || [];
          const hasSubTasks   = subTasks.length > 0;

          const { Icon: TypeIcon, color: typeColor } = isMaintenance
            ? (TASK_ICON_MAP[op.icon] ?? FALLBACK_TASK)
            : { Icon: FileText, color: 'bg-blue-50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400' };

          const linkedContact = op.linkedContactId ? contactMap[op.linkedContactId] : null;
          const contactLabel  = linkedContact?.name || op.linkedContactName || op.contact || null;
          const contactAvatar = linkedContact?.avatar || null;

          return (
            <div
              key={`${op._source}-${op.id}`}
              style={{ animationDelay: `${Math.min(index * 40, 400)}ms` }}
              className={`
                group bg-white dark:bg-slate-900 rounded-2xl shadow-sm
                animate-in fade-in slide-in-from-bottom-2 [animation-fill-mode:both]
                transition-all duration-300 ease-out
                ${isCompleting
                  ? 'scale-95 opacity-0 translate-x-6 shadow-none'
                  : isDeleting
                    ? 'scale-95 opacity-0 -translate-x-6 shadow-none'
                    : isOverdue
                      ? 'border border-red-200 dark:border-red-900/60 ring-1 ring-red-100 dark:ring-red-900/30 hover:shadow-lg hover:border-red-300'
                      : 'border border-slate-100 dark:border-slate-800 hover:shadow-lg hover:border-orange-200 dark:hover:border-orange-800/50 hover:-translate-y-0.5'
                }
              `}
            >
              {/* ── Ligne principale ── */}
              <div className="flex items-start gap-4 p-4">
                {/* Icône */}
                <div className={`relative p-3 rounded-xl shrink-0 transition-colors ${typeColor}`}>
                  <TypeIcon size={18} aria-hidden="true" />
                  {isOverdue && (
                    <span className="absolute -top-1 -right-1 w-3 h-3 bg-red-500 rounded-full border-2 border-white dark:border-slate-900">
                      <span className="absolute inset-0 rounded-full bg-red-500 animate-ping opacity-75" />
                    </span>
                  )}
                </div>

                {/* Contenu */}
                <button type="button"
                  onClick={() => setEditingItem?.({ type: isMaintenance ? 'Tâche' : 'Document', data: op })}
                  className="flex flex-col flex-1 text-left min-w-0 cursor-pointer">
                  <span className={`font-bold text-sm truncate transition-colors ${isOverdue ? 'text-red-700 dark:text-red-400' : 'text-slate-800 dark:text-slate-200'}`}>
                    {label}
                  </span>
                  <div className="flex items-center gap-2 mt-1.5 flex-wrap">
                    {hasDate && (
                      <div className={`flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold border ${
                        isOverdue ? 'bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400 border-red-200 dark:border-red-800/50' : status.color
                      }`}>
                        <StatusIcon size={10} aria-hidden="true" />
                        {status.label}
                        {isOverdue && <span className="ml-0.5">⚠</span>}
                      </div>
                    )}
                    {op.category && (
                      <span className={`px-2 py-0.5 rounded-md text-[10px] font-bold border ${CAT_STYLE[op.category] ?? ''}`}>
                        {op.category}
                      </span>
                    )}
                    {op.duration && (
                      <div className="flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold bg-orange-50 dark:bg-orange-900/20 text-orange-600 dark:text-orange-400 border border-orange-100 dark:border-orange-800/30">
                        <Clock size={10} aria-hidden="true" /> {op.duration} min
                      </div>
                    )}
                    {contactLabel && (
                      <div className="flex items-center gap-1.5 px-2 py-0.5 rounded-md text-[10px] font-bold bg-blue-50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400 border border-blue-100 dark:border-blue-800/50">
                        {contactAvatar
                          ? <img src={contactAvatar} alt="" className="w-3.5 h-3.5 rounded-full shrink-0" />
                          : <Smartphone size={10} aria-hidden="true" />}
                        {contactLabel}
                      </div>
                    )}
                  </div>

                  {/* Progress sous-tâches (compact) */}
                  {hasSubTasks && (
                    <div className="mt-2">
                      <SubTaskProgress subTasks={subTasks} compact />
                    </div>
                  )}
                </button>

                {/* Actions */}
                <div className="flex items-center gap-1.5 shrink-0 ml-2">
                  {/* Bouton expand sous-tâches */}
                  {hasSubTasks && (
                    <button type="button"
                      onClick={() => setExpandedId(isExpanded ? null : op.id)}
                      aria-label={isExpanded ? 'Masquer les sous-tâches' : 'Voir les sous-tâches'}
                      className="p-2 rounded-xl text-slate-400 dark:text-slate-500 hover:text-indigo-500 dark:hover:text-indigo-400 hover:bg-indigo-50 dark:hover:bg-indigo-900/20 transition-all cursor-pointer active:scale-90">
                      <ChevronDown
                        size={15}
                        className={`transition-transform duration-200 ${isExpanded ? 'rotate-180' : ''}`}
                        aria-hidden="true"
                      />
                    </button>
                  )}

                  {/* Bouton add sous-tâche inline (toujours visible) */}
                  <button type="button"
                    onClick={() => setExpandedId(op.id)}
                    aria-label="Gérer les sous-tâches"
                    title="Sous-tâches"
                    className="p-2 rounded-xl text-slate-300 dark:text-slate-600 hover:text-amber-500 dark:hover:text-amber-400 hover:bg-amber-50 dark:hover:bg-amber-900/20 transition-all md:opacity-0 md:group-hover:opacity-100 cursor-pointer active:scale-90">
                    <CheckSquare size={15} aria-hidden="true" />
                  </button>

                  {isConfirming(op) ? (
                    <div className="flex items-center gap-1 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800/50 rounded-xl p-1.5 animate-in fade-in zoom-in-95 duration-150">
                      <span className="text-[10px] font-bold text-red-600 dark:text-red-400 px-1 hidden sm:inline">Sûr ?</span>
                      <button type="button" onClick={e => { e.stopPropagation(); handleDelete(op); }}
                        className="p-1 bg-red-500 text-white rounded-lg hover:bg-red-600 active:scale-90 transition-all cursor-pointer">
                        <Check size={12} aria-hidden="true" />
                      </button>
                      <button type="button" onClick={e => { e.stopPropagation(); setConfirmDelete(null); }}
                        className="p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-300 transition-colors cursor-pointer">
                        <X size={12} aria-hidden="true" />
                      </button>
                    </div>
                  ) : (
                    <>
                      <button type="button" onClick={e => { e.stopPropagation(); tryComplete(op); }}
                        aria-label={`Terminer : ${label}`}
                        className={`p-2 rounded-xl shadow-sm active:scale-90 border transition-all cursor-pointer ${
                          isOverdue
                            ? 'bg-emerald-500 text-white border-emerald-500 hover:bg-emerald-600 shadow-emerald-200 dark:shadow-none'
                            : 'bg-slate-50 dark:bg-slate-800 text-slate-400 border-slate-200 dark:border-slate-700 hover:bg-emerald-500 hover:text-white hover:border-emerald-500 dark:hover:bg-emerald-600'
                        }`}>
                        <Check size={18} aria-hidden="true" />
                      </button>

                      <button type="button"
                        onClick={e => { e.stopPropagation(); setConfirmDelete({ id: op.id, source: op._source }); }}
                        aria-label={`Supprimer : ${label}`}
                        className="p-2 rounded-xl text-slate-300 dark:text-slate-600 hover:bg-red-50 dark:hover:bg-red-900/20 hover:text-red-500 transition-all md:opacity-0 md:group-hover:opacity-100 cursor-pointer">
                        <Trash2 size={16} aria-hidden="true" />
                      </button>
                    </>
                  )}
                </div>
              </div>

              {/* ── Section sous-tâches expandée ── */}
              {isExpanded && (
                <div className="px-4 pb-4 border-t border-slate-50 dark:border-slate-800 pt-3 animate-in fade-in slide-in-from-top-1 duration-200">
                  {/* Barre de progression complète */}
                  {hasSubTasks && (
                    <div className="mb-3">
                      <SubTaskProgress subTasks={subTasks} />
                    </div>
                  )}
                  <SubTaskList
                    subTasks={subTasks}
                    onChange={next => handleSubTasksChange(op, next)}
                    parentId={op.id}
                    accentColor="amber"
                  />
                </div>
              )}
            </div>
          );
        }) : (
          <div className="flex flex-col items-center justify-center py-12 text-slate-400 dark:text-slate-500 bg-slate-50/50 dark:bg-slate-800/30 rounded-3xl border border-dashed border-slate-200 dark:border-slate-700 transition-colors animate-in zoom-in-95 duration-300">
            <div className="w-16 h-16 bg-white dark:bg-slate-800 rounded-full flex items-center justify-center shadow-sm mb-3 transition-colors">
              <Check size={32} className="text-emerald-400 dark:text-emerald-500" aria-hidden="true" />
            </div>
            <p className="text-sm font-bold text-slate-600 dark:text-slate-300">Aucune tâche requise</p>
            <p className="text-xs text-slate-400 dark:text-slate-500 mt-1">Tout est à jour ✨</p>
          </div>
        )}
      </div>

      <Toast toasts={toasts} onRemove={removeToast} />
    </>
  );
};

// Import manquant — icône CheckSquare
const CheckSquare = ({ size = 16, ...props }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...props}>
    <polyline points="9 11 12 14 22 4" />
    <path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11" />
  </svg>
);

export default Operations;