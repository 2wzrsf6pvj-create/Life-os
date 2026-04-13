import React, { useState } from 'react';
import {
  Brain, Lightbulb, Target, Zap, Shield, FlaskConical,
  Star, Compass, Map, Flame, Anchor, Puzzle,
  Plus, Trash2, ChevronUp, ChevronDown, X, Check,
} from 'lucide-react';
import { THEMES } from './labData';

export const ICON_OPTIONS = {
  Brain, Lightbulb, Target, Zap, Shield, FlaskConical,
  Star, Compass, Map, Flame, Anchor, Puzzle,
};

const inferSwatchColor = (themeKey) => {
  const colorMap = {
    indigo: 'bg-indigo-500', amber: 'bg-amber-500', rose: 'bg-rose-500',
    emerald: 'bg-emerald-500', blue: 'bg-blue-500', purple: 'bg-purple-500',
    teal: 'bg-teal-500', orange: 'bg-orange-500', red: 'bg-red-500',
    green: 'bg-green-500', cyan: 'bg-cyan-500', pink: 'bg-pink-500',
    slate: 'bg-slate-500', gray: 'bg-gray-500', violet: 'bg-violet-500',
    sky: 'bg-sky-500', lime: 'bg-lime-500', yellow: 'bg-yellow-500',
  };
  const key = themeKey?.toLowerCase() || '';
  for (const [color, cls] of Object.entries(colorMap)) {
    if (key.includes(color)) return cls;
  }
  return 'bg-slate-400';
};

const AVAILABLE_THEMES = Object.keys(THEMES).map(key => ({ key, swatch: inferSwatchColor(key) }));

export const CATEGORY_OPTIONS = [
  'Décision', 'Analyse', 'Peurs', 'Créativité', 'Relationnel', 'Stratégie', 'Finance', 'Productivité',
];

const EMPTY_STEP = () => ({ label: '', question: '', placeholder: '' });

const LabModelForm = ({ onSave, onCancel, editingFw = null }) => {
  const defaultTheme = AVAILABLE_THEMES[0]?.key || 'indigo';

  const [form, setForm] = useState(() => ({
    title:    editingFw?.title    || '',
    author:   editingFw?.author   || '',
    desc:     editingFw?.desc     || '',
    category: editingFw?.category || '',
    themeKey: editingFw?.themeKey || defaultTheme,
    iconKey:  editingFw?.iconKey  || 'Brain',
    steps:    editingFw?.steps?.length
      ? editingFw.steps.map(s => ({ label: s.label || '', question: s.question || '', placeholder: s.placeholder || '' }))
      : [EMPTY_STEP(), EMPTY_STEP(), EMPTY_STEP()],
  }));

  const theme = THEMES[form.themeKey] || THEMES[defaultTheme] || {};

  const updateStep = (i, field, value) => setForm(f => {
    const steps = [...f.steps];
    steps[i] = { ...steps[i], [field]: value };
    return { ...f, steps };
  });

  const addStep    = () => setForm(f => ({ ...f, steps: [...f.steps, EMPTY_STEP()] }));
  const removeStep = (i) => { if (form.steps.length <= 1) return; setForm(f => ({ ...f, steps: f.steps.filter((_, idx) => idx !== i) })); };
  const moveStep   = (i, dir) => setForm(f => {
    const steps = [...f.steps];
    const j = i + dir;
    if (j < 0 || j >= steps.length) return f;
    [steps[i], steps[j]] = [steps[j], steps[i]];
    return { ...f, steps };
  });

  const canSave = form.title.trim() && form.steps.some(s => s.label.trim() || s.question.trim());

  const handleSave = (e) => {
    e.preventDefault();
    if (!canSave) return;
    const validSteps = form.steps
      .filter(s => s.label.trim() || s.question.trim())
      .map((s, i) => ({ ...s, label: s.label.trim() || `Étape ${i + 1}` }));
    onSave({ ...form, steps: validSteps });
  };

  return (
    <form onSubmit={handleSave}
      className="bg-white dark:bg-slate-900 rounded-3xl border-2 border-purple-200 dark:border-purple-800/50 shadow-xl shadow-purple-500/10 p-6 md:p-8 mb-8 animate-in zoom-in-95 duration-200 transition-colors">

      <div className="flex items-center justify-between mb-6">
        <h3 className="font-black text-slate-900 dark:text-white text-lg tracking-tight transition-colors">
          {editingFw ? 'Modifier le modèle' : 'Nouveau modèle mental'}
        </h3>
        {/* FIX — cursor-pointer */}
        <button type="button" onClick={onCancel}
          className="cursor-pointer p-2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition-colors">
          <X size={18} />
        </button>
      </div>

      {/* Infos générales */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
        <div>
          <label className="block text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider mb-1.5 transition-colors">Titre *</label>
          <input type="text" required value={form.title} onChange={e => setForm(f => ({ ...f, title: e.target.value }))}
            placeholder="Ex : La Méthode 5 Pourquoi"
            className="w-full p-3 bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-xl text-sm font-bold text-slate-800 dark:text-white focus:bg-white dark:focus:bg-slate-900 focus:border-purple-400 outline-none transition-colors" />
        </div>
        <div>
          <label className="block text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider mb-1.5 transition-colors">Auteur / Source</label>
          <input type="text" value={form.author} onChange={e => setForm(f => ({ ...f, author: e.target.value }))}
            placeholder="Ex : Taiichi Ohno"
            className="w-full p-3 bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-xl text-sm text-slate-700 dark:text-slate-300 focus:bg-white dark:focus:bg-slate-900 focus:border-purple-400 outline-none transition-colors" />
        </div>
        <div className="md:col-span-2">
          <label className="block text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider mb-1.5 transition-colors">Description</label>
          <textarea value={form.desc} onChange={e => setForm(f => ({ ...f, desc: e.target.value }))}
            placeholder="En une phrase, à quoi sert ce modèle ?"
            className="w-full p-3 bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-xl text-sm text-slate-700 dark:text-slate-300 focus:bg-white dark:focus:bg-slate-900 focus:border-purple-400 outline-none resize-none h-20 transition-colors" />
        </div>

        {/* Catégorie */}
        <div className="md:col-span-2">
          <label className="block text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider mb-2 transition-colors">
            Catégorie (optionnel)
          </label>
          <div className="flex flex-wrap gap-2">
            {CATEGORY_OPTIONS.map(cat => (
              // FIX — cursor-pointer
              <button key={cat} type="button"
                onClick={() => setForm(f => ({ ...f, category: f.category === cat ? '' : cat }))}
                className={`cursor-pointer px-3 py-1.5 rounded-xl text-xs font-bold border transition-all ${
                  form.category === cat
                    ? 'bg-purple-600 text-white border-purple-600 shadow-sm'
                    : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-500 dark:text-slate-400 hover:border-purple-300 dark:hover:border-purple-600 hover:text-purple-600 dark:hover:text-purple-400'
                }`}>
                {cat}
              </button>
            ))}
            {form.category && !CATEGORY_OPTIONS.includes(form.category) && (
              <span className="px-3 py-1.5 rounded-xl text-xs font-bold bg-purple-600 text-white border border-purple-600">
                {form.category}
              </span>
            )}
          </div>
          <input type="text" value={CATEGORY_OPTIONS.includes(form.category) ? '' : form.category}
            onChange={e => setForm(f => ({ ...f, category: e.target.value }))}
            placeholder="Ou saisir une catégorie libre..."
            className="mt-2 w-full px-3 py-2 bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-800 rounded-xl text-xs text-slate-500 dark:text-slate-400 focus:border-purple-300 dark:focus:border-purple-700 outline-none transition-colors placeholder:text-slate-300 dark:placeholder:text-slate-600" />
        </div>
      </div>

      {/* Icône + Couleur */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6 p-4 bg-slate-50 dark:bg-slate-800/30 rounded-2xl border border-slate-100 dark:border-slate-800 transition-colors">
        <div>
          <label className="block text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider mb-2 transition-colors">Icône</label>
          <div className="flex flex-wrap gap-2">
            {Object.entries(ICON_OPTIONS).map(([key, Icon]) => (
              // FIX — cursor-pointer
              <button key={key} type="button" onClick={() => setForm(f => ({ ...f, iconKey: key }))}
                className={`cursor-pointer w-9 h-9 rounded-xl flex items-center justify-center border-2 transition-all ${
                  form.iconKey === key
                    ? `${theme.bg || 'bg-slate-100'} ${theme.text || 'text-slate-600'} ${theme.border || 'border-slate-300'} shadow-sm scale-110`
                    : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-400 hover:border-slate-300 dark:hover:border-slate-600'
                }`}>
                <Icon size={16} strokeWidth={2.5} />
              </button>
            ))}
          </div>
        </div>
        <div>
          <label className="block text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider mb-2 transition-colors">
            Couleur ({AVAILABLE_THEMES.length} thèmes)
          </label>
          <div className="flex flex-wrap gap-2">
            {AVAILABLE_THEMES.map(({ key, swatch }) => (
              // FIX — cursor-pointer
              <button key={key} type="button" onClick={() => setForm(f => ({ ...f, themeKey: key }))} title={key}
                className={`cursor-pointer w-9 h-9 rounded-xl ${swatch} flex items-center justify-center transition-all ${
                  form.themeKey === key ? 'ring-2 ring-offset-2 ring-slate-400 dark:ring-offset-slate-900 scale-110' : 'opacity-50 hover:opacity-100'
                }`}>
                {form.themeKey === key && <Check size={14} strokeWidth={3} className="text-white" />}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Étapes */}
      <div className="mb-6">
        <div className="flex items-center justify-between mb-3">
          <label className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider transition-colors">Étapes *</label>
          {/* FIX — cursor-pointer */}
          <button type="button" onClick={addStep}
            className="cursor-pointer flex items-center gap-1 text-[10px] font-black text-purple-600 dark:text-purple-400 hover:underline uppercase tracking-widest transition-colors">
            <Plus size={12} strokeWidth={3} /> Ajouter
          </button>
        </div>
        <div className="space-y-3">
          {form.steps.map((step, i) => (
            <div key={i} className="bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-2xl p-4 transition-colors">
              <div className="flex items-center gap-2 mb-3">
                <div className={`w-6 h-6 rounded-lg ${theme.bg || 'bg-slate-100'} ${theme.text || 'text-slate-600'} flex items-center justify-center text-[10px] font-black shrink-0 transition-colors`}>{i + 1}</div>
                <input type="text" value={step.label} onChange={e => updateStep(i, 'label', e.target.value)}
                  placeholder="Titre (ex : Définir la peur)"
                  className="flex-1 bg-transparent text-sm font-bold text-slate-800 dark:text-white outline-none placeholder:text-slate-300 dark:placeholder:text-slate-600" />
                <div className="flex items-center gap-1 shrink-0">
                  {/* FIX — cursor-pointer sur les 3 boutons de contrôle d'étape */}
                  <button type="button" onClick={() => moveStep(i, -1)} disabled={i === 0}
                    className="cursor-pointer p-1 text-slate-300 dark:text-slate-600 hover:text-slate-500 disabled:opacity-30 disabled:cursor-not-allowed transition-colors">
                    <ChevronUp size={14} />
                  </button>
                  <button type="button" onClick={() => moveStep(i, 1)} disabled={i === form.steps.length - 1}
                    className="cursor-pointer p-1 text-slate-300 dark:text-slate-600 hover:text-slate-500 disabled:opacity-30 disabled:cursor-not-allowed transition-colors">
                    <ChevronDown size={14} />
                  </button>
                  <button type="button" onClick={() => removeStep(i)} disabled={form.steps.length <= 1}
                    className="cursor-pointer p-1 text-slate-300 dark:text-slate-600 hover:text-red-400 disabled:opacity-30 disabled:cursor-not-allowed transition-colors">
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
              <input type="text" value={step.question} onChange={e => updateStep(i, 'question', e.target.value)}
                placeholder="Question principale"
                className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-700 dark:text-slate-300 outline-none focus:border-purple-400 transition-colors mb-2" />
              <input type="text" value={step.placeholder} onChange={e => updateStep(i, 'placeholder', e.target.value)}
                placeholder="Hint affiché dans la zone de réponse (optionnel)"
                className="w-full bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-xl px-3 py-2 text-xs italic text-slate-400 dark:text-slate-500 outline-none focus:border-slate-300 transition-colors" />
            </div>
          ))}
        </div>
      </div>

      {/* Actions */}
      <div className="flex justify-end gap-3 pt-4 border-t border-slate-100 dark:border-slate-800 transition-colors">
        {/* FIX — cursor-pointer */}
        <button type="button" onClick={onCancel}
          className="cursor-pointer px-4 py-2.5 text-sm font-bold text-slate-500 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-xl transition-colors">
          Annuler
        </button>
        <button type="submit" disabled={!canSave}
          className="cursor-pointer flex items-center gap-2 px-6 py-2.5 bg-purple-600 hover:bg-purple-700 text-white text-sm font-black uppercase tracking-widest rounded-xl shadow-md active:scale-95 transition-all disabled:opacity-40 disabled:cursor-not-allowed">
          <Check size={15} strokeWidth={3} />
          {editingFw ? 'Mettre à jour' : 'Créer le modèle'}
        </button>
      </div>
    </form>
  );
};

export default LabModelForm;