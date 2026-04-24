/**
 * Helpers purs pour BankImporter — extraits pour être testables unitairement.
 *
 * Les fonctions ici ne touchent ni au DOM, ni au localStorage, ni aux états React.
 * Elles reçoivent une entrée textuelle (CSV, date, montant) et renvoient des
 * structures normalisées consommables par le composant.
 */

// ── Catégorisation ───────────────────────────────────────────────────────────
// Patterns migrés depuis BankImporter.jsx pour conserver la catégorisation fine
// qu'y existait. Source unique désormais.
export const MERCHANT_PATTERNS = [
  [/carrefour|auchan|leclerc|lidl|aldi|monoprix|casino|franprix|intermarché|super.?u|cora|picard|g20|biocoop/i, 'shopping'],
  [/mcdonald|burger.?king|kfc|domino|sushi|restaurant|brasserie|bistro|starbucks|paul |brioche|subway|pizza|kebab|mcdo|quick/i, 'food'],
  [/café|coffee|bar |boulang|patisserie|traiteur/i, 'food'],
  [/sncf|ratp|taxi|uber|blablacar|essence|total.access|bp |esso|shell|autoroute|vinci|sanef|parking|péage/i, 'transport'],
  [/edf|engie|orange |sfr |bouygues|free |eau |gaz |électricité|veolia|lyonnaise/i, 'bills'],
  [/netflix|spotify|amazon.prime|apple |google |steam|playstation|disney|canal\+|deezer|adobe/i, 'bills'],
  [/assurance|axa|maif|macif|matmut|groupama|allianz|mutuelle|prevoyance/i, 'bills'],
  [/loyer|syndic|charges.co|habitat|foncier|logement/i, 'housing'],
  [/ikea|bricomarché|leroy.merlin|castorama|brico.dépôt/i, 'housing'],
  [/salaire|traitement|employeur|paie |primes/i, 'salary'],
  [/airbnb|booking|hotel|ryanair|easyjet|transavia|corsair|voyages|booking/i, 'travel'],
  [/amazon(?!.prime)|cdiscount|zalando|vinted|fnac|darty|boulanger|cultura/i, 'shopping'],
  [/pharmacie|médecin|docteur|clinique|hopital|mutuelle.santé|optical/i, 'bills'],
  [/gym|salle.de.sport|fitness|basic.fit|keep.cool/i, 'fun'],
  [/cinema|théâtre|spectacle|concert|musée|fnac.spectacles/i, 'fun'],
];

export const INCOME_PATTERNS = [
  [/salaire|traitement|paie |solde.mensuel/i, 'salary'],
  [/virement|remboursement|caf |aide|allocation/i, 'transfer'],
  [/loyer.reçu|locataire/i, 'rental'],
  [/freelance|prestation|honoraires|facture/i, 'freelance'],
];

export const guessCategory = (label, isIncome) => {
  if (isIncome) {
    for (const [pat, cat] of INCOME_PATTERNS) if (pat.test(label)) return cat;
    return 'other_in';
  }
  for (const [pat, cat] of MERCHANT_PATTERNS) if (pat.test(label)) return cat;
  return 'shopping';
};

// ── Dates ─────────────────────────────────────────────────────────────────────
/** Convertit une date vers DD/MM/YYYY (format de stockage dans Liquidites) */
export const toFrDate = (raw) => {
  if (!raw) return new Date().toLocaleDateString('fr-FR');
  const s = String(raw).trim().replace(/['"]/g, '');

  // YYYYMMDD[...] → OFX format
  if (/^\d{8}/.test(s)) {
    return `${s.slice(6, 8)}/${s.slice(4, 6)}/${s.slice(0, 4)}`;
  }
  // YYYY-MM-DD → ISO
  if (/^\d{4}-\d{2}-\d{2}/.test(s)) {
    const [y, m, d] = s.slice(0, 10).split('-');
    return `${d}/${m}/${y}`;
  }
  // DD/MM/YYYY déjà au bon format
  if (/^\d{2}\/\d{2}\/\d{4}$/.test(s)) return s;
  // DD/MM/YY → DD/MM/20YY
  if (/^\d{2}\/\d{2}\/\d{2}$/.test(s)) {
    const [d, m, y] = s.split('/');
    return `${d}/${m}/20${y}`;
  }
  // DD.MM.YYYY
  if (/^\d{2}\.\d{2}\.\d{4}$/.test(s)) return s.replace(/\./g, '/');
  return s;
};

export const normDate = (d) => {
  if (!d) return '';
  if (d === "Aujourd'hui") return new Date().toLocaleDateString('fr-FR');
  if (d === 'Hier') { const y = new Date(); y.setDate(y.getDate() - 1); return y.toLocaleDateString('fr-FR'); }
  return d;
};

// ── Montants ──────────────────────────────────────────────────────────────────
/**
 * Normalise un montant textuel en number.
 * Gère les deux conventions : 1.500,50 (FR) et 1,500.50 (US/OFX).
 * Règle : le dernier séparateur (, ou .) est décimal ; les précédents sont milliers.
 */
export const parseAmt = (raw) => {
  if (raw == null || raw === '') return null;
  let s = String(raw).trim().replace(/[\s\u00a0]/g, '');
  if (!s) return null;
  const lastComma = s.lastIndexOf(',');
  const lastDot   = s.lastIndexOf('.');
  if (lastComma > lastDot) {
    s = s.replace(/\./g, '').replace(',', '.');
  } else {
    s = s.replace(/,/g, '');
  }
  s = s.replace(/[^-\d.]/g, '');
  const v = parseFloat(s);
  return isNaN(v) ? null : v;
};

// ── Parsing CSV ───────────────────────────────────────────────────────────────
/**
 * Parse un texte CSV en { headers, rows }.
 * - Détection auto du séparateur (; > , > \t)
 * - Gère les champs entre guillemets
 * - Trouve la première ligne "d'en-tête" (celle qui a >2 colonnes textuelles)
 */
export const parseCSVText = (text, sep = null) => {
  const lines = String(text || '')
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n')
    .split('\n')
    .filter((l) => l.trim());

  if (!sep) {
    const first = lines[0] || '';
    const semi  = (first.match(/;/g) || []).length;
    const comma = (first.match(/,/g) || []).length;
    const tab   = (first.match(/\t/g) || []).length;
    sep = tab > semi && tab > comma ? '\t' : semi >= comma ? ';' : ',';
  }

  const parseRow = (line) => {
    const fields = [];
    let inQ = false, cur = '';
    for (const ch of line) {
      if (ch === '"')                { inQ = !inQ; }
      else if (ch === sep && !inQ)   { fields.push(cur.trim()); cur = ''; }
      else                           { cur += ch; }
    }
    fields.push(cur.trim());
    return fields.map((f) => f.replace(/^"|"$/g, '').trim());
  };

  const allRows = lines.map(parseRow);
  const headerIdx = allRows.findIndex((r) => r.length > 2 && r.some((c) => /[a-zA-ZÀ-ÿ]{2,}/.test(c)));
  if (headerIdx < 0) return { headers: [], rows: allRows };
  return {
    headers: allRows[headerIdx].map((h) => h.toLowerCase().trim()),
    rows:    allRows.slice(headerIdx + 1).filter((r) => r.some((c) => c.trim())),
  };
};

// ── Déduplication ─────────────────────────────────────────────────────────────
/**
 * Une transaction est considérée comme doublon si une transaction existante
 * partage la même date et un montant à ±0,01 €. Évite les ré-imports redondants.
 */
export const isDuplicate = (parsed, existing) =>
  (existing || []).some((e) => {
    const sameAmt  = Math.abs((e.amount ?? 0) - (parsed.amount ?? 0)) < 0.02;
    const sameDate = normDate(e.date) === parsed.date;
    return sameAmt && sameDate;
  });
