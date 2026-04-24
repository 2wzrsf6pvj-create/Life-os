import React, { createContext, useContext } from 'react';

/**
 * Contexte simple pour propager le flag "masquer les soldes" à tous les
 * composants Money du module Finance, sans prop drilling.
 *
 * Usage : <BalanceVisibilityContext.Provider value={true}>…</…>
 * Le composant <Money> consomme ce contexte et, si value=true, affiche `••••`.
 */
export const BalanceVisibilityContext = createContext(false);

export const useBalanceVisibility = () => useContext(BalanceVisibilityContext);
