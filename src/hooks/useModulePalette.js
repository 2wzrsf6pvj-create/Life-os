import { useAppContext } from '../context/AppContext';
import { isValidPalette } from '../lib/colorPalettes';

/**
 * Retourne la palette effective pour un module donné.
 *  - si le module a un override explicite (et valide) → cet override
 *  - sinon → la palette globale
 *
 * À appliquer via `<div data-theme={useModulePalette('mental')}>` autour
 * de la racine d'une page module. Les CSS variables --brand-* se cascadent
 * et toutes les classes `*-purple-*` à l'intérieur picked up la palette.
 */
export const useModulePalette = (moduleId) => {
  const { modulePalettes = {}, colorPalette } = useAppContext();
  const override = modulePalettes[moduleId];
  return override && isValidPalette(override) ? override : colorPalette;
};
