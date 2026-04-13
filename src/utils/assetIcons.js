import { Bitcoin, TrendingUp, Home, Gem, Package } from 'lucide-react';

/**
 * assetIcons.js — Mapping type d'actif → icône Lucide sémantique.
 * Remplace l'icône générique unique de Patrimoine.jsx.
 */
export const ASSET_ICONS = {
  crypto:     Bitcoin,
  stock:      TrendingUp,
  realestate: Home,
  commodity:  Gem,
  other:      Package,
};

export const getAssetIcon = (type) => ASSET_ICONS[type] || Package;
