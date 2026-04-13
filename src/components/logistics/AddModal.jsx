import React, { useState, useEffect, useRef, useMemo } from 'react';
import { ICONS } from '../../utils/icons';
import DatePicker from '../shared/DatePicker';
import SubTaskList, { SubTaskProgress } from '../shared/SubTaskList';

const {
  X, Save, Plus, ChevronDown, Wrench,
  AlertCircle, Pin, Phone, Mail, CalendarDays, Pen, Stethoscope, Eye, Activity,
  Pill, Dumbbell, Syringe, Microscope, Landmark, Banknote, Shield, Scale, Radio,
  Building, Hammer, Sparkles, Truck, Key, Sofa, Leaf, Car, Bike, Fuel, Plane,
  Hotel, Train, Utensils, Film, Gift, Monitor, Smartphone, Lock, Cloud, Printer,
  School, Package, ShoppingBag, Undo, Folder, Camera, FileText, Thermometer,
  Users, Heart, Clock, RotateCcw,
} = ICONS;

const DRAFT_KEY = 'life_os_modal_draft_task';

const ARTICLE_ICONS  = { Cuisine: '🥘', SDB: '🫧', Maison: '🏠', Tech: '🔌', Jardin: '🪴', Véhicule: '🚗', Santé: '💊', Divers: '📦' };
const DOCUMENT_ICONS = { Facture: '💶', Contrat: '✍️', Identité: '🪪', Appel: '📞' };

const TASK_KEYWORD_RULES = [
  { keywords: ['urgent', 'urgence', 'priorité', 'immédiat', 'critique'],                              icon: 'alert' },
  { keywords: ['à faire', 'todo', 'penser', 'ne pas oublier'],                                        icon: 'pin' },
  { keywords: ['appel', 'téléphone', 'appeler', 'appelle', 'rappeler', 'rappel', 'hotline'],          icon: 'phone' },
  { keywords: ['email', 'mail', 'courriel', 'envoyer', 'message', 'courrier', 'lettre'],              icon: 'mail' },
  { keywords: ['réunion', 'meeting', 'rendez-vous', 'rdv', 'entretien', 'conférence', 'call'],        icon: 'calendar' },
  { keywords: ['signature', 'signer', 'valider', 'approuver', 'confirmer'],                           icon: 'pen' },
  { keywords: ['médecin', 'docteur', 'médical', 'consultation', 'généraliste'],                       icon: 'stethoscope' },
  { keywords: ['dentiste', 'orthodontiste', 'dent'],                                                  icon: 'tooth' },
  { keywords: ['ophtalmo', 'opticien', 'lunettes', 'vision', 'yeux'],                                 icon: 'eye' },
  { keywords: ['kiné', 'ostéo', 'physio', 'massage', 'séance'],                                      icon: 'activity' },
  { keywords: ['pharmacie', 'médicament', 'ordonnance', 'traitement', 'pilule'],                      icon: 'pill' },
  { keywords: ['sport', 'salle', 'gym', 'fitness', 'musculation'],                                   icon: 'dumbbell' },
  { keywords: ['vaccin', 'vaccination'],                                                               icon: 'syringe' },
  { keywords: ['analyse', 'prise de sang', 'bilan', 'radio', 'irm'],                                  icon: 'microscope' },
  { keywords: ['impôts', 'déclaration', 'fiscal', 'tva', 'urssaf'],                                   icon: 'landmark' },
  { keywords: ['banque', 'virement', 'paiement', 'facture', 'remboursement'],                         icon: 'banknote' },
  { keywords: ['assurance', 'mutuelle', 'sinistre', 'renouvellement'],                                icon: 'shield' },
  { keywords: ['avocat', 'juridique', 'tribunal', 'notaire', 'litige'],                               icon: 'scale' },
  { keywords: ['retraite', 'pension', 'cpf', 'formation'],                                            icon: 'piggybank' },
  { keywords: ['abonnement', 'résiliation', 'netflix', 'spotify', 'forfait'],                         icon: 'radio' },
  { keywords: ['loyer', 'bail', 'quittance', 'locataire'],                                            icon: 'building' },
  { keywords: ['crédit', 'prêt', 'emprunt', 'mensualité'],                                            icon: 'piggybank' },
  { keywords: ['plombier', 'plomberie', 'fuite', 'robinet'],                                          icon: 'wrench' },
  { keywords: ['électricien', 'électricité', 'disjoncteur'],                                          icon: 'zap' },
  { keywords: ['chauffage', 'chaudière', 'radiateur', 'clim'],                                        icon: 'thermometer' },
  { keywords: ['peinture', 'rénovation', 'travaux', 'chantier'],                                      icon: 'hammer' },
  { keywords: ['ménage', 'nettoyage', 'nettoyer', 'aspirateur', 'ranger'],                            icon: 'sparkles' },
  { keywords: ['déménagement', 'déménager', 'carton', 'emménager'],                                   icon: 'truck' },
  { keywords: ['clé', 'serrure', 'serrurier', 'verrou'],                                              icon: 'key' },
  { keywords: ['meuble', 'ikea', 'montage', 'assembler'],                                             icon: 'sofa' },
  { keywords: ['jardin', 'jardinage', 'tonte', 'pelouse'],                                            icon: 'leaf' },
  { keywords: ['voiture', 'révision', 'auto', 'contrôle technique', 'garage'],                        icon: 'car' },
  { keywords: ['moto', 'scooter', 'deux-roues'],                                                      icon: 'bike' },
  { keywords: ['vélo', 'trottinette', 'vtt'],                                                         icon: 'bike' },
  { keywords: ['carburant', 'essence', 'gazole'],                                                     icon: 'fuel' },
  { keywords: ['parking', 'amende', 'contravention'],                                                 icon: 'parking' },
  { keywords: ['permis', 'auto-école', 'conduite'],                                                   icon: 'idcard' },
  { keywords: ['voyage', 'billet', 'avion', 'réservation', 'vacances'],                               icon: 'plane' },
  { keywords: ['passeport', 'visa', 'carte identité'],                                                 icon: 'passport' },
  { keywords: ['hôtel', 'airbnb', 'hébergement'],                                                     icon: 'hotel' },
  { keywords: ['train', 'sncf', 'tgv', 'ter'],                                                        icon: 'train' },
  { keywords: ['restaurant', 'dîner', 'déjeuner', 'repas'],                                           icon: 'utensils' },
  { keywords: ['cinéma', 'concert', 'spectacle', 'théâtre'],                                          icon: 'film' },
  { keywords: ['cadeau', 'anniversaire', 'fête', 'noël'],                                             icon: 'gift' },
  { keywords: ['ordinateur', 'informatique', 'logiciel', 'wifi'],                                     icon: 'monitor' },
  { keywords: ['téléphone portable', 'smartphone', 'iphone'],                                         icon: 'smartphone' },
  { keywords: ['mot de passe', 'sécurité', 'connexion'],                                              icon: 'lock' },
  { keywords: ['sauvegarde', 'backup', 'cloud', 'stockage'],                                          icon: 'cloud' },
  { keywords: ['imprimante', 'scanner', 'imprimer'],                                                  icon: 'printer' },
  { keywords: ['enfant', 'école', 'parent', 'carnet', 'bulletin'],                                    icon: 'school' },
  { keywords: ['crèche', 'nounou', 'baby-sitter', 'garde'],                                           icon: 'baby' },
  { keywords: ['animaux', 'chien', 'chat', 'vétérinaire'],                                            icon: 'paw' },
  { keywords: ['livraison', 'colis', 'colissimo', 'chronopost'],                                      icon: 'package' },
  { keywords: ['course', 'achat', 'commande', 'acheter', 'shopping'],                                 icon: 'shoppingbag' },
  { keywords: ['retour', 'échange', 'sav'],                                                           icon: 'undo' },
  { keywords: ['document', 'formulaire', 'dossier', 'papier'],                                        icon: 'folder' },
  { keywords: ['scan', 'scanner', 'numériser'],                                                       icon: 'camera' },
];

const getTaskIcon = (taskName = '') => {
  const norm = taskName.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  for (const rule of TASK_KEYWORD_RULES) {
    if (rule.keywords.some(kw => norm.includes(kw.normalize('NFD').replace(/[\u0300-\u036f]/g, '')))) return rule.icon;
  }
  return 'wrench';
};

const getAutoIcon = (type, category, docTypeOrTaskName) => {
  if (type === 'Article')  return ARTICLE_ICONS[category] ?? '📦';
  if (type === 'Tâche')    return getTaskIcon(docTypeOrTaskName);
  if (type === 'Document') return DOCUMENT_ICONS[docTypeOrTaskName] ?? '📄';
  return '📌';
};

// ── COMBOBOX ─────────────────────────────────────────────────────────────────
const SmartSelect = ({ id, value, onChange, options, placeholder }) => {
  const [inputVal, setInputVal] = useState(value || '');
  const [isOpen,   setIsOpen]   = useState(false);
  const wrapRef = useRef(null);
  const listId  = `${id}-list`;

  useEffect(() => setInputVal(value || ''), [value]);
  useEffect(() => {
    const h = (e) => { if (wrapRef.current && !wrapRef.current.contains(e.target)) setIsOpen(false); };
    document.addEventListener('mousedown', h);
    return () => document.removeEventListener('mousedown', h);
  }, []);

  const available   = options.filter(o => o.toLowerCase().includes(inputVal.toLowerCase()));
  const handleSelect = (val) => { setInputVal(val); onChange(val); setIsOpen(false); };

  return (
    <div className="relative" ref={wrapRef}>
      <div className="relative">
        <input id={id} type="text" role="combobox" aria-expanded={isOpen}
          aria-autocomplete="list" aria-controls={listId}
          value={inputVal}
          onChange={e => { setInputVal(e.target.value); onChange(e.target.value); setIsOpen(true); }}
          onFocus={() => setIsOpen(true)}
          onKeyDown={e => {
            if (e.key === 'Enter') { e.preventDefault(); if (available.length) handleSelect(available[0]); else if (inputVal) handleSelect(inputVal); }
            if (e.key === 'Escape') setIsOpen(false);
          }}
          placeholder={placeholder}
          className="w-full p-3 pr-10 bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-xl text-sm text-slate-800 dark:text-slate-200 focus:ring-2 focus:ring-orange-100 outline-none transition-all placeholder:text-slate-400"
        />
        <button type="button" tabIndex={-1} aria-hidden="true" onClick={() => setIsOpen(o => !o)}
          className="absolute right-0 top-0 bottom-0 px-3 flex items-center text-slate-400 cursor-pointer">
          <ChevronDown size={16} className={`transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`} />
        </button>
      </div>
      {isOpen && (available.length > 0 || inputVal) && (
        <div id={listId} role="listbox"
          className="absolute top-[calc(100%+4px)] left-0 right-0 z-[100] bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl shadow-xl max-h-48 overflow-y-auto animate-in fade-in slide-in-from-top-1 duration-150">
          {available.map(opt => (
            <button key={opt} type="button" role="option" aria-selected={inputVal === opt}
              onClick={() => handleSelect(opt)}
              className="w-full text-left px-4 py-2.5 hover:bg-slate-50 dark:hover:bg-slate-700 text-sm text-slate-700 dark:text-slate-300 font-medium border-b border-slate-100 dark:border-slate-700/50 last:border-0 transition-colors cursor-pointer">
              {opt}
            </button>
          ))}
          {inputVal && !options.includes(inputVal) && (
            <button type="button" role="option" aria-selected={false} onClick={() => handleSelect(inputVal)}
              className="w-full text-left px-4 py-2.5 hover:bg-orange-50 dark:hover:bg-orange-900/20 text-sm text-orange-600 dark:text-orange-400 font-bold flex items-center gap-2 transition-colors cursor-pointer">
              <Plus size={14} /> Créer "{inputVal}"
            </button>
          )}
        </div>
      )}
    </div>
  );
};

// ── CONSTANTES ────────────────────────────────────────────────────────────────
const CAT_STYLE = {
  'Logistique': { active: 'bg-amber-500 text-white border-amber-500',  hover: 'hover:border-amber-300 hover:text-amber-600',  emoji: '📦' },
  'Santé'     : { active: 'bg-rose-500 text-white border-rose-500',    hover: 'hover:border-rose-300 hover:text-rose-600',    emoji: '❤️' },
  'Finance'   : { active: 'bg-green-500 text-white border-green-500',  hover: 'hover:border-green-300 hover:text-green-600',  emoji: '💰' },
  'Famille'   : { active: 'bg-pink-500 text-white border-pink-500',    hover: 'hover:border-pink-300 hover:text-pink-600',    emoji: '👨‍👩‍👧' },
  'Travail'   : { active: 'bg-blue-500 text-white border-blue-500',    hover: 'hover:border-blue-300 hover:text-blue-600',    emoji: '💼' },
  'Bien-être' : { active: 'bg-teal-500 text-white border-teal-500',    hover: 'hover:border-teal-300 hover:text-teal-600',    emoji: '🌿' },
};

const ICON_MAP = {
  alert: AlertCircle, pin: Pin, phone: Phone, mail: Mail,
  calendar: CalendarDays, pen: Pen, stethoscope: Stethoscope,
  eye: Eye, activity: Activity, pill: Pill, dumbbell: Dumbbell,
  syringe: Syringe, microscope: Microscope, landmark: Landmark,
  banknote: Banknote, shield: Shield, scale: Scale, radio: Radio,
  building: Building, hammer: Hammer, sparkles: Sparkles, truck: Truck,
  key: Key, sofa: Sofa, leaf: Leaf, car: Car, bike: Bike,
  fuel: Fuel, plane: Plane, hotel: Hotel, train: Train,
  utensils: Utensils, film: Film, gift: Gift, monitor: Monitor,
  smartphone: Smartphone, lock: Lock, cloud: Cloud, printer: Printer,
  school: School, package: Package, shoppingbag: ShoppingBag,
  piggybank: Banknote, tooth: Stethoscope, idcard: FileText,
  passport: FileText, baby: Users, paw: Heart,
  undo: Undo, folder: Folder, camera: Camera, thermometer: Thermometer,
  wrench: Wrench,
};

const ICON_LABELS = {
  alert: 'Urgent', pin: 'À faire', phone: 'Appel', mail: 'Email',
  calendar: 'Rendez-vous', pen: 'Signature', stethoscope: 'Médecin',
  eye: 'Ophtalmologue', activity: 'Kiné / Sport', pill: 'Pharmacie',
  dumbbell: 'Sport', syringe: 'Vaccin', microscope: 'Analyse',
  landmark: 'Impôts', banknote: 'Banque', shield: 'Assurance',
  scale: 'Juridique', radio: 'Abonnement', building: 'Loyer',
  wrench: 'Maintenance', hammer: 'Travaux', sparkles: 'Ménage',
  truck: 'Déménagement', key: 'Serrure', sofa: 'Meuble',
  leaf: 'Jardin', car: 'Voiture', bike: 'Vélo / Moto',
  fuel: 'Carburant', plane: 'Voyage', hotel: 'Hébergement',
  train: 'Train', utensils: 'Restaurant', film: 'Loisirs',
  gift: 'Cadeau', monitor: 'Informatique', smartphone: 'Mobile',
  lock: 'Sécurité', cloud: 'Sauvegarde', printer: 'Imprimante',
  school: 'École', package: 'Livraison', shoppingbag: 'Courses',
  folder: 'Document', thermometer: 'Chauffage',
};

// ── CONTACTS RÉACTIFS ─────────────────────────────────────────────────────────
const useNetworkContacts = () => {
  const [contacts, setContacts] = useState(() => {
    try {
      const raw = localStorage.getItem('life_os_contacts_v2');
      return raw ? JSON.parse(raw).filter(c => c?.id && c?.name) : [];
    } catch { return []; }
  });
  useEffect(() => {
    const handler = () => {
      try {
        const raw = localStorage.getItem('life_os_contacts_v2');
        setContacts(raw ? JSON.parse(raw).filter(c => c?.id && c?.name) : []);
      } catch { setContacts([]); }
    };
    window.addEventListener('storage', handler);
    return () => window.removeEventListener('storage', handler);
  }, []);
  return contacts;
};

// ── FORMULAIRE TÂCHE ──────────────────────────────────────────────────────────
const TaskForm = ({ formData, setFormData, labelClass, inputClass }) => {
  const [showExtra,      setShowExtra]      = useState(false);
  const [showSubTasks,   setShowSubTasks]   = useState(false);
  const [contactSearch,  setContactSearch]  = useState('');
  const [contactOpen,    setContactOpen]    = useState(false);
  const contactRef      = useRef(null);
  const networkContacts = useNetworkContacts();

  useEffect(() => {
    const h = (e) => { if (contactRef.current && !contactRef.current.contains(e.target)) setContactOpen(false); };
    document.addEventListener('mousedown', h);
    return () => document.removeEventListener('mousedown', h);
  }, []);

  // Ouvre automatiquement si des sous-tâches existent déjà
  useEffect(() => {
    if (formData.subTasks?.length) setShowSubTasks(true);
  }, []);

  const filteredContacts = networkContacts.filter(c =>
    c.name.toLowerCase().includes(contactSearch.toLowerCase()) ||
    (c.role || '').toLowerCase().includes(contactSearch.toLowerCase())
  );
  const selectedContact = networkContacts.find(c => c.id === formData.linkedContactId);
  const iconKey     = getTaskIcon(formData.task || '');
  const PreviewIcon = ICON_MAP[iconKey] ?? Wrench;
  const selectedCat = formData.category || 'Logistique';
  const hasDate     = !!formData.due;
  const subTasks    = formData.subTasks || [];

  return (
    <>
      {/* Nom de la tâche */}
      <div className="animate-in fade-in slide-in-from-top-1 duration-200">
        <label htmlFor="add-task" className={labelClass}>Tâche à effectuer</label>
        <div className="relative">
          <input id="add-task" required autoFocus value={formData.task || ''}
            onChange={e => setFormData({ ...formData, task: e.target.value })}
            className={inputClass('amber') + ' pr-12'}
            placeholder="Ex: Détartrage machine à café..." />
          <div className="absolute right-3 top-1/2 -translate-y-1/2 w-7 h-7 rounded-lg bg-amber-50 dark:bg-amber-900/20 flex items-center justify-center">
            <PreviewIcon size={14} className="text-amber-500" aria-hidden="true" />
          </div>
        </div>
        {formData.task && (
          <p className="text-[10px] text-slate-400 mt-1 flex items-center gap-1.5 animate-in fade-in duration-150">
            <PreviewIcon size={10} className="text-amber-400" />
            <span className="text-amber-500 font-bold">{ICON_LABELS[iconKey] || 'Tâche'}</span>
          </p>
        )}
      </div>

      {/* Catégorie */}
      <div role="group" aria-labelledby="modal-category-label">
        <p id="modal-category-label" className={labelClass}>Catégorie de vie</p>
        <div className="flex flex-wrap gap-2 mt-1">
          {Object.entries(CAT_STYLE).map(([cat, style]) => (
            <button key={cat} type="button" onClick={() => setFormData({ ...formData, category: cat })}
              className={"px-3 py-1.5 rounded-xl text-xs font-bold border transition-all flex items-center gap-1.5 cursor-pointer " + (
                selectedCat === cat
                  ? style.active + ' shadow-sm scale-105'
                  : 'bg-slate-50 dark:bg-slate-800/50 text-slate-500 dark:text-slate-400 border-slate-200 dark:border-slate-700 ' + style.hover
              )}>
              <span aria-hidden="true">{style.emoji}</span>{cat}
            </button>
          ))}
        </div>
      </div>

      {/* Date */}
      <div>
        <label className={labelClass}>
          Date prévue <span className="font-normal normal-case tracking-normal text-slate-400">(optionnel)</span>
        </label>
        <DatePicker value={formData.due || ''} onChange={val => setFormData({ ...formData, due: val })} accentColor="amber" />
      </div>

      {/* Heure */}
      <div>
        <label htmlFor="add-scheduled-time" className={labelClass}>
          Heure <span className="font-normal normal-case tracking-normal text-slate-400">(optionnel)</span>
        </label>
        <div className={`flex items-center gap-3 transition-opacity duration-200 ${!hasDate ? 'opacity-50' : ''}`}>
          <div className="relative flex-1">
            <Clock size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-amber-400 pointer-events-none" />
            <input id="add-scheduled-time" type="time" value={formData.scheduledTime || ''}
              disabled={!hasDate}
              onChange={e => setFormData({ ...formData, scheduledTime: e.target.value || undefined })}
              className={`w-full pl-9 pr-3 py-3 bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-xl text-sm text-slate-800 dark:text-slate-200 outline-none focus:ring-2 focus:ring-amber-100 transition-all ${!hasDate ? 'cursor-not-allowed' : ''}`} />
          </div>
          {formData.scheduledTime && (
            <button type="button" onClick={() => setFormData({ ...formData, scheduledTime: undefined })}
              className="px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-400 hover:text-rose-500 hover:border-rose-200 transition-all text-xs font-bold animate-in fade-in duration-150 cursor-pointer">
              Retirer
            </button>
          )}
        </div>
        {!hasDate && (
          <p className="text-[10px] text-slate-400 mt-1.5 flex items-center gap-1.5">
            <Clock size={9} className="text-slate-300" />
            Choisis d'abord une date pour définir l'heure
          </p>
        )}
      </div>

      {/* ── SOUS-TÂCHES ── */}
      <div className="space-y-2">
        <button
          type="button"
          onClick={() => setShowSubTasks(v => !v)}
          className="flex items-center gap-2 text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest hover:text-amber-600 dark:hover:text-amber-400 transition-colors cursor-pointer w-full"
        >
          <ChevronDown
            size={12}
            className={`transition-transform duration-200 ${showSubTasks ? 'rotate-180' : ''}`}
            aria-hidden="true"
          />
          Sous-tâches
          {subTasks.length > 0 && (
            <span className="ml-1 px-1.5 py-0.5 bg-amber-100 dark:bg-amber-900/30 text-amber-600 dark:text-amber-400 rounded-md text-[9px] font-black">
              {subTasks.filter(s => s.done).length}/{subTasks.length}
            </span>
          )}
        </button>

        {showSubTasks && (
          <div className="animate-in fade-in slide-in-from-top-1 duration-150 pl-1">
            {subTasks.length > 0 && (
              <div className="mb-3">
                <SubTaskProgress subTasks={subTasks} />
              </div>
            )}
            <SubTaskList
              subTasks={subTasks}
              onChange={next => setFormData({ ...formData, subTasks: next })}
              parentId={formData.id || 'new'}
              accentColor="amber"
            />
          </div>
        )}
      </div>

      {/* Contact lié */}
      <div ref={contactRef} className="relative">
        <label className={labelClass}>Contact lié <span className="font-normal normal-case tracking-normal text-slate-400">(optionnel)</span></label>
        {networkContacts.length === 0 ? (
          <p className="text-xs text-slate-400 italic py-2 px-1">Aucun contact dans le Réseau.</p>
        ) : (
          <>
            <button type="button" onClick={() => setContactOpen(o => !o)}
              className={"w-full flex items-center gap-2 p-3 rounded-xl border text-sm text-left transition-all cursor-pointer " + (
                contactOpen
                  ? 'border-amber-400 ring-2 ring-amber-100 dark:ring-amber-900/40 bg-white dark:bg-slate-800'
                  : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50 hover:border-amber-300'
              )}>
              {selectedContact ? (
                <>
                  <img src={selectedContact.avatar} alt="" className="w-6 h-6 rounded-full shrink-0" />
                  <span className="flex-1 font-bold text-slate-800 dark:text-slate-100 truncate">{selectedContact.name}</span>
                  <button type="button"
                    onClick={e => { e.stopPropagation(); setFormData({ ...formData, linkedContactId: null, linkedContactName: '' }); }}
                    className="text-slate-400 hover:text-rose-500 transition-colors shrink-0 cursor-pointer">
                    <X size={14} />
                  </button>
                </>
              ) : (
                <>
                  <Users size={14} className="text-slate-400 shrink-0" />
                  <span className="flex-1 text-slate-400">Lier un contact...</span>
                  <ChevronDown size={14} className={"text-slate-400 transition-transform " + (contactOpen ? 'rotate-180' : '')} />
                </>
              )}
            </button>
            {contactOpen && (
              <div className="absolute top-[calc(100%+4px)] left-0 right-0 z-[100] bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl shadow-xl overflow-hidden animate-in fade-in slide-in-from-top-1 duration-150">
                <div className="p-2 border-b border-slate-100 dark:border-slate-700">
                  <input type="text" placeholder="Rechercher..." autoFocus value={contactSearch}
                    onChange={e => setContactSearch(e.target.value)}
                    className="w-full px-3 py-1.5 text-sm bg-slate-50 dark:bg-slate-700 rounded-lg border border-slate-200 dark:border-slate-600 outline-none focus:border-amber-400 transition-colors text-slate-800 dark:text-slate-200 placeholder:text-slate-400" />
                </div>
                <div className="max-h-44 overflow-y-auto">
                  <button type="button"
                    onClick={() => { setFormData({ ...formData, linkedContactId: null, linkedContactName: '' }); setContactOpen(false); }}
                    className="w-full flex items-center gap-3 px-3 py-2 hover:bg-slate-50 dark:hover:bg-slate-700 text-xs text-slate-400 transition-colors border-b border-slate-100 dark:border-slate-700 cursor-pointer">
                    Aucun contact
                  </button>
                  {filteredContacts.map(c => (
                    <button key={c.id} type="button"
                      onClick={() => { setFormData({ ...formData, linkedContactId: c.id, linkedContactName: c.name }); setContactOpen(false); setContactSearch(''); }}
                      className={"w-full flex items-center gap-3 px-3 py-2.5 hover:bg-amber-50 dark:hover:bg-amber-900/20 transition-colors cursor-pointer " + (formData.linkedContactId === c.id ? 'bg-amber-50 dark:bg-amber-900/20' : '')}>
                      <img src={c.avatar} alt="" className="w-7 h-7 rounded-full shrink-0" />
                      <div className="text-left min-w-0">
                        <p className="text-xs font-bold text-slate-800 dark:text-slate-200 truncate">{c.name}</p>
                        {c.role && <p className="text-[10px] text-slate-400 truncate">{c.role}</p>}
                      </div>
                    </button>
                  ))}
                  {filteredContacts.length === 0 && <p className="px-3 py-3 text-xs text-slate-400 text-center">Aucun résultat</p>}
                </div>
              </div>
            )}
          </>
        )}
      </div>

      {/* Notes */}
      <div>
        <label htmlFor="add-notes-task" className={labelClass}>
          Notes <span className="font-normal normal-case tracking-normal text-slate-400">(optionnel)</span>
        </label>
        <textarea id="add-notes-task" rows={2} value={formData.notes || ''}
          onChange={e => setFormData({ ...formData, notes: e.target.value })}
          className={inputClass('amber') + ' resize-none'}
          placeholder="Ex: Numéro de série, prestataire habituel..." />
      </div>

      {/* Récurrence & durée */}
      <div>
        <button type="button" onClick={() => setShowExtra(v => !v)}
          className="flex items-center gap-1.5 text-[10px] font-black text-slate-400 uppercase tracking-widest hover:text-slate-600 transition-colors cursor-pointer">
          <ChevronDown size={12} className={"transition-transform duration-200 " + (showExtra ? 'rotate-180' : '')} />
          {showExtra ? 'Masquer' : 'Récurrence & durée'}
        </button>
        {showExtra && (
          <div className="mt-3 space-y-4 animate-in fade-in slide-in-from-top-1 duration-150">
            <div>
              <label htmlFor="add-cycle" className={labelClass}>
                Récurrence <span className="font-normal normal-case tracking-normal text-slate-400">(jours)</span>
              </label>
              <div className="flex gap-2 flex-wrap items-center">
                {[{ label: '1 mois', val: 30 }, { label: '3 mois', val: 90 }, { label: '6 mois', val: 180 }, { label: '1 an', val: 365 }].map(opt => (
                  <button key={opt.val} type="button" onClick={() => setFormData({ ...formData, cycle: String(opt.val) })}
                    className={"px-2.5 py-1 text-[11px] font-bold rounded-lg border transition-all cursor-pointer " + (
                      String(formData.cycle) === String(opt.val)
                        ? 'bg-indigo-500 text-white border-indigo-500 scale-105'
                        : 'bg-slate-50 dark:bg-slate-800 text-slate-500 border-slate-200 hover:border-indigo-300 hover:text-indigo-600'
                    )}>
                    ↻ {opt.label}
                  </button>
                ))}
                {formData.cycle && (
                  <button type="button" onClick={() => setFormData({ ...formData, cycle: '' })}
                    className="px-2.5 py-1 text-[11px] font-bold rounded-lg border border-slate-200 bg-slate-50 text-slate-400 hover:text-rose-500 hover:border-rose-300 transition-all flex items-center gap-1 cursor-pointer">
                    <X size={10} /> Jamais
                  </button>
                )}
                <input id="add-cycle" type="number" min="1" value={formData.cycle || ''}
                  onChange={e => setFormData({ ...formData, cycle: e.target.value })}
                  className={inputClass('amber') + ' w-24 py-1 text-center'} placeholder="Jours" />
              </div>
            </div>
            <div className="w-1/2 pr-1.5">
              <label htmlFor="add-duration" className={labelClass}>
                Durée <span className="font-normal normal-case tracking-normal text-slate-400">(min)</span>
              </label>
              <input id="add-duration" type="number" min="1" value={formData.duration || ''}
                onChange={e => setFormData({ ...formData, duration: e.target.value })}
                className={inputClass('amber')} placeholder="Ex: 30" />
            </div>
          </div>
        )}
      </div>
    </>
  );
};

// ── MODAL PRINCIPALE ──────────────────────────────────────────────────────────
const AddModal = ({ isOpen, onClose, type, onSave, existingCategories = [], initialData = null }) => {
  const [formData,        setFormData]        = useState({});
  const [showDraftBanner, setShowDraftBanner] = useState(false);
  const [mounted,         setMounted]         = useState(false);

  const actualType = type === 'Opération' ? 'Tâche' : type;

  useEffect(() => {
    if (isOpen) { const t = setTimeout(() => setMounted(true), 10); return () => clearTimeout(t); }
    else setMounted(false);
  }, [isOpen]);

  useEffect(() => {
    if (isOpen) {
      const defaults = {
        category : actualType === 'Article' ? 'Divers' : actualType === 'Tâche' ? 'Logistique' : undefined,
        status   : actualType === 'Article' ? 'ok'     : undefined,
        docType  : actualType === 'Document' ? 'Autre' : undefined,
        subTasks : [],
      };
      setFormData({ ...defaults, ...(initialData || {}) });
      if (actualType === 'Tâche' && !initialData) {
        try {
          const draft = JSON.parse(localStorage.getItem(DRAFT_KEY) || 'null');
          if (draft?.task) setShowDraftBanner(true);
        } catch {}
      }
    }
  }, [isOpen, actualType, initialData]);

  useEffect(() => {
    if (!isOpen) return;
    const handler = (e) => { if (e.key === 'Escape') handleClose(); };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [isOpen]);

  // Auto-save brouillon
  useEffect(() => {
    if (!isOpen || actualType !== 'Tâche' || !formData.task) return;
    const timer = setTimeout(() => {
      try { localStorage.setItem(DRAFT_KEY, JSON.stringify(formData)); } catch {}
    }, 600);
    return () => clearTimeout(timer);
  }, [formData, isOpen, actualType]);

  const restoreDraft = () => {
    try {
      const draft = JSON.parse(localStorage.getItem(DRAFT_KEY));
      if (draft) setFormData(prev => ({ ...prev, ...draft }));
    } catch {}
    setShowDraftBanner(false);
  };

  const clearDraft = () => { localStorage.removeItem(DRAFT_KEY); setShowDraftBanner(false); };

  const handleClose = () => { setMounted(false); setTimeout(onClose, 200); };

  const allCategories = useMemo(() => {
    const base = ['Cuisine', 'SDB', 'Maison', 'Tech', 'Divers', 'Jardin', 'Véhicule', 'Santé'];
    return [...new Set([...base, ...existingCategories])];
  }, [existingCategories]);

  const docTypes = useMemo(() => ['Facture', 'Contrat', 'Identité', 'Appel', 'Autre'], []);

  if (!isOpen) return null;

  const handleSubmit = (e) => {
    e.preventDefault();
    const finalData = {
      ...formData,
      baseType : actualType,
      subTasks : formData.subTasks || [],
      ...(actualType === 'Document' ? { type: formData.docType } : {}),
      icon     : formData.icon || getAutoIcon(actualType, formData.category, actualType === 'Tâche' ? formData.task : formData.docType),
    };
    try {
      onSave(finalData);
      localStorage.removeItem(DRAFT_KEY);
      setTimeout(() => { setMounted(false); setTimeout(onClose, 200); }, 400);
    } catch (err) { console.error('[AddModal]', err); }
  };

  const inputClass = (color = 'orange') =>
    `w-full p-3 bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-xl text-sm text-slate-800 dark:text-slate-200 outline-none focus:ring-2 focus:ring-${color}-100 dark:focus:ring-${color}-900/50 transition-all placeholder:text-slate-400`;
  const labelClass = 'block text-[10px] font-black text-slate-500 dark:text-slate-400 uppercase tracking-widest mb-1.5';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className={`absolute inset-0 bg-slate-900/40 dark:bg-slate-900/70 backdrop-blur-sm transition-opacity duration-200 ${mounted ? 'opacity-100' : 'opacity-0'}`}
        onClick={handleClose} aria-hidden="true" />

      <div className={`relative bg-white dark:bg-slate-900 rounded-3xl shadow-2xl border border-transparent dark:border-slate-800 w-full max-w-md overflow-visible transition-all duration-200 ${mounted ? 'opacity-100 scale-100 translate-y-0' : 'opacity-0 scale-95 translate-y-4'}`}>

        {/* Header */}
        <div className="px-6 py-5 border-b border-slate-100 dark:border-slate-800 flex justify-between items-center bg-slate-50/50 dark:bg-slate-800/30 rounded-t-3xl">
          <h3 className="font-black text-slate-800 dark:text-white text-lg tracking-tight">
            Ajouter : {actualType}
          </h3>
          <button type="button" onClick={handleClose} aria-label="Fermer"
            className="p-2 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-full text-slate-400 transition-all hover:rotate-90 duration-200 cursor-pointer">
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5 max-h-[70vh] overflow-y-auto">

          {/* Bannière brouillon */}
          {showDraftBanner && actualType === 'Tâche' && (
            <div className="flex items-center gap-3 p-3 bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800/50 rounded-xl animate-in fade-in slide-in-from-top-2 duration-300">
              <RotateCcw size={14} className="text-amber-500 shrink-0" />
              <div className="flex-1 min-w-0">
                <p className="text-xs font-bold text-amber-700 dark:text-amber-400">Brouillon récupéré</p>
                <p className="text-[10px] text-amber-600 truncate">
                  {(() => { try { return JSON.parse(localStorage.getItem(DRAFT_KEY))?.task; } catch { return ''; } })()}
                </p>
              </div>
              <div className="flex gap-1.5 shrink-0">
                <button type="button" onClick={restoreDraft}
                  className="px-2.5 py-1 text-[11px] font-bold bg-amber-500 text-white rounded-lg hover:bg-amber-600 active:scale-95 transition-all cursor-pointer">
                  Restaurer
                </button>
                <button type="button" onClick={clearDraft}
                  className="px-2.5 py-1 text-[11px] font-bold text-amber-600 rounded-lg hover:bg-amber-100 dark:hover:bg-amber-900/30 transition-all cursor-pointer">
                  Ignorer
                </button>
              </div>
            </div>
          )}

          {/* Article */}
          {actualType === 'Article' && (
            <>
              <div>
                <label htmlFor="add-item" className={labelClass}>Nom du produit</label>
                <input id="add-item" required autoFocus
                  onChange={e => setFormData({ ...formData, item: e.target.value })}
                  className={inputClass('orange')} placeholder="Ex: Pâtes, Ampoules..." />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label htmlFor="add-category" className={labelClass}>Catégorie</label>
                  <SmartSelect id="add-category" value={formData.category}
                    onChange={val => setFormData({ ...formData, category: val })}
                    options={allCategories} placeholder="Choisir..." />
                </div>
                <div>
                  <label htmlFor="add-status" className={labelClass}>État</label>
                  <select id="add-status" defaultValue="ok"
                    onChange={e => setFormData({ ...formData, status: e.target.value })}
                    className={inputClass('orange') + ' cursor-pointer'}>
                    <option value="ok">En stock</option>
                    <option value="low">Faible</option>
                    <option value="buy">À acheter</option>
                  </select>
                </div>
              </div>
              <div>
                <label htmlFor="add-notes-article" className={labelClass}>Notes (optionnel)</label>
                <textarea id="add-notes-article" rows={2}
                  onChange={e => setFormData({ ...formData, notes: e.target.value })}
                  className={inputClass('orange') + ' resize-none'} placeholder="Ex: Marque préférée..." />
              </div>
            </>
          )}

          {/* Tâche */}
          {actualType === 'Tâche' && (
            <TaskForm formData={formData} setFormData={setFormData} labelClass={labelClass} inputClass={inputClass} />
          )}

          {/* Document */}
          {actualType === 'Document' && (
            <>
              <div>
                <label htmlFor="add-title" className={labelClass}>Nom du document</label>
                <input id="add-title" required autoFocus
                  onChange={e => setFormData({ ...formData, title: e.target.value })}
                  className={inputClass('purple')} placeholder="Ex: Assurance Habitation..." />
              </div>
              <div role="group" aria-labelledby="doc-category-label">
                <p id="doc-category-label" className={labelClass}>Catégorie de vie</p>
                <div className="flex flex-wrap gap-2 mt-1">
                  {Object.entries(CAT_STYLE).map(([cat, style]) => (
                    <button key={cat} type="button" onClick={() => setFormData({ ...formData, category: cat })}
                      className={"px-3 py-1.5 rounded-xl text-xs font-bold border transition-all flex items-center gap-1.5 cursor-pointer " + (
                        (formData.category || 'Administratif') === cat
                          ? style.active + ' shadow-sm scale-105'
                          : 'bg-slate-50 dark:bg-slate-800/50 text-slate-500 border-slate-200 dark:border-slate-700 ' + style.hover
                      )}>
                      <span aria-hidden="true">{style.emoji}</span>{cat}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <label htmlFor="add-doctype" className={labelClass}>Type de document</label>
                <SmartSelect id="add-doctype" value={formData.docType}
                  onChange={val => setFormData({ ...formData, docType: val })}
                  options={docTypes} placeholder="Choisir..." />
              </div>
              <div>
                <label className={labelClass}>
                  Date limite <span className="font-normal normal-case tracking-normal text-slate-400">(optionnel)</span>
                </label>
                <DatePicker value={formData.deadline || ''}
                  onChange={val => setFormData({ ...formData, deadline: val })} accentColor="orange" />
              </div>
              <div>
                <label htmlFor="add-notes-doc" className={labelClass}>Notes (optionnel)</label>
                <textarea id="add-notes-doc" rows={2}
                  onChange={e => setFormData({ ...formData, notes: e.target.value })}
                  className={inputClass('purple') + ' resize-none'} placeholder="Ex: Numéro de contrat..." />
              </div>
            </>
          )}

          <button type="submit"
            className="w-full py-4 bg-slate-900 dark:bg-orange-600 text-white rounded-xl font-bold hover:bg-slate-800 dark:hover:bg-orange-700 active:scale-95 transition-all flex items-center justify-center gap-2 mt-6 shadow-lg shadow-slate-900/20 cursor-pointer">
            <Save size={18} aria-hidden="true" /> Enregistrer
          </button>
        </form>
      </div>
    </div>
  );
};

export default AddModal;