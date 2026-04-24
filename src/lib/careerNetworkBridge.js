/**
 * Pont Career ↔ Network.
 *
 * Un `deal` (Career) peut pointer vers un `contact` (Network) via le champ
 * optionnel `linkedContactId`. Le nom affiché sur la card reste cohérent avec
 * le contact courant quand le lien existe ; si le contact est supprimé, on
 * retombe sur `deal.name` (snapshot au moment de la saisie) pour éviter
 * d'afficher une card vide.
 *
 * Pattern repris de `learningTaxonomy.js` (foreign key + reverse lookup).
 */

/**
 * Résout le contact lié à un deal. Retourne null si aucun lien ou contact absent.
 */
export const findLinkedContact = (deal, contacts) => {
  if (!deal?.linkedContactId) return null;
  return (contacts || []).find(c => c.id === deal.linkedContactId) || null;
};

/**
 * Nom à afficher sur la card deal :
 *   1. Nom du contact lié (si linkedContactId valide)
 *   2. Sinon deal.name (snapshot / saisie libre)
 *   3. Sinon chaîne vide
 */
export const resolveDealContactName = (deal, contacts) => {
  const contact = findLinkedContact(deal, contacts);
  if (contact?.name) return contact.name;
  return deal?.name || '';
};

/**
 * Reverse lookup : tous les deals liés à un contact donné.
 * Utilisé dans ContactDetailModal pour afficher les deals du contact.
 */
export const dealsLinkedToContact = (contactId, deals) =>
  (deals || []).filter(d => d.linkedContactId === contactId);
