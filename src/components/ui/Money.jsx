import React from 'react';
import { parseFR } from '../../lib/helpers';
import { useBalanceVisibility } from '../../context/BalanceVisibilityContext';

/**
 * <Money /> — Composant unique d'affichage monétaire.
 *
 * Axes unifiés :
 *   - Séparateur FR systématique (espace milliers + virgule décimale)
 *   - Symbole € suffixé, espace insécable
 *   - Collapsing automatique au-dessus de 10k (mode `smart`)
 *   - Couleur sémantique optionnelle (positif = emerald, négatif = rose)
 *   - Signe explicite (`+` / `-`) optionnel
 *
 * Props :
 *   - value          : number | string — montant à afficher
 *   - smart          : bool — collapse 1 234 567 → "1,2 M€" si >= 10k
 *   - sign           : bool — force +/- devant
 *   - color          : 'auto' | 'none' | 'positive' | 'negative'
 *   - decimals       : nombre de décimales (défaut 2)
 *   - className      : classes additionnelles
 *   - as             : tag HTML (défaut 'span')
 */
const Money = ({
  value,
  smart = false,
  sign = false,
  color = 'none',
  decimals = 2,
  className = '',
  as: Tag = 'span',
  ...rest
}) => {
  const hidden = useBalanceVisibility();
  const num = parseFR(value);
  const abs = Math.abs(num);

  // Masquage global : quand le mode incognito est actif, afficher un placeholder
  // neutre sans colorimétrie ni signe (donnée non révélée = contexte opaque).
  if (hidden) {
    return (
      <Tag className={`tabular-nums text-slate-400 dark:text-slate-500 ${className}`} {...rest}>
        ••••&nbsp;€
      </Tag>
    );
  }

  let display;
  if (smart && abs >= 1_000_000) {
    display = `${(num / 1_000_000).toLocaleString('fr-FR', { maximumFractionDigits: 1 })}\u00a0M€`;
  } else if (smart && abs >= 10_000) {
    display = `${(num / 1_000).toLocaleString('fr-FR', { maximumFractionDigits: 1 })}\u00a0k€`;
  } else {
    const formatted = abs.toLocaleString('fr-FR', {
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals,
    });
    display = `${formatted}\u00a0€`;
  }

  let prefix = '';
  if (sign && num !== 0) prefix = num > 0 ? '+' : '−';
  else if (num < 0 && !smart) prefix = '−';

  let colorClass = '';
  if (color === 'auto' || color === 'positive' || color === 'negative') {
    if (color === 'positive' || (color === 'auto' && num > 0)) {
      colorClass = 'text-emerald-600 dark:text-emerald-400';
    } else if (color === 'negative' || (color === 'auto' && num < 0)) {
      colorClass = 'text-rose-600 dark:text-rose-400';
    } else {
      colorClass = 'text-slate-500 dark:text-slate-400';
    }
  }

  return (
    <Tag className={`${colorClass} tabular-nums ${className}`} {...rest}>
      {prefix}{display}
    </Tag>
  );
};

export default Money;
