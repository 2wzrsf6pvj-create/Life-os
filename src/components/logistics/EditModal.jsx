import { ICONS } from '../../utils/icons';
import React, { useState, useEffect, useMemo } from 'react';
import DatePicker from '../shared/DatePicker';

const {
  X, Save, AlignLeft, History, Calendar, Tag, FileText, Edit3,
  Clock, Wrench, AlertCircle, Pin, Phone, Mail, CalendarDays, Pen, Stethoscope,
  Eye, Activity, Pill, Dumbbell, Syringe, Microscope, Landmark, Banknote, Shield,
  Scale, Radio, Building, Hammer, Sparkles, Truck, Key, Sofa, Leaf, Car, Bike,
  Fuel, Plane, Hotel, Train, Utensils, Film, Gift, Monitor, Smartphone, Lock,
  Cloud, Printer, School, Package, ShoppingBag, Undo, Folder, Camera, Thermometer,
  Users, Heart, ChevronLeft, ChevronRight,
} = ICONS;

const ICON_MAP = {
  alert: AlertCircle, pin: Pin, phone: Phone, mail: Mail, calendar: CalendarDays, pen: Pen,
  stethoscope: Stethoscope, eye: Eye, activity: Activity, pill: Pill, dumbbell: Dumbbell,
  syringe: Syringe, microscope: Microscope, landmark: Landmark, banknote: Banknote,
  shield: Shield, scale: Scale, radio: Radio, building: Building, hammer: Hammer,
  sparkles: Sparkles, truck: Truck, key: Key, sofa: Sofa, leaf: Leaf, car: Car,
  bike: Bike, fuel: Fuel, plane: Plane, hotel: Hotel, train: Train, utensils: Utensils,
  film: Film, gift: Gift, monitor: Monitor, smartphone: Smartphone, lock: Lock,
  cloud: Cloud, printer: Printer, school: School, package: Package, shoppingbag: ShoppingBag,
  piggybank: Banknote, tooth: Stethoscope, idcard: FileText, passport: FileText,
  baby: Users, paw: Heart, undo: Undo, folder: Folder, camera: Camera,
  thermometer: Thermometer, wrench: Wrench,
};

const CAT_STYLE = {
  'Logistique': { active: 'bg-amber-500 text-white border-amber-500',  hover: 'hover:border-amber-300 hover:text-amber-600',  emoji: '📦' },
  'Santé'     : { active: 'bg-rose-500 text-white border-rose-500',    hover: 'hover:border-rose-300 hover:text-rose-600',    emoji: '❤️' },
  'Finance'   : { active: 'bg-green-500 text-white border-green-500',  hover: 'hover:border-green-300 hover:text-green-600',  emoji: '💰' },
  'Famille'   : { active: 'bg-pink-500 text-white border-pink-500',    hover: 'hover:border-pink-300 hover:text-pink-600',    emoji: '👨‍👩‍👧' },
  'Travail'   : { active: 'bg-blue-500 text-white border-blue-500',    hover: 'hover:border-blue-300 hover:text-blue-600',    emoji: '💼' },
  'Bien-être' : { active: 'bg-teal-500 text-white border-teal-500',    hover: 'hover:border-teal-300 hover:text-teal-600',    emoji: '🌿' },
};

const EditModal = ({ editingItem, onClose, onSave }) => {
  const [formData,  setFormData]  = useState(editingItem?.data ?? null);
  const [isEditing, setIsEditing] = useState(false);

  useEffect(() => {
    if (editingItem) { setFormData(editingItem.data); setIsEditing(false); }
  }, [editingItem]);

  useEffect(() => {
    if (!editingItem) return;
    const handler = (e) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [editingItem, onClose]);

  if (!editingItem || !formData) return null;

  const { type }     = editingItem;
  const TaskIcon     = ICON_MAP[formData.icon] ?? null;
  const isLucideIcon = !!TaskIcon;

  const handleSubmit = (e) => {
    e.preventDefault();
    try { onSave(type, formData); } catch (err) { console.error('[EditModal]', err); }
  };

  const labelClass    = 'block text-[10px] font-black text-slate-500 dark:text-slate-400 uppercase tracking-widest mb-1.5';
  const inputClass    = (color = 'orange') =>
    `w-full p-3 bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-xl text-sm text-slate-800 dark:text-slate-200 outline-none focus:ring-2 focus:ring-${color}-100 dark:focus:ring-${color}-900/50 transition-colors`;
  const inputIconClass = (color = 'orange') =>
    `w-full pl-9 pr-3 py-3 bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-xl text-sm text-slate-800 dark:text-slate-200 outline-none focus:ring-2 focus:ring-${color}-100 dark:focus:ring-${color}-900/50 transition-colors`;

  const selectedCat = formData.category || 'Logistique';

  return (
    <div className="fixed inset-0 z-100 flex justify-end">
      <div className="absolute inset-0 bg-slate-900/20 dark:bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-300" onClick={onClose} aria-hidden="true" />
      <div className="relative w-full max-w-md h-full bg-white dark:bg-slate-900 shadow-2xl border-l border-slate-200 dark:border-slate-800 flex flex-col animate-in slide-in-from-right duration-300 transition-colors">

        {/* HEADER */}
        <div className="px-6 py-5 border-b border-slate-100 dark:border-slate-800 flex justify-between items-center bg-slate-50/50 dark:bg-slate-800/30 transition-colors">
          <div className="flex items-center gap-3">
            <div className={`w-11 h-11 rounded-2xl flex items-center justify-center shadow-sm ${type === 'Tâche' ? 'bg-amber-50 dark:bg-amber-900/20' : 'bg-blue-50 dark:bg-blue-900/20'}`}>
              {isLucideIcon ? <TaskIcon size={20} className={type === 'Tâche' ? 'text-amber-500' : 'text-blue-500'} aria-hidden="true" />
                            : <span className="text-lg">{formData.icon || '📌'}</span>}
            </div>
            <div>
              <h3 className="font-black text-slate-800 dark:text-white text-lg tracking-tight leading-none">
                {type === 'Tâche' ? (formData.task || 'Tâche') : (formData.item || 'Article')}
              </h3>
              <p className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest mt-0.5">
                {type === 'Tâche' ? (CAT_STYLE[selectedCat] ? `${CAT_STYLE[selectedCat].emoji} ${selectedCat}` : selectedCat) : 'Article'}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button type="button" onClick={() => setIsEditing(v => !v)}
              aria-label={isEditing ? 'Mode visualisation' : 'Mode édition'}
              className={`p-2 rounded-full transition-all ${isEditing ? 'bg-amber-100 dark:bg-amber-900/30 text-amber-600 dark:text-amber-400' : 'hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-400 dark:text-slate-500'}`}>
              {isEditing ? <Eye size={18} aria-hidden="true" /> : <Edit3 size={18} aria-hidden="true" />}
            </button>
            <button type="button" onClick={onClose} aria-label="Fermer"
              className="p-2 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-full text-slate-400 dark:text-slate-500 transition-colors">
              <X size={20} aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* BODY */}
        <div className="flex-1 overflow-y-auto p-6">

          {/* MODE VISUALISATION */}
          {!isEditing && (
            <div className="space-y-5 animate-in fade-in duration-200">
              <div className="space-y-3">
                {(formData.due || formData.deadline) && (
                  <div className="flex items-center gap-3 p-3 bg-amber-50 dark:bg-amber-900/20 rounded-xl border border-amber-100 dark:border-amber-800/30">
                    <Calendar size={15} className="text-amber-500 shrink-0" />
                    <div>
                      <p className="text-[10px] font-black text-amber-500 uppercase tracking-widest">Échéance</p>
                      <p className="text-sm font-bold text-slate-800 dark:text-slate-200">
                        {new Date((formData.due || formData.deadline) + 'T00:00:00').toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}
                        {formData.scheduledTime && <span className="ml-2 text-amber-500">à {formData.scheduledTime}</span>}
                      </p>
                    </div>
                  </div>
                )}
                {formData.category && (
                  <div className="flex items-center gap-3 p-3 bg-slate-50 dark:bg-slate-800/50 rounded-xl border border-slate-100 dark:border-slate-700/50">
                    <Tag size={15} className="text-slate-400 shrink-0" />
                    <div>
                      <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Catégorie</p>
                      <p className="text-sm font-bold text-slate-700 dark:text-slate-200">
                        {CAT_STYLE[formData.category] ? `${CAT_STYLE[formData.category].emoji} ${formData.category}` : formData.category}
                      </p>
                    </div>
                  </div>
                )}
                {formData.linkedContactName && (
                  <div className="flex items-center gap-3 p-3 bg-slate-50 dark:bg-slate-800/50 rounded-xl border border-slate-100 dark:border-slate-700/50">
                    <Users size={15} className="text-slate-400 shrink-0" />
                    <div>
                      <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Contact lié</p>
                      <p className="text-sm font-bold text-slate-700 dark:text-slate-200">{formData.linkedContactName}</p>
                    </div>
                  </div>
                )}
                {(formData.cycle > 0) && (
                  <div className="flex items-center gap-3 p-3 bg-slate-50 dark:bg-slate-800/50 rounded-xl border border-slate-100 dark:border-slate-700/50">
                    <Clock size={15} className="text-slate-400 shrink-0" />
                    <div>
                      <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Récurrence</p>
                      <p className="text-sm font-bold text-slate-700 dark:text-slate-200">
                        {formData.cycle >= 365 ? `${Math.round(formData.cycle/365)} an${formData.cycle >= 730 ? 's' : ''}` : formData.cycle >= 30 ? `${Math.round(formData.cycle/30)} mois` : `${formData.cycle} jours`}
                      </p>
                    </div>
                  </div>
                )}
                {formData.duration > 0 && (
                  <div className="flex items-center gap-3 p-3 bg-slate-50 dark:bg-slate-800/50 rounded-xl border border-slate-100 dark:border-slate-700/50">
                    <Clock size={15} className="text-slate-400 shrink-0" />
                    <div>
                      <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Durée estimée</p>
                      <p className="text-sm font-bold text-slate-700 dark:text-slate-200">
                        {formData.duration >= 60 ? `${Math.floor(formData.duration/60)}h${formData.duration%60 ? ` ${formData.duration%60}min` : ''}` : `${formData.duration} min`}
                      </p>
                    </div>
                  </div>
                )}
                {formData.notes && (
                  <div className="flex items-start gap-3 p-3 bg-slate-50 dark:bg-slate-800/50 rounded-xl border border-slate-100 dark:border-slate-700/50">
                    <AlignLeft size={15} className="text-slate-400 shrink-0 mt-0.5" />
                    <div>
                      <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Notes</p>
                      <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed whitespace-pre-wrap">{formData.notes}</p>
                    </div>
                  </div>
                )}
              </div>
              {(formData.history || []).length > 0 && (
                <div>
                  <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-3 flex items-center gap-2">
                    <History size={12} /> Historique ({formData.history.length})
                  </h4>
                  <div className="space-y-2">
                    {[...(formData.history || [])].reverse().slice(0, 5).map((entry, i) => (
                      <div key={i} className="flex items-center gap-3 px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-100 dark:border-slate-700/50 text-xs">
                        <span className="w-2 h-2 rounded-full bg-emerald-400 shrink-0" />
                        <span className="text-slate-600 dark:text-slate-300 font-medium">{entry}</span>
                      </div>
                    ))}
                    {formData.history.length > 5 && <p className="text-[10px] text-slate-400 text-center">+ {formData.history.length - 5} autre(s)</p>}
                  </div>
                </div>
              )}
              <button type="button" onClick={() => setIsEditing(true)}
                className="w-full py-3 border-2 border-dashed border-slate-200 dark:border-slate-700 text-slate-400 dark:text-slate-500 rounded-xl text-sm font-bold hover:border-amber-300 dark:hover:border-amber-700 hover:text-amber-500 dark:hover:text-amber-400 transition-all flex items-center justify-center gap-2 cursor-pointer">
                <Edit3 size={15} /> Modifier cette tâche
              </button>
            </div>
          )}

          {/* MODE ÉDITION */}
          {isEditing && (
          <form id="edit-form" onSubmit={handleSubmit} className="space-y-7 animate-in fade-in duration-200">

            {type === 'Article' && (
              <div className="space-y-4">
                <h4 className="text-[10px] font-black text-blue-500 uppercase tracking-widest border-b border-blue-100 dark:border-blue-900/30 pb-2 flex items-center gap-2">
                  <FileText size={12} aria-hidden="true" /> Infos
                </h4>
                <div>
                  <label htmlFor="edit-item" className={labelClass}>Nom de l'article</label>
                  <input id="edit-item" required value={formData.item || ''}
                    onChange={e => setFormData({ ...formData, item: e.target.value })}
                    className={inputClass('blue') + ' font-bold'} />
                </div>
                <div>
                  <label htmlFor="edit-category" className={labelClass}>Rayon / Catégorie</label>
                  <div className="relative">
                    <Tag size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" aria-hidden="true" />
                    <input id="edit-category" value={formData.category || ''}
                      onChange={e => setFormData({ ...formData, category: e.target.value })}
                      className={inputIconClass('blue')} />
                  </div>
                </div>
              </div>
            )}

            {type === 'Tâche' && (
              <>
                <div className="space-y-4">
                  <h4 className="text-[10px] font-black text-amber-500 uppercase tracking-widest border-b border-amber-100 dark:border-amber-900/30 pb-2 flex items-center gap-2">
                    <FileText size={12} aria-hidden="true" /> Infos Principales
                  </h4>
                  <div>
                    <label htmlFor="edit-task" className={labelClass}>Nom de la tâche</label>
                    <input id="edit-task" required value={formData.task || ''}
                      onChange={e => setFormData({ ...formData, task: e.target.value })}
                      className={inputClass('amber') + ' font-bold'} />
                  </div>
                  <div role="group" aria-labelledby="edit-cat-label">
                    <p id="edit-cat-label" className={labelClass}>Catégorie de vie</p>
                    <div className="flex flex-wrap gap-2 mt-1">
                      {Object.entries(CAT_STYLE).map(([cat, style]) => (
                        <button key={cat} type="button" onClick={() => setFormData({ ...formData, category: cat })}
                          className={'px-3 py-1.5 rounded-xl text-xs font-bold border transition-all flex items-center gap-1.5 ' + (
                            selectedCat === cat ? style.active + ' shadow-sm scale-105'
                            : 'bg-slate-50 dark:bg-slate-800/50 text-slate-500 dark:text-slate-400 border-slate-200 dark:border-slate-700 ' + style.hover
                          )}>
                          <span aria-hidden="true">{style.emoji}</span>{cat}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="space-y-4">
                  <h4 className="text-[10px] font-black text-orange-500 uppercase tracking-widest border-b border-orange-100 dark:border-orange-900/30 pb-2 flex items-center gap-2">
                    <Calendar size={12} aria-hidden="true" /> Planification
                  </h4>

                  {/* Date — DatePicker partagé */}
                  <div>
                    <label className={labelClass}>Date prévue <span className="font-normal normal-case tracking-normal text-slate-400">(optionnel)</span></label>
                    <DatePicker value={formData.due || ''} onChange={val => setFormData({ ...formData, due: val })} />
                  </div>

                  {/* Heure */}
                  <div>
                    <label htmlFor="edit-scheduled-time" className={labelClass}>
                      Heure <span className="font-normal normal-case tracking-normal text-slate-400 ml-1">(optionnel)</span>
                    </label>
                    <div className="flex items-center gap-3">
                      <div className="relative flex-1">
                        <Clock size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-orange-400 pointer-events-none" aria-hidden="true" />
                        <input id="edit-scheduled-time" type="time" value={formData.scheduledTime || ''}
                          onChange={e => setFormData({ ...formData, scheduledTime: e.target.value || undefined })}
                          className={inputIconClass('orange')} />
                      </div>
                      {formData.scheduledTime && (
                        <button type="button" onClick={() => setFormData({ ...formData, scheduledTime: undefined })}
                          className="px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-400 hover:text-rose-500 hover:border-rose-200 transition-all text-xs font-bold">
                          Retirer
                        </button>
                      )}
                    </div>
                    {formData.scheduledTime && formData.duration && (
                      <p className="text-[10px] text-orange-500 dark:text-orange-400 mt-1.5 flex items-center gap-1">
                        <Clock size={10} aria-hidden="true" /> Bloc de {formData.duration} min à {formData.scheduledTime} dans la timeline
                      </p>
                    )}
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label htmlFor="edit-duration" className={labelClass}>Durée (min)</label>
                      <div className="relative">
                        <Clock size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" aria-hidden="true" />
                        <input id="edit-duration" type="number" min="1" value={formData.duration || ''}
                          onChange={e => setFormData({ ...formData, duration: parseInt(e.target.value, 10) || '' })}
                          className={inputIconClass('orange')} placeholder="Ex: 30" />
                      </div>
                    </div>
                    <div>
                      <label htmlFor="edit-cost" className={labelClass}>Coût (€)</label>
                      <div className="relative">
                        <Banknote size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" aria-hidden="true" />
                        <input id="edit-cost" type="number" step="0.01" min="0" value={formData.cost || ''}
                          onChange={e => setFormData({ ...formData, cost: parseFloat(e.target.value) || '' })}
                          className={inputIconClass('orange')} placeholder="Ex: 50" />
                      </div>
                    </div>
                  </div>

                  <div>
                    <label htmlFor="edit-contact" className={labelClass}>Contact</label>
                    <div className="relative">
                      <Smartphone size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" aria-hidden="true" />
                      <input id="edit-contact" value={formData.contact || ''}
                        onChange={e => setFormData({ ...formData, contact: e.target.value })}
                        className={inputIconClass('orange')} placeholder="Numéro, email, nom..." />
                    </div>
                  </div>
                </div>
              </>
            )}

            <div className="space-y-3">
              <h4 className="text-[10px] font-black text-emerald-500 uppercase tracking-widest border-b border-emerald-100 dark:border-emerald-900/30 pb-2 flex items-center gap-2">
                <AlignLeft size={12} aria-hidden="true" /> Notes & Références
              </h4>
              <label htmlFor="edit-notes" className="sr-only">Notes et références</label>
              <textarea id="edit-notes" rows={3} value={formData.notes || ''}
                onChange={e => setFormData({ ...formData, notes: e.target.value })}
                placeholder="Références, informations utiles..."
                className="w-full p-4 bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-xl text-sm text-slate-800 dark:text-slate-200 outline-none focus:ring-2 focus:ring-emerald-100 dark:focus:ring-emerald-900/50 transition-colors resize-none placeholder:text-slate-400" />
            </div>

            {type === 'Tâche' && formData.history?.length > 0 && (
              <div className="space-y-3">
                <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-widest border-b border-slate-100 dark:border-slate-800 pb-2 flex items-center gap-2">
                  <History size={12} aria-hidden="true" /> Historique
                </h4>
                <div className="space-y-1.5 max-h-40 overflow-y-auto">
                  {[...formData.history].reverse().map((dateStr, i) => (
                    <div key={dateStr} className={'flex items-center gap-3 px-3 py-2 rounded-xl text-sm ' + (
                      i === 0 ? 'bg-amber-50 dark:bg-amber-900/20 text-amber-700 dark:text-amber-400 font-semibold' : 'text-slate-500 dark:text-slate-400'
                    )}>
                      <span className={'w-1.5 h-1.5 rounded-full shrink-0 ' + (i === 0 ? 'bg-amber-400' : 'bg-slate-300 dark:bg-slate-600')} aria-hidden="true" />
                      {i === 0 ? 'Dernière fois : ' : ''}
                      {new Date(dateStr).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' })}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </form>
          )}
        </div>

        {/* FOOTER */}
        <div className="p-6 border-t border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-900 transition-colors">
          {isEditing && (
            <button type="submit" form="edit-form"
              className="w-full py-4 bg-slate-900 dark:bg-orange-600 text-white rounded-xl font-bold hover:bg-slate-800 dark:hover:bg-orange-700 active:scale-95 transition-all flex items-center justify-center gap-2 shadow-lg shadow-slate-900/20 dark:shadow-orange-900/20">
              <Save size={18} aria-hidden="true" /> Sauvegarder
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

export default EditModal;