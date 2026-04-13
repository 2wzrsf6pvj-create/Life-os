import React from 'react';
import SmartSelect from './SmartSelect';

const ArticleFields = ({ formData, setFormData, labelClass, inputClass, allCategories }) => {
  return (
    <>
      <div>
        <label htmlFor="add-item" className={labelClass}>Article à acheter</label>
        <input
          id="add-item"
          required
          autoFocus
          value={formData.item || ''}
          onChange={e => setFormData({ ...formData, item: e.target.value })}
          className={inputClass('blue')}
          placeholder="Ex: Pâtes, Ampoules..."
        />
      </div>
      <div>
        <label htmlFor="add-category" className={labelClass}>Rayon / Catégorie</label>
        <SmartSelect
          id="add-category"
          value={formData.category}
          onChange={val => setFormData({ ...formData, category: val })}
          options={allCategories}
          placeholder="Choisir un rayon..."
        />
      </div>
      <div>
        <label htmlFor="add-notes-article" className={labelClass}>Notes (optionnel)</label>
        <textarea
          id="add-notes-article"
          rows={2}
          value={formData.notes || ''}
          onChange={e => setFormData({ ...formData, notes: e.target.value })}
          className={inputClass('blue') + ' resize-none'}
          placeholder="Ex: Marque préférée, quantité..."
        />
      </div>
    </>
  );
};

export default ArticleFields;