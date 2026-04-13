import React, { useState, useCallback, useRef, useMemo } from 'react';
import {
  X, Upload, Check, AlertCircle, Building2, FileText,
  ChevronRight, Loader2, RefreshCw, ShoppingBag, Coffee,
  Home, Car, Briefcase, Zap, Gift, Plane, Landmark, ArrowRightLeft, Plus,
} from 'lucide-react';
import { formatPrice, toNum } from '../../utils/helpers';

// ─────────────────────────────────────────────────────────────────────────────
// CONSTANTES
// ─────────────────────────────────────────────────────────────────────────────
const SUPPORTED_BANKS = [
  { id: 'bnp',        name: 'BNP Paribas',       color: 'bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400'   },
  { id: 'ca',         name: 'Crédit Agricole',    color: 'bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400'   },
  { id: 'sg',         name: 'Société Générale',   color: 'bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-400'           },
  { id: 'cic',        name: 'CIC / Crédit Mutuel',color: 'bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-400'       },
  { id: 'boursorama', name: 'Boursorama',         color: 'bg-orange-100 dark:bg-orange-900/30 text-orange-700 dark:text-orange-400'},
  { id: 'lcl',        name: 'LCL',                color: 'bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-400'       },
  { id: 'fortuneo',   name: 'Fortuneo',           color: 'bg-teal-100 dark:bg-teal-900/30 text-teal-700 dark:text-teal-400'       },
  { id: 'hellobank',  name: 'Hello Bank',         color: 'bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-400'       },
  { id: 'la_banque_postale', name: 'La Banque Postale',  color: 'bg-yellow-100 dark:bg-yellow-900/30 text-yellow-700 dark:text-yellow-400' },
  { id: 'bpce',              name: 'CE / Banque Pop.',   color: 'bg-purple-100 dark:bg-purple-900/30 text-purple-700 dark:text-purple-400'  },
  { id: 'revolut',           name: 'Revolut',            color: 'bg-indigo-100 dark:bg-indigo-900/30 text-indigo-700 dark:text-indigo-400'  },
  { id: 'n26',               name: 'N26',                color: 'bg-slate-800 dark:bg-slate-200 text-white dark:text-slate-900'             },
  { id: 'wise',              name: 'Wise',               color: 'bg-lime-100 dark:bg-lime-900/30 text-lime-700 dark:text-lime-400'          },
  { id: 'qonto',             name: 'Qonto',              color: 'bg-violet-100 dark:bg-violet-900/30 text-violet-700 dark:text-violet-400'  },
  { id: 'bunq',              name: 'Bunq',               color: 'bg-cyan-100 dark:bg-cyan-900/30 text-cyan-700 dark:text-cyan-400'          },
  { id: 'ofx',               name: 'Format OFX / QFX',  color: 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'         },
  { id: 'generic',           name: 'Autre banque (CSV)', color: 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'         },
];

// Patterns de catégorisation automatique
const MERCHANT_PATTERNS = [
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

const INCOME_PATTERNS = [
  [/salaire|traitement|paie |solde.mensuel/i, 'salary'],
  [/virement|remboursement|caf |aide|allocation/i, 'transfer'],
  [/loyer.reçu|locataire/i, 'rental'],
  [/freelance|prestation|honoraires|facture/i, 'freelance'],
];

const guessCategory = (label, isIncome) => {
  if (isIncome) {
    for (const [pat, cat] of INCOME_PATTERNS) if (pat.test(label)) return cat;
    return 'other_in';
  }
  for (const [pat, cat] of MERCHANT_PATTERNS) if (pat.test(label)) return cat;
  return 'shopping';
};

// ─────────────────────────────────────────────────────────────────────────────
// PARSING HELPERS
// ─────────────────────────────────────────────────────────────────────────────

/** Convertit une date vers DD/MM/YYYY (format de stockage dans Liquidites) */
const toFrDate = (raw) => {
  if (!raw) return new Date().toLocaleDateString('fr-FR');
  const s = raw.trim().replace(/['"]/g, '');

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

/** Normalise un montant textuel en number.
 *  Gère les deux conventions : 1.500,50 (FR) et 1,500.50 (US/OFX)
 *  Règle : le dernier séparateur (,  ou .) est décimal ; les précédents sont milliers.
 */
const parseAmt = (raw) => {
  if (raw == null || raw === '') return null;
  let s = String(raw).trim().replace(/[\s\u00a0]/g, ''); // espaces + nbsp
  if (!s) return null;
  const lastComma = s.lastIndexOf(',');
  const lastDot   = s.lastIndexOf('.');
  if (lastComma > lastDot) {
    // Format FR : 1.500,50 → supprimer les points milliers, virgule → point
    s = s.replace(/\./g, '').replace(',', '.');
  } else {
    // Format US : 1,500.50 → supprimer les virgules milliers
    s = s.replace(/,/g, '');
  }
  s = s.replace(/[^-\d.]/g, '');
  const v = parseFloat(s);
  return isNaN(v) ? null : v;
};

/** Parser CSV avec gestion des champs entre guillemets */
const parseCSVText = (text, sep = null) => {
  const lines = text
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n')
    .split('\n')
    .filter((l) => l.trim());

  // Détection du séparateur si non fourni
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
      if (ch === '"')       { inQ = !inQ; }
      else if (ch === sep && !inQ) { fields.push(cur.trim()); cur = ''; }
      else                  { cur += ch; }
    }
    fields.push(cur.trim());
    return fields.map((f) => f.replace(/^"|"$/g, '').trim());
  };

  const allRows = lines.map(parseRow);
  // Trouver la ligne d'en-tête (première ligne non vide avec plusieurs colonnes)
  const headerIdx = allRows.findIndex((r) => r.length > 2 && r.some((c) => /[a-zA-ZÀ-ÿ]{2,}/.test(c)));
  if (headerIdx < 0) return { headers: [], rows: allRows };
  return {
    headers: allRows[headerIdx].map((h) => h.toLowerCase().trim()),
    rows:    allRows.slice(headerIdx + 1).filter((r) => r.some((c) => c.trim())),
  };
};

// ─────────────────────────────────────────────────────────────────────────────
// DÉTECTION + PARSEURS PAR BANQUE
// ─────────────────────────────────────────────────────────────────────────────

const detectBank = (headers, rawText) => {
  // OFX/QFX : fichier structuré XML-like
  if (/<OFX>|<STMTTRNRS>|OFXHEADER/i.test(rawText)) return 'ofx';

  const h = headers.join('|');

  // ── Néo-banques (détection très spécifique) ──
  if (/partner.?iban|partner.?name|amount \(eur\)/.test(h))      return 'n26';
  if (/started.?date|completed.?date/.test(h))                    return 'revolut';
  if (/transferwise|running.?balance|exchange.?rate/.test(h))     return 'wise';
  if (/emetteur|beneficiaire|operation.?type|gross.?amount/.test(h)) return 'qonto';

  // ── Banques françaises classiques ──
  if (/dateop|accountnum/.test(h))                                return 'boursorama';
  if (/montant.de.l.op/.test(h) || /devise.de.l.op/.test(h))    return 'la_banque_postale';
  if (/libellé.de.l.op|libellé.opération/.test(h))               return 'bpce';
  if (/devise/.test(h) && /libellé/.test(h))                     return 'bnp';
  if (/solde/.test(h) && /référence/.test(h) && /date valeur/.test(h)) return 'sg';
  if (/valeur/.test(h) && /référence/.test(h) && /débit/.test(h))      return 'cic';
  if (/date opération/.test(h) && /débit/.test(h) && /crédit/.test(h)) return 'lcl';
  if (/libellé/.test(h) && /débit/.test(h) && /crédit/.test(h))        return 'ca';
  if (/montant eur/.test(h) || (headers.length === 3 && /montant/.test(h))) return 'fortuneo';
  // Bunq : 'counterpart' est une colonne exclusive à Bunq
  if (/counterpart/.test(h))                                                  return 'bunq';
  return 'generic';
};

const idx = (headers, ...terms) => {
  for (const t of terms) {
    const i = headers.findIndex((h) => h.includes(t));
    if (i >= 0) return i;
  }
  return -1;
};

const PARSERS = {
  /** BNP Paribas: Date;Libellé;Montant;Devise */
  bnp: ({ rows, headers }) =>
    rows.map((r) => ({
      date:   toFrDate(r[0]),
      label:  r[1] || '',
      amount: parseAmt(r[2]),
    })),

  /** Boursorama: dateOp;dateVal;label;category;supplierFound;amount;accountNum;... */
  boursorama: ({ rows, headers }) =>
    rows.map((r) => ({
      date:   toFrDate(r[0]),
      label:  r[2] || r[3] || '',
      amount: parseAmt(r[5]),
    })),

  /** Société Générale: Date;Libellé;Référence;Date valeur;Montant;Solde */
  sg: ({ rows, headers }) =>
    rows.map((r) => ({
      date:   toFrDate(r[0]),
      label:  r[1] || '',
      amount: parseAmt(r[4]),
    })),

  /** CIC / Crédit Mutuel: Date;Valeur;"Libellé";"Référence";Débit;Crédit */
  cic: ({ rows, headers }) =>
    rows.map((r) => {
      const debit  = parseAmt(r[4]) ?? 0;
      const credit = parseAmt(r[5]) ?? 0;
      return {
        date:   toFrDate(r[0]),
        label:  r[2] || '',
        amount: credit > 0 ? credit : -debit,
      };
    }),

  /** Crédit Agricole: "Date";"Libellé";"Débit";"Crédit" */
  ca: ({ rows, headers }) => {
    const di = idx(headers, 'débit', 'debit');
    const ci = idx(headers, 'crédit', 'credit');
    const li = idx(headers, 'libellé', 'label', 'opération', 'description');
    const dt = idx(headers, 'date');
    return rows.map((r) => {
      const debit  = di >= 0 ? (parseAmt(r[di]) ?? 0) : 0;
      const credit = ci >= 0 ? (parseAmt(r[ci]) ?? 0) : 0;
      return {
        date:   toFrDate(r[dt >= 0 ? dt : 0]),
        label:  r[li >= 0 ? li : 1] || '',
        amount: credit > 0 ? credit : -Math.abs(debit),
      };
    });
  },

  /** LCL: Date opération;Date valeur;Libellé;Débit;Crédit */
  lcl: ({ rows, headers }) => PARSERS.ca({ rows, headers }),

  /** Fortuneo: Date opération;Libellé;Montant EUR */
  fortuneo: ({ rows, headers }) =>
    rows.map((r) => ({
      date:   toFrDate(r[0]),
      label:  r[1] || '',
      amount: parseAmt(r[2]),
    })),

  /** Hello Bank — même format BNP */
  hellobank: ({ rows, headers }) => PARSERS.bnp({ rows, headers }),

  /** OFX/QFX — format XML-like */
  ofx: ({ rawText }) => {
    const txs = [];
    const re  = /<STMTTRN>([\s\S]*?)<\/STMTTRN>/gi;
    const get = (block, tag) => {
      const m = block.match(new RegExp(`<${tag}>([^<\\n]+)`, 'i'));
      return m ? m[1].trim() : '';
    };
    let m;
    while ((m = re.exec(rawText)) !== null) {
      const b   = m[1];
      const amt = parseAmt(get(b, 'TRNAMT'));
      const dt  = get(b, 'DTPOSTED') || get(b, 'DTUSER');
      const lbl = get(b, 'NAME') || get(b, 'MEMO') || get(b, 'PAYEE') || 'Transaction';
      if (amt !== null) txs.push({ date: toFrDate(dt), label: lbl, amount: amt });
    }
    return txs;
  },

  /** Bunq — deux variantes selon la présence de la colonne "Interest Date"
   *  Standard :   Date, Amount, Account, Counterpart, Name, Description, Balance
   *  + Interest:  Date, Interest Date, Amount, Account, Counterpart, Name, Description, Balance
   *  Le label privilégie "Name" (nom du marchand/destinataire) sur "Description" */
  bunq: ({ rows, headers }) => {
    const dtI   = idx(headers, 'date');
    const amtI  = idx(headers, 'amount');
    // "Name" = nom du tiers ; "Description" = note de l'opération
    const nameI = idx(headers, 'name');
    const descI = idx(headers, 'description');
    return rows.map((r) => {
      // Construit un label lisible : "Nom — description" si les deux sont renseignés
      const name = (r[nameI >= 0 ? nameI : 4] || '').trim();
      const desc = (r[descI >= 0 ? descI : 5] || '').trim();
      const label = name && desc && name !== desc
        ? `${name} — ${desc}`
        : name || desc || 'Transaction';
      return {
        date:   toFrDate(r[dtI >= 0 ? dtI : 0]),
        label,
        amount: parseAmt(r[amtI >= 0 ? amtI : 1]),
      };
    });
  },

  /** La Banque Postale: Date opération;Libellé opération;Montant de l'opération;Devise */
  la_banque_postale: ({ rows }) =>
    rows.map((r) => ({
      date:   toFrDate(r[0]),
      label:  r[1] || '',
      amount: parseAmt(r[2]),
    })),

  /** Caisse d'Épargne / Banque Populaire (groupe BPCE)
   *  Format : Date;Libellé de l'opération;Valeur;Montant;Solde
   *  ou      : Date;Valeur;Libellé;Débit;Crédit */
  bpce: ({ rows, headers }) => {
    const mtI = idx(headers, 'montant', 'amount');
    const dtI = idx(headers, 'date');
    const lblI = idx(headers, "libellé de l'opération", 'libellé', 'label', 'opération');
    const diI = idx(headers, 'débit', 'debit');
    const ciI = idx(headers, 'crédit', 'credit');
    return rows.map((r) => {
      let amount;
      if (mtI >= 0) {
        amount = parseAmt(r[mtI]);
      } else {
        const d = diI >= 0 ? (parseAmt(r[diI]) ?? 0) : 0;
        const c = ciI >= 0 ? (parseAmt(r[ciI]) ?? 0) : 0;
        amount = c > 0 ? c : -Math.abs(d);
      }
      return {
        date:   toFrDate(r[dtI >= 0 ? dtI : 0]),
        label:  r[lblI >= 0 ? lblI : 1] || '',
        amount: amount ?? 0,
      };
    });
  },

  /** Revolut: Type,Product,Started Date,Completed Date,Description,Amount,Fee,Currency,State,Balance */
  revolut: ({ rows, headers }) => {
    const dtI   = idx(headers, 'completed date', 'started date');
    const lblI  = idx(headers, 'description');
    const amtI  = idx(headers, 'amount');
    const stateI = idx(headers, 'state');
    return rows
      .filter((r) => !stateI || stateI < 0 || (r[stateI] || '').toLowerCase() !== 'declined')
      .map((r) => ({
        date:   toFrDate(r[dtI >= 0 ? dtI : 0]),
        label:  r[lblI >= 0 ? lblI : 4] || '',
        amount: parseAmt(r[amtI >= 0 ? amtI : 5]),
      }));
  },

  /** N26: "Booking Date","Value Date","Partner Name","Partner Iban","Type","Payment Reference","Account Name","Amount (EUR)",... */
  n26: ({ rows, headers }) => {
    const dtI  = idx(headers, 'booking date', 'date');
    const lblI = idx(headers, 'partner name', 'description', 'libellé');
    const amtI = idx(headers, 'amount (eur)', 'amount', 'montant');
    return rows.map((r) => ({
      date:   toFrDate(r[dtI >= 0 ? dtI : 0]),
      label:  r[lblI >= 0 ? lblI : 2] || '',
      amount: parseAmt(r[amtI >= 0 ? amtI : 7]),
    }));
  },

  /** Wise: TransferWise ID,Date,Amount,Currency,Description,Payment Reference,Running Balance,... */
  wise: ({ rows, headers }) => {
    const dtI  = idx(headers, 'date');
    const lblI = idx(headers, 'description', 'recipient name', 'details');
    const amtI = idx(headers, 'amount');
    return rows
      .filter((r) => {
        // Filtrer les lignes de frais (Amount en même devise que Currency = transaction réelle)
        const amt = parseAmt(r[amtI >= 0 ? amtI : 2]);
        return amt !== null && amt !== 0;
      })
      .map((r) => ({
        date:   toFrDate(r[dtI >= 0 ? dtI : 1]),
        label:  r[lblI >= 0 ? lblI : 4] || '',
        amount: parseAmt(r[amtI >= 0 ? amtI : 2]),
      }));
  },

  /** Qonto: id;emetteur;beneficiaire;libellé;side;operation_type;currency;amount;...
   *  Le champ "side" indique la direction : "debit" ou "credit" */
  qonto: ({ rows, headers }) => {
    const lblI  = idx(headers, 'libellé', 'label', 'description', 'beneficiaire');
    const amtI  = idx(headers, 'amount', 'gross_amount', 'montant');
    const sideI = idx(headers, 'side');
    const dtI   = idx(headers, 'date', 'settled_at', 'emitted_at');
    return rows.map((r) => {
      const rawAmt = Math.abs(parseAmt(r[amtI >= 0 ? amtI : 7]) ?? 0);
      const isDebit = sideI >= 0 ? (r[sideI] || '').toLowerCase() === 'debit' : rawAmt < 0;
      return {
        date:   toFrDate(r[dtI >= 0 ? dtI : 0]),
        label:  r[lblI >= 0 ? lblI : 3] || '',
        amount: isDebit ? -rawAmt : rawAmt,
      };
    });
  },

  /** Format générique — détection automatique des colonnes */
  generic: ({ rows, headers }) => {
    const amtI = idx(headers, 'montant', 'amount', 'valeur', 'sum');
    const dtI  = idx(headers, 'date');
    const lblI = idx(headers, 'libellé', 'label', 'description', 'opération', 'désignation', 'intitulé');
    const diI  = idx(headers, 'débit', 'debit');
    const ciI  = idx(headers, 'crédit', 'credit');
    return rows.map((r) => {
      let amount;
      if (amtI >= 0) {
        amount = parseAmt(r[amtI]);
      } else if (diI >= 0 || ciI >= 0) {
        const d = diI >= 0 ? (parseAmt(r[diI]) ?? 0) : 0;
        const c = ciI >= 0 ? (parseAmt(r[ciI]) ?? 0) : 0;
        amount  = c > 0 ? c : -Math.abs(d);
      } else {
        amount = parseAmt(r[2] ?? r[r.length - 1]);
      }
      return {
        date:   toFrDate(r[dtI >= 0 ? dtI : 0]),
        label:  r[lblI >= 0 ? lblI : 1] || 'Transaction',
        amount: amount ?? 0,
      };
    });
  },
};

// ─────────────────────────────────────────────────────────────────────────────
// DÉDUPLICATION
// ─────────────────────────────────────────────────────────────────────────────
const normDate = (d) => {
  if (!d) return '';
  if (d === "Aujourd'hui") return new Date().toLocaleDateString('fr-FR');
  if (d === 'Hier') { const y = new Date(); y.setDate(y.getDate() - 1); return y.toLocaleDateString('fr-FR'); }
  return d;
};

const isDuplicate = (parsed, existing) =>
  existing.some((e) => {
    const sameAmt  = Math.abs(e.amount - parsed.amount) < 0.02;
    const sameDate = normDate(e.date) === parsed.date;
    return sameAmt && sameDate;
  });


// Catégories disponibles pour le select de la preview
const ALL_CAT_IDS = [
  'shopping','food','housing','transport','pro','bills','fun','travel',
  'salary','freelance','rental','transfer','other_in',
];

// ─────────────────────────────────────────────────────────────────────────────
// COMPOSANT PRINCIPAL
// ─────────────────────────────────────────────────────────────────────────────
const BankImporter = ({ onImport, existingTransactions = [], accounts = [], onClose }) => {
  const [step,         setStep]         = useState('upload');   // 'upload' | 'preview' | 'done'
  const [isDragging,   setIsDragging]   = useState(false);
  const [parsing,      setParsing]      = useState(false);
  const [error,        setError]        = useState(null);
  const [bankId,       setBankId]       = useState(null);
  const [fileName,     setFileName]     = useState('');
  const [parsed,       setParsed]       = useState([]);         // { date, label, amount, category, isDupe }
  const [selectedAccId, setSelectedAccId] = useState(accounts[0]?.id ?? null);
  const fileRef = useRef(null);

  // ── Traitement du fichier ─────────────────────────────────────────────────
  const processFile = useCallback(async (file) => {
    if (!file) return;
    setError(null);
    setParsing(true);
    setFileName(file.name);

    try {
      const text = await file.text();
      let rawTxs = [];
      let detectedBank = 'generic';

      if (/<OFX>|<STMTTRNRS>|OFXHEADER/i.test(text)) {
        detectedBank = 'ofx';
        rawTxs = PARSERS.ofx({ rawText: text });
      } else {
        const { headers, rows } = parseCSVText(text);
        if (!headers.length || !rows.length) throw new Error('Aucune donnée lisible dans ce fichier.');
        detectedBank = detectBank(headers, text);
        const parser = PARSERS[detectedBank] ?? PARSERS.generic;
        rawTxs = parser({ rows, headers, rawText: text });
      }

      // Filtrer les lignes invalides
      const valid = rawTxs.filter((t) => t.amount !== null && t.amount !== 0 && t.label);

      if (!valid.length) throw new Error('Aucune transaction valide trouvée. Vérifiez le format du fichier.');

      // Enrichissement : catégorie + détection doublon + id stable pour key React
      const enriched = valid.map((t, i) => ({
        ...t,
        _id:      `tx_${i}_${t.date}_${t.amount}`,
        category: guessCategory(t.label, t.amount > 0),
        isDupe:   isDuplicate(t, existingTransactions),
      }));

      setBankId(detectedBank);
      setParsed(enriched);
      setStep('preview');
    } catch (e) {
      setError(e.message || 'Erreur de lecture du fichier.');
    } finally {
      setParsing(false);
    }
  }, [existingTransactions]);

  const handleFiles = useCallback((files) => {
    const file = Array.from(files)[0];
    if (!file) return;
    const ext = file.name.split('.').pop().toLowerCase();
    if (!['csv', 'ofx', 'qfx', 'txt'].includes(ext)) {
      setError('Format non supporté. Acceptés : .csv, .ofx, .qfx, .txt');
      return;
    }
    processFile(file);
  }, [processFile]);

  const handleDrop = useCallback((e) => {
    e.preventDefault(); setIsDragging(false);
    handleFiles(e.dataTransfer.files);
  }, [handleFiles]);

  // ── Changement de catégorie dans la preview ───────────────────────────────
  const setCategory = useCallback((rowIdx, cat) => {
    setParsed((prev) => prev.map((t, i) => i === rowIdx ? { ...t, category: cat } : t));
  }, []);

  // ── Import final ──────────────────────────────────────────────────────────
  const handleImport = useCallback(() => {
    const toImport = parsed
      .filter((t) => !t.isDupe)
      .map((t) => ({
        id:        Date.now() + Math.random(),
        name:      t.label.trim(),
        date:      t.date,
        amount:    t.amount,
        category:  t.category,
        accountId: selectedAccId,
        imported:  true,
      }));

    onImport(toImport, selectedAccId);
    setStep('done');
  }, [parsed, selectedAccId, onImport]);

  // ── Stats preview (mémoïsées — parsed peut avoir des centaines de lignes) ──
  const { newTxs, dupes, totalIn, totalOut } = useMemo(() => {
    const newTxs  = parsed.filter((t) => !t.isDupe);
    const dupes   = parsed.filter((t) =>  t.isDupe);
    const totalIn  = newTxs.filter((t) => t.amount > 0).reduce((s, t) => s + t.amount, 0);
    const totalOut = newTxs.filter((t) => t.amount < 0).reduce((s, t) => s + Math.abs(t.amount), 0);
    return { newTxs, dupes, totalIn, totalOut };
  }, [parsed]);
  const bank = SUPPORTED_BANKS.find((b) => b.id === bankId);



  // ─────────────────────────────────────────────────────────────────────────
  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/50 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="w-full sm:max-w-2xl max-h-[95vh] bg-white dark:bg-slate-900 sm:rounded-3xl shadow-2xl flex flex-col overflow-hidden animate-in slide-in-from-bottom-4 duration-300">

        {/* ── Header ── */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 dark:border-slate-800 shrink-0">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-blue-50 dark:bg-blue-900/20 rounded-xl">
              <Building2 size={18} className="text-blue-500 dark:text-blue-400" />
            </div>
            <div>
              <h2 className="font-black text-slate-800 dark:text-slate-200 text-base">Importer un relevé bancaire</h2>
              <p className="text-[11px] text-slate-400 dark:text-slate-500">CSV · OFX · QFX</p>
            </div>
          </div>
          <button type="button" onClick={onClose}
            className="p-2 rounded-xl text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-all cursor-pointer">
            <X size={18} />
          </button>
        </div>

        {/* ── Steps indicator ── */}
        <div className="flex items-center gap-2 px-6 py-3 border-b border-slate-50 dark:border-slate-800/60 shrink-0">
          {['Fichier', 'Aperçu', 'Importé'].map((label, i) => {
            const stepIds = ['upload', 'preview', 'done'];
            const current = stepIds.indexOf(step);
            const active  = i === current;
            const done    = i < current;
            return (
              <React.Fragment key={label}>
                <div className={`flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wide ${active ? 'text-blue-600 dark:text-blue-400' : done ? 'text-emerald-500' : 'text-slate-300 dark:text-slate-600'}`}>
                  <div className={`w-5 h-5 rounded-full flex items-center justify-center text-[9px] font-black shrink-0 ${active ? 'bg-blue-600 text-white' : done ? 'bg-emerald-500 text-white' : 'bg-slate-100 dark:bg-slate-800 text-slate-400'}`}>
                    {done ? <Check size={10} /> : i + 1}
                  </div>
                  <span className="hidden sm:block">{label}</span>
                </div>
                {i < 2 && <div className={`flex-1 h-px ${done ? 'bg-emerald-300 dark:bg-emerald-700' : 'bg-slate-100 dark:bg-slate-800'}`} />}
              </React.Fragment>
            );
          })}
        </div>

        {/* ── Corps scrollable ── */}
        <div className="flex-1 overflow-y-auto">

          {/* ──────────── STEP 1 : UPLOAD ──────────── */}
          {step === 'upload' && (
            <div className="p-6 space-y-5">
              {/* Zone de drop */}
              <div
                onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
                onDragLeave={() => setIsDragging(false)}
                onDrop={handleDrop}
                onClick={() => fileRef.current?.click()}
                className={`relative border-2 border-dashed rounded-2xl p-10 flex flex-col items-center gap-3 cursor-pointer transition-all ${
                  isDragging
                    ? 'border-blue-400 bg-blue-50 dark:bg-blue-900/10'
                    : 'border-slate-200 dark:border-slate-700 hover:border-blue-300 dark:hover:border-blue-700 hover:bg-slate-50 dark:hover:bg-slate-800/50'
                }`}
              >
                {parsing ? (
                  <>
                    <Loader2 size={32} className="text-blue-400 animate-spin" />
                    <p className="text-sm font-bold text-slate-500 dark:text-slate-400">Analyse en cours…</p>
                  </>
                ) : (
                  <>
                    <div className="p-4 bg-slate-100 dark:bg-slate-800 rounded-2xl">
                      <Upload size={28} className="text-slate-400 dark:text-slate-500" />
                    </div>
                    <div className="text-center">
                      <p className="text-sm font-bold text-slate-700 dark:text-slate-300">Glissez votre relevé ici</p>
                      <p className="text-xs text-slate-400 dark:text-slate-500 mt-1">ou cliquez pour sélectionner un fichier</p>
                    </div>
                    <div className="flex items-center gap-2 text-[10px] font-bold text-slate-400">
                      <FileText size={11} /> CSV
                      <span className="text-slate-200 dark:text-slate-700">·</span>
                      <FileText size={11} /> OFX
                      <span className="text-slate-200 dark:text-slate-700">·</span>
                      <FileText size={11} /> QFX
                    </div>
                  </>
                )}
                <input
                  ref={fileRef}
                  type="file"
                  accept=".csv,.ofx,.qfx,.txt"
                  className="hidden"
                  onChange={(e) => handleFiles(e.target.files)}
                />
              </div>

              {error && (
                <div className="flex items-start gap-3 p-4 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800/30 rounded-2xl animate-in fade-in duration-200">
                  <AlertCircle size={16} className="text-red-500 shrink-0 mt-0.5" />
                  <p className="text-sm font-bold text-red-600 dark:text-red-400">{error}</p>
                </div>
              )}

              {/* Banques supportées */}
              <div>
                <p className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest mb-3">Banques supportées</p>
                <div className="flex flex-wrap gap-2">
                  {SUPPORTED_BANKS.map((b) => (
                    <span key={b.id} className={`text-[10px] font-bold px-2.5 py-1 rounded-full ${b.color}`}>
                      {b.name}
                    </span>
                  ))}
                </div>
              </div>

              {/* Instructions */}
              <div className="bg-slate-50 dark:bg-slate-800/50 rounded-2xl p-4">
                <p className="text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-2">Comment exporter depuis votre banque ?</p>
                <div className="space-y-1.5">
                  {[
                    ['BNP Paribas',       'Mes comptes → Télécharger → CSV'],
                    ['Crédit Agricole',   'Opérations → Export → Format CSV'],
                    ['Société Générale',  'Comptes → Télécharger l\'historique'],
                    ['Boursorama',        'Compte → Télécharger au format CSV'],
                    ['CIC / Crédit Mutuel','Mon compte → Télécharger → CSV/OFX'],
                    ['La Banque Postale', 'Mes comptes → Télécharger → CSV'],
                    ['Caisse d\'Épargne', 'Comptes → Télécharger → CSV'],
                    ['Revolut',           'Compte → Relevé → Exporter CSV'],
                    ['N26',               'Compte → Relevés → Télécharger CSV'],
                    ['Wise',              'Relevé de compte → Télécharger → CSV'],
                    ['Qonto',             'Transactions → Exporter → CSV'],
                    ['Bunq',              'Compte → Relevés → Télécharger CSV'],
                  ].map(([bank, path]) => (
                    <div key={bank} className="flex items-center gap-2 text-[10px] text-slate-500 dark:text-slate-400">
                      <ChevronRight size={10} className="text-slate-300 shrink-0" />
                      <span className="font-bold text-slate-600 dark:text-slate-300 w-32 shrink-0">{bank}</span>
                      <span>{path}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* ──────────── STEP 2 : PREVIEW ──────────── */}
          {step === 'preview' && (
            <div className="flex flex-col gap-0">

              {/* Résumé */}
              <div className="p-5 border-b border-slate-50 dark:border-slate-800/60 space-y-4">
                {/* Banque détectée */}
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className={`text-[11px] font-black px-3 py-1 rounded-full ${bank?.color ?? 'bg-slate-100 dark:bg-slate-800 text-slate-500'}`}>
                      {bank?.name ?? 'Format inconnu'}
                    </span>
                    <span className="text-[10px] text-slate-400 dark:text-slate-500">{fileName}</span>
                  </div>
                  <button type="button" onClick={() => { setStep('upload'); setError(null); }}
                    className="flex items-center gap-1 text-[10px] font-bold text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 cursor-pointer">
                    <RefreshCw size={11} /> Changer
                  </button>
                </div>

                {/* Stats */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div className="bg-blue-50 dark:bg-blue-900/10 rounded-2xl p-3 text-center">
                    <div className="text-lg font-black text-blue-600 dark:text-blue-400">{newTxs.length}</div>
                    <div className="text-[9px] font-bold text-slate-400 uppercase tracking-wide">À importer</div>
                  </div>
                  <div className="bg-slate-50 dark:bg-slate-800/50 rounded-2xl p-3 text-center">
                    <div className="text-lg font-black text-slate-500 dark:text-slate-400">{dupes.length}</div>
                    <div className="text-[9px] font-bold text-slate-400 uppercase tracking-wide">Doublons ignorés</div>
                  </div>
                  <div className="bg-emerald-50 dark:bg-emerald-900/10 rounded-2xl p-3 text-center">
                    <div className="text-sm font-black text-emerald-600 dark:text-emerald-400">+{formatPrice(totalIn)} €</div>
                    <div className="text-[9px] font-bold text-slate-400 uppercase tracking-wide">Entrées</div>
                  </div>
                  <div className="bg-rose-50 dark:bg-rose-900/10 rounded-2xl p-3 text-center">
                    <div className="text-sm font-black text-rose-600 dark:text-rose-400">−{formatPrice(totalOut)} €</div>
                    <div className="text-[9px] font-bold text-slate-400 uppercase tracking-wide">Dépenses</div>
                  </div>
                </div>

                {/* Compte cible */}
                {accounts.length > 0 && (
                  <div>
                    <p className="text-[9px] font-bold text-slate-400 uppercase tracking-widest mb-2">Associer au compte</p>
                    <div className="flex gap-2 flex-wrap">
                      {accounts.map((a) => (
                        <button key={a.id} type="button" onClick={() => setSelectedAccId(a.id)}
                          className={`px-3 py-1.5 rounded-xl text-[10px] font-bold border transition-all cursor-pointer ${
                            selectedAccId === a.id
                              ? 'bg-slate-800 dark:bg-slate-200 text-white dark:text-slate-900 border-slate-800'
                              : 'bg-white dark:bg-slate-800 text-slate-500 border-slate-200 dark:border-slate-700 hover:border-slate-400'
                          }`}>
                          {a.name}
                        </button>
                      ))}
                      <button type="button" onClick={() => setSelectedAccId(null)}
                        className={`px-3 py-1.5 rounded-xl text-[10px] font-bold border transition-all cursor-pointer ${
                          selectedAccId === null
                            ? 'bg-slate-800 dark:bg-slate-200 text-white dark:text-slate-900 border-slate-800'
                            : 'bg-white dark:bg-slate-800 text-slate-400 border-slate-200 dark:border-slate-700 hover:border-slate-400'
                        }`}>
                        Sans compte
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {/* En-tête table */}
              <div className="flex items-center gap-3 px-5 py-2.5 bg-slate-50 dark:bg-slate-800/50 border-b border-slate-100 dark:border-slate-800 text-[9px] font-bold text-slate-400 uppercase tracking-widest">
                <div className="w-20 shrink-0">Date</div>
                <div className="flex-1">Libellé</div>
                <div className="w-24 shrink-0">Catégorie</div>
                <div className="w-24 text-right shrink-0">Montant</div>
              </div>

              {/* Lignes */}
              <div className="divide-y divide-slate-50 dark:divide-slate-800/60">
                {parsed.map((tx, i) => (
                  <div key={tx._id ?? i} className={`flex items-center gap-3 px-5 py-2.5 text-xs transition-colors ${
                    tx.isDupe ? 'opacity-30 bg-slate-50/50 dark:bg-slate-800/20' : 'hover:bg-slate-50 dark:hover:bg-slate-800/30'
                  }`}>
                    <div className="w-20 shrink-0 font-mono text-[10px] text-slate-500 dark:text-slate-400">{tx.date}</div>
                    <div className="flex-1 min-w-0">
                      <div className="font-bold text-slate-700 dark:text-slate-300 truncate">{tx.label}</div>
                      {tx.isDupe && <span className="text-[9px] font-bold text-slate-400">doublon</span>}
                    </div>
                    {/* Sélecteur de catégorie inline */}
                    <div className="w-24 shrink-0">
                      {!tx.isDupe ? (
                        <select
                          value={tx.category}
                          onChange={(e) => setCategory(i, e.target.value)}
                          className="w-full text-[9px] font-bold bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg px-1.5 py-1 text-slate-600 dark:text-slate-300 outline-none cursor-pointer"
                        >
                          <optgroup label="Dépenses">
                            {['shopping','food','housing','transport','pro','bills','fun','travel'].map((c) => (
                              <option key={c} value={c}>{c}</option>
                            ))}
                          </optgroup>
                          <optgroup label="Revenus">
                            {['salary','freelance','rental','transfer','other_in'].map((c) => (
                              <option key={c} value={c}>{c}</option>
                            ))}
                          </optgroup>
                        </select>
                      ) : (
                        <span className="text-[9px] text-slate-300 dark:text-slate-600 italic">—</span>
                      )}
                    </div>
                    <div className={`w-24 text-right shrink-0 font-black tabular-nums ${tx.amount >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-800 dark:text-slate-200'}`}>
                      {tx.amount >= 0 ? '+' : ''}{formatPrice(tx.amount)} €
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* ──────────── STEP 3 : DONE ──────────── */}
          {step === 'done' && (
            <div className="flex flex-col items-center justify-center py-16 px-6 text-center gap-4">
              <div className="w-16 h-16 bg-emerald-100 dark:bg-emerald-900/30 rounded-full flex items-center justify-center">
                <Check size={28} className="text-emerald-600 dark:text-emerald-400" />
              </div>
              <h3 className="text-lg font-black text-slate-800 dark:text-slate-200">
                {newTxs.length} transaction{newTxs.length > 1 ? 's' : ''} importée{newTxs.length > 1 ? 's' : ''}
              </h3>
              <p className="text-sm text-slate-400 dark:text-slate-500 max-w-xs">
                {dupes.length > 0 && `${dupes.length} doublon${dupes.length > 1 ? 's' : ''} ignoré${dupes.length > 1 ? 's' : ''}. `}
                Les transactions sont maintenant visibles dans votre historique.
              </p>
              <button type="button" onClick={onClose}
                className="mt-2 px-6 py-2.5 bg-slate-900 dark:bg-slate-700 text-white rounded-2xl text-sm font-bold hover:bg-emerald-600 dark:hover:bg-emerald-600 transition-colors cursor-pointer">
                Fermer
              </button>
            </div>
          )}
        </div>

        {/* ── Footer sticky (preview seulement) ── */}
        {step === 'preview' && (
          <div className="shrink-0 px-6 py-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-4 bg-white dark:bg-slate-900">
            <p className="text-xs text-slate-400 dark:text-slate-500">
              {newTxs.length > 0
                ? `${newTxs.length} transaction${newTxs.length > 1 ? 's' : ''} prête${newTxs.length > 1 ? 's' : ''} à importer`
                : 'Toutes les transactions sont déjà présentes.'}
            </p>
            <button
              type="button"
              onClick={handleImport}
              disabled={newTxs.length === 0}
              className="flex items-center gap-2 px-5 py-2.5 bg-blue-600 text-white rounded-2xl text-xs font-bold hover:bg-blue-500 transition-colors active:scale-95 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
            >
              <Check size={14} />
              Importer {newTxs.length > 0 ? newTxs.length : ''} transaction{newTxs.length > 1 ? 's' : ''}
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default BankImporter;