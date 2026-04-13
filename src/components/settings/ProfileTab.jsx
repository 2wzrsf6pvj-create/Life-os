import React, { useState, useRef, useEffect } from 'react';
import { Camera, Save, Check, Smartphone, ChevronDown, Scale, Target, Wallet } from 'lucide-react';
import { useAppContext } from '../../context/AppContext';

const PROFESSIONS = [
  { id: 'transaction',  label: 'Transaction & Immo (CHR)' },
  { id: 'createur',     label: 'Créateur de contenu' },
  { id: 'commerce',     label: 'Commerce & E-com' },
  { id: 'infopreneur',  label: 'Coaching & Formation' },
  { id: 'artisan',      label: 'Artisanat, BTP & Maker' },
  { id: 'service',      label: 'Prestation de service' },
  { id: 'sante',        label: 'Santé & Patientèle' },
  { id: 'autre',        label: 'Autre (Mode Projets Générique)' },
];

const isValidEmail = (email) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

// ─── CHAMP NUMÉRIQUE RÉUTILISABLE (ADAPTÉ DARK MODE) ────────────────────────────────────────────
const NumberField = ({ label, field, value, unit, placeholder, hint, onChange }) => (
  <div>
    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-2 transition-colors">{label}</label>
    <div className="relative">
      <input
        type="number"
        min="0"
        step="0.1"
        placeholder={placeholder}
        // DARK MODE : Fond, bordure et texte de l'input adaptés
        className="w-full bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl py-2.5 pl-4 pr-12 text-sm font-bold text-slate-800 dark:text-slate-200 focus:outline-none focus:border-indigo-400 dark:focus:border-indigo-500 focus:ring-4 focus:ring-indigo-50 dark:focus:ring-indigo-900/30 transition-colors"
        value={value ?? ''}
        onChange={(e) => onChange(field, e.target.value === '' ? null : parseFloat(e.target.value))}
      />
      <span className="absolute right-4 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-400 dark:text-slate-500">{unit}</span>
    </div>
    {hint && <p className="text-[10px] font-bold text-slate-400 dark:text-slate-500 mt-1.5 uppercase tracking-wide transition-colors">{hint}</p>}
  </div>
);

// ─── COMPOSANT PRINCIPAL ──────────────────────────────────────────────────────
const ProfileTab = () => {
  const { userProfile, setUserProfile } = useAppContext();
  const [isSaved, setIsSaved]           = useState(false);
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [errors, setErrors]             = useState({});
  const fileInputRef = useRef(null);

  useEffect(() => {
    const handleKeyDown = (e) => { if (e.key === 'Escape') setIsDropdownOpen(false); };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, []);

  const handleProfileChange = (field, value) => {
    setUserProfile(prev => ({ ...prev, [field]: value }));
    if (errors[field]) setErrors(prev => ({ ...prev, [field]: null }));
  };

  const handleAvatarChange = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    if (file.size > 1 * 1024 * 1024) {
      setErrors(prev => ({ ...prev, avatar: 'Fichier trop lourd (1MB max).' }));
      return;
    }
    const reader = new FileReader();
    reader.onload = (ev) => handleProfileChange('avatarUrl', ev.target.result);
    reader.readAsDataURL(file);
  };

  const handleSave = () => {
    const newErrors = {};
    if (!userProfile.name?.trim()) newErrors.name = 'Le nom ne peut pas être vide.';
    if (userProfile.email && !isValidEmail(userProfile.email)) newErrors.email = 'Adresse email invalide.';
    if (userProfile.weightTarget > 0 && userProfile.weightStart > 0 && userProfile.weightTarget >= userProfile.weightStart) {
      newErrors.weightTarget = 'L\'objectif doit être inférieur au poids de départ.';
    }
    if (Object.keys(newErrors).length > 0) { setErrors(newErrors); return; }

    setIsSaved(true);
    setTimeout(() => setIsSaved(false), 2000);
  };

  return (
    <div className="animate-in fade-in duration-300 space-y-8">
      <h2 className="text-2xl font-black text-slate-900 dark:text-white transition-colors">Informations personnelles</h2>

      {/* ── SECTION IDENTITÉ ── */}
      {/* DARK MODE : Le panneau principal */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm p-6 md:p-8 space-y-6 transition-colors duration-500">
        <h3 className="text-sm font-black text-slate-500 dark:text-slate-400 uppercase tracking-widest transition-colors">Identité</h3>

        {/* Avatar */}
        <div className="flex items-center gap-6 pb-6 border-b border-slate-100 dark:border-slate-800 transition-colors">
          <div className="relative w-20 h-20">
            {userProfile.avatarUrl ? (
              <img src={userProfile.avatarUrl} alt="Avatar" className="w-20 h-20 rounded-2xl object-cover border-2 border-white dark:border-slate-800 shadow-md transition-colors" />
            ) : (
              // DARK MODE : L'avatar par défaut passe en indigo plus sombre
              <div className="w-20 h-20 bg-indigo-100 dark:bg-indigo-900/40 text-indigo-600 dark:text-indigo-400 font-black text-2xl flex items-center justify-center rounded-2xl border-2 border-white dark:border-slate-800 shadow-md uppercase transition-colors">
                {userProfile.name ? userProfile.name.charAt(0) : '?'}
              </div>
            )}
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="absolute -bottom-1 -right-1 w-7 h-7 bg-slate-900 dark:bg-slate-700 text-white rounded-full flex items-center justify-center hover:bg-slate-700 dark:hover:bg-slate-600 transition-colors shadow"
            >
              <Camera size={13} />
            </button>
            <input ref={fileInputRef} type="file" accept="image/jpeg,image/gif,image/png" className="hidden" onChange={handleAvatarChange} />
          </div>
          <div>
            <p className="text-xs font-bold text-slate-700 dark:text-slate-300 mb-1 transition-colors">Photo de profil</p>
            <p className="text-xs text-slate-500 dark:text-slate-400 transition-colors">JPG, GIF ou PNG. 1MB max.</p>
            {errors.avatar && <p className="text-xs text-red-500 dark:text-red-400 font-bold mt-1">{errors.avatar}</p>}
          </div>
        </div>

        {/* Champs identité */}
        <div className="grid md:grid-cols-2 gap-6">
          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-2 transition-colors">Nom complet</label>
            <input
              type="text"
              // DARK MODE : Input Nom
              className={`w-full bg-slate-50 dark:bg-slate-900 rounded-xl py-2.5 px-4 text-sm font-bold text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-4 transition-colors border ${errors.name ? 'border-red-400 dark:border-red-500 focus:ring-red-50 dark:focus:ring-red-900/30' : 'border-slate-200 dark:border-slate-700 focus:border-indigo-400 dark:focus:border-indigo-500 focus:ring-indigo-50 dark:focus:ring-indigo-900/30'}`}
              value={userProfile.name || ''}
              onChange={(e) => handleProfileChange('name', e.target.value)}
            />
            {errors.name && <p className="text-xs text-red-500 dark:text-red-400 font-bold mt-1">{errors.name}</p>}
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-2 transition-colors">Adresse Email</label>
            <input
              type="email"
              // DARK MODE : Input Email
              className={`w-full bg-slate-50 dark:bg-slate-900 rounded-xl py-2.5 px-4 text-sm font-bold text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-4 transition-colors border ${errors.email ? 'border-red-400 dark:border-red-500 focus:ring-red-50 dark:focus:ring-red-900/30' : 'border-slate-200 dark:border-slate-700 focus:border-indigo-400 dark:focus:border-indigo-500 focus:ring-indigo-50 dark:focus:ring-indigo-900/30'}`}
              value={userProfile.email || ''}
              onChange={(e) => handleProfileChange('email', e.target.value)}
            />
            {errors.email && <p className="text-xs text-red-500 dark:text-red-400 font-bold mt-1">{errors.email}</p>}
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-2 transition-colors">Téléphone</label>
            <div className="relative">
              <Smartphone size={15} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 dark:text-slate-500" />
              <input
                type="tel"
                // DARK MODE : Input Téléphone
                className="w-full bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl py-2.5 pl-10 pr-4 text-sm font-bold text-slate-800 dark:text-slate-200 focus:outline-none focus:border-indigo-400 dark:focus:border-indigo-500 focus:ring-4 focus:ring-indigo-50 dark:focus:ring-indigo-900/30 transition-colors"
                placeholder="+33 6 00 00 00 00"
                value={userProfile.phone || ''}
                onChange={(e) => handleProfileChange('phone', e.target.value)}
              />
            </div>
          </div>

          {/* Menu déroulant Métier */}
          <div className="md:col-span-2 relative">
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-2 transition-colors">Cœur de métier (Pilier Carrière)</label>
            <div className="relative">
              <button
                type="button"
                onClick={() => setIsDropdownOpen(!isDropdownOpen)}
                // DARK MODE : Bouton du menu déroulant
                className={`w-full flex items-center justify-between rounded-xl py-3 px-4 text-sm font-bold focus:outline-none transition-all shadow-sm border ${isDropdownOpen ? 'border-indigo-400 dark:border-indigo-500 ring-4 ring-indigo-50 dark:ring-indigo-900/30 bg-white dark:bg-slate-800 text-slate-900 dark:text-white' : 'bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200'}`}
              >
                <span>{PROFESSIONS.find(p => p.id === (userProfile.profession || 'transaction'))?.label}</span>
                <ChevronDown size={18} className={`text-slate-400 dark:text-slate-500 transition-transform duration-200 ${isDropdownOpen ? 'rotate-180 text-indigo-500 dark:text-indigo-400' : ''}`} />
              </button>
              
              {/* DARK MODE : La liste déroulante elle-même */}
              {isDropdownOpen && (
                <>
                  <div className="fixed inset-0 z-10" onClick={() => setIsDropdownOpen(false)} />
                  <div className="absolute z-20 w-full mt-2 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl shadow-xl overflow-hidden py-1 max-h-60 overflow-y-auto">
                    {PROFESSIONS.map((prof) => (
                      <button
                        key={prof.id}
                        type="button"
                        onClick={() => { handleProfileChange('profession', prof.id); setIsDropdownOpen(false); }}
                        className="w-full text-left px-4 py-2.5 text-sm font-bold flex items-center justify-between text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700 hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors"
                      >
                        {prof.label}
                        {(userProfile.profession || 'transaction') === prof.id && <Check size={16} />}
                      </button>
                    ))}
                  </div>
                </>
              )}
            </div>
            <p className="text-[10px] font-bold text-slate-400 dark:text-slate-500 mt-2 uppercase tracking-wide transition-colors">Change dynamiquement l'interface de la page Carrière.</p>
          </div>
        </div>
      </div>

      {/* ── SECTION OBJECTIFS ── */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm p-6 md:p-8 space-y-6 transition-colors duration-500">
        <div>
          <h3 className="text-sm font-black text-slate-500 dark:text-slate-400 uppercase tracking-widest transition-colors">Objectifs & Cibles</h3>
          <p className="text-xs text-slate-400 dark:text-slate-500 font-medium mt-1 transition-colors">Ces valeurs alimentent les indicateurs du Dashboard.</p>
        </div>

        {/* Poids */}
        {/* DARK MODE : Le bloc rouge vif devient un rouge nuit translucide */}
        <div className="p-4 bg-red-50 dark:bg-red-900/10 rounded-2xl border border-red-100 dark:border-red-900/30 space-y-4 transition-colors duration-500">
          <div className="flex items-center gap-2">
            <Scale size={16} className="text-red-700 dark:text-red-400" />
            <span className="text-xs font-black text-red-900 dark:text-red-400 uppercase tracking-widest transition-colors">Physique</span>
          </div>
          <div className="grid md:grid-cols-2 gap-4">
            <NumberField
              label="Poids de départ"
              field="weightStart"
              value={userProfile.weightStart}
              unit="kg"
              placeholder="85"
              hint="Votre poids au début du cycle"
              onChange={handleProfileChange}
            />
            <div>
              <NumberField
                label="Objectif poids"
                field="weightTarget"
                value={userProfile.weightTarget}
                unit="kg"
                placeholder="75"
                hint="Active la progression sur la carte Santé"
                onChange={handleProfileChange}
              />
              {errors.weightTarget && <p className="text-xs text-red-500 dark:text-red-400 font-bold mt-1">{errors.weightTarget}</p>}
            </div>
          </div>
          
          {/* Aperçu progression */}
          {userProfile.weightStart > 0 && userProfile.weightTarget > 0 && userProfile.weightTarget < userProfile.weightStart && (
            <div className="flex items-center gap-3 pt-1">
              {/* DARK MODE : La jauge rouge s'adapte */}
              <div className="flex-1 h-1.5 bg-red-100 dark:bg-red-900/40 rounded-full overflow-hidden transition-colors">
                <div
                  className="h-full bg-red-600 dark:bg-red-500 rounded-full transition-all duration-500"
                  style={{
                    width: `${Math.min(100, Math.max(0,
                      ((userProfile.weightStart - (userProfile.weightStart)) / (userProfile.weightStart - userProfile.weightTarget)) * 100
                    ))}%`
                  }}
                />
              </div>
              <span className="text-[10px] font-black text-red-700 dark:text-red-400 whitespace-nowrap transition-colors">
                {userProfile.weightTarget}kg ← {userProfile.weightStart}kg · {Math.round(userProfile.weightStart - userProfile.weightTarget)}kg à perdre
              </span>
            </div>
          )}
        </div>

        {/* Finance */}
        {/* DARK MODE : Le bloc émeraude vif devient un vert nuit translucide */}
        <div className="p-4 bg-emerald-50 dark:bg-emerald-900/10 rounded-2xl border border-emerald-100 dark:border-emerald-900/30 space-y-4 transition-colors duration-500">
          <div className="flex items-center gap-2">
            <Wallet size={16} className="text-emerald-700 dark:text-emerald-400" />
            <span className="text-xs font-black text-emerald-900 dark:text-emerald-400 uppercase tracking-widest transition-colors">Finance</span>
          </div>
          <NumberField
            label="Objectif trésorerie"
            field="financeGoal"
            value={userProfile.financeGoal}
            unit="€"
            placeholder="10000"
            hint="Seuil cible affiché sur la carte Finance du Dashboard"
            onChange={handleProfileChange}
          />
        </div>

      </div>

      {/* Bouton Enregistrer */}
      <div className="flex justify-end">
        <button
          type="button"
          onClick={handleSave}
          disabled={isSaved}
          // DARK MODE : Le bouton Enregistrer (noir de jour, blanc ou indigo la nuit)
          className={`flex items-center gap-2 px-6 py-2.5 rounded-xl text-sm font-bold transition-all shadow-md active:scale-95 ${isSaved ? 'bg-emerald-500 text-white' : 'bg-slate-900 dark:bg-indigo-600 text-white hover:bg-slate-800 dark:hover:bg-indigo-700'}`}
        >
          {isSaved ? <><Check size={16} /> Enregistré !</> : <><Save size={16} /> Enregistrer</>}
        </button>
      </div>
    </div>
  );
};

export default ProfileTab;