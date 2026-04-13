import React, { useEffect, useRef, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity, Wallet, Brain, ShoppingCart, Briefcase, Users, Calendar,
  ArrowRight, ArrowUpRight, ChevronRight, Check, Zap, Lock, RefreshCw,
  TrendingUp, TrendingDown, Clock, BookOpen, Home, Target,
  Building2, ScrollText, Landmark, Heart, Minus,
} from 'lucide-react';
import { Logo } from '../components/Logo';

/* ── tokens couleurs identiques au dashboard ─────────────────────── */
const C = {
  bg:       '#0B0D14',
  card:     '#131928',
  cardHov:  '#161D2E',
  border:   '#1E2535',
  borderHov:'#2A3550',
  txt:      '#E8EAF0',
  muted:    '#5A6380',
  faint:    '#2A3045',
  physique: '#E5383B',
  finance:  '#10B981',
  carriere: '#3B82F6',
  logistique:'#F59E0B',
  reseau:   '#8B5CF6',
  mental:   '#A855F7',
  calendar: '#06B6D4',
};

/* ── hook IntersectionObserver ───────────────────────────────────── */
const useReveal = (threshold = 0.12) => {
  const ref = useRef(null);
  const [v, setV] = useState(false);
  useEffect(() => {
    const obs = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setV(true); obs.disconnect(); } }, { threshold });
    if (ref.current) obs.observe(ref.current);
    return () => obs.disconnect();
  }, []);
  return [ref, v];
};

/* ── Compteur animé ──────────────────────────────────────────────── */
const Counter = ({ to, prefix='', suffix='' }) => {
  const [n, setN] = useState(0);
  const [ref, v] = useReveal();
  useEffect(() => {
    if (!v) return;
    let cur = 0;
    const step = to / 50;
    const t = setInterval(() => { cur += step; if (cur >= to) { setN(to); clearInterval(t); } else setN(Math.floor(cur)); }, 20);
    return () => clearInterval(t);
  }, [v, to]);
  return <span ref={ref}>{prefix}{n.toLocaleString('fr-FR')}{suffix}</span>;
};

/* ── Mini card dashboard — reproduction fidèle ───────────────────── */
const DashCard = ({ color, icon: Icon, title, children, delay = 0, className = '' }) => {
  const [ref, v] = useReveal();
  return (
    <div ref={ref} style={{
      background: C.card, border: `1px solid ${C.border}`,
      borderRadius: 16, padding: '20px',
      transition: `opacity .6s ${delay}ms, transform .6s ${delay}ms`,
      opacity: v ? 1 : 0, transform: v ? 'translateY(0)' : 'translateY(20px)',
    }} className={`hover:border-[${C.borderHov}] ${className}`}>
      <div className="flex items-center gap-3 mb-4">
        <div style={{ background: `${color}18`, borderRadius: 10, padding: 8 }}>
          <Icon size={17} style={{ color }} />
        </div>
        <span style={{ color: C.txt, fontWeight: 800, fontSize: 15, letterSpacing: '-.01em' }}>{title}</span>
      </div>
      {children}
    </div>
  );
};

/* ── Ligne de donnée dans une card ───────────────────────────────── */
const Row = ({ label, value, color }) => (
  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '6px 0', borderBottom: `1px solid ${C.faint}` }}>
    <span style={{ color: C.muted, fontSize: 11, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.08em' }}>{label}</span>
    <span style={{ color: color || C.txt, fontSize: 12, fontWeight: 700 }}>{value}</span>
  </div>
);

/* ── Badge pill ──────────────────────────────────────────────────── */
const Badge = ({ children, color }) => (
  <span style={{ background: `${color}22`, color, fontSize: 10, fontWeight: 800, padding: '2px 8px', borderRadius: 999, letterSpacing: '0.05em' }}>
    {children}
  </span>
);

/* ═══════════════════════════════════════════════════════════════════ */
const Landing = () => {
  const [scrolled, setScrolled] = useState(false);
  const [activeModule, setActiveModule] = useState(0);
  const scrollToFeatures = useCallback(() => document.getElementById('apercu')?.scrollIntoView({ behavior: 'smooth' }), []);

  useEffect(() => {
    const fn = () => setScrolled(window.scrollY > 50);
    window.addEventListener('scroll', fn);
    return () => window.removeEventListener('scroll', fn);
  }, []);

  /* modules pour la section interactive */
  const modules = [
    {
      id: 0, color: C.physique, icon: Activity, title: 'Physique & Nutrition',
      desc: 'Poids, séances, nutrition, hydratation. Votre corps comme premier capital.',
      preview: (
        <div>
          <div style={{ display:'flex', alignItems:'center', gap:12, marginBottom:16 }}>
            <div style={{ width:42, height:42, borderRadius:999, border:`3px solid ${C.physique}`, display:'flex', alignItems:'center', justifyContent:'center' }}>
              <span style={{ color: C.txt, fontWeight:900, fontSize:15 }}>80.1</span>
            </div>
            <div>
              <div style={{ color: C.txt, fontSize:22, fontWeight:900 }}>80.1<span style={{ fontSize:13, color: C.muted, fontWeight:500, marginLeft:4 }}>kg</span></div>
              <div style={{ color: C.muted, fontSize:10, textTransform:'uppercase', letterSpacing:'0.15em', fontWeight:700 }}>Poids actuel</div>
            </div>
          </div>
          <div style={{ background:`${C.physique}18`, borderRadius:8, padding:'6px 10px', display:'flex', justifyContent:'space-between', marginBottom:12 }}>
            <span style={{ color: C.physique, fontSize:12, fontWeight:700 }}>Séances Semaine</span>
            <span style={{ color: C.physique, fontSize:12, fontWeight:800 }}>0 / 4</span>
          </div>
          <Row label="Nutrition (kcal)" value="200 / 2500" color={C.physique} />
          <Row label="Protéines" value="5 / 180g" />
          <Row label="Eau" value="0 / 3L" />
        </div>
      ),
    },
    {
      id: 1, color: C.finance, icon: Wallet, title: 'Finance',
      desc: 'Liquidités, patrimoine, trésorerie, charges. La clarté financière sans tableur.',
      preview: (
        <div style={{ display:'flex', flexDirection:'column', gap:0 }}>
          {/* Montant + label — FinanceCard */}
          <div style={{ display:'flex', justifyContent:'space-between', alignItems:'flex-start', marginBottom:14 }}>
            <div>
              <div style={{ color: C.txt, fontSize:22, fontWeight:800, letterSpacing:'-.02em' }}>
                0,00 <span style={{ fontSize:13, color: C.muted, fontWeight:400 }}>€</span>
              </div>
              <div style={{ color: C.muted, fontSize:9, textTransform:'uppercase', letterSpacing:'0.14em', fontWeight:700, marginTop:3 }}>
                Liquidités Disponibles
              </div>
            </div>
          </div>

          {/* Jauge trésorerie */}
          <div style={{ marginBottom:14 }}>
            <div style={{ display:'flex', justifyContent:'space-between', fontSize:9, fontWeight:700, textTransform:'uppercase', letterSpacing:'0.08em', marginBottom:5 }}>
              <span style={{ color: C.muted }}>Trésorerie vs Obj. (10k)</span>
              <span style={{ color: C.finance }}>0%</span>
            </div>
            <div style={{ height:5, width:'100%', background: C.faint, borderRadius:999, overflow:'hidden' }}>
              <div style={{ height:'100%', width:'0%', background: C.finance, borderRadius:999, transition:'width 1s ease' }} />
            </div>
          </div>

          {/* Bloc Patrimoine Investi — dashed border */}
          <div style={{
            marginTop:4, padding:'8px 11px',
            background: 'rgba(16,185,129,.06)',
            borderRadius:9,
            border:`1.5px dashed rgba(16,185,129,.25)`,
            display:'flex', justifyContent:'space-between', alignItems:'center',
          }}>
            <span style={{ color: C.muted, fontSize:9, fontWeight:700, textTransform:'uppercase', letterSpacing:'0.1em' }}>
              Patrimoine Investi
            </span>
            <span style={{ color: C.finance, fontSize:12, fontWeight:800 }}>
              10 633,62 €
            </span>
          </div>
        </div>
      ),
    },
    {
      id: 2, color: C.carriere, icon: Briefcase, title: 'Carrière',
      desc: 'Affaires actives, objectifs, volume. Pilotez votre activité comme une entreprise.',
      preview: (
        <div>
          <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr 1fr', gap:8, marginBottom:16 }}>
            {[['1','Cibles', C.carriere],['0','Actifs',C.muted],['0','Vol. €',C.muted]].map(([n,l,c])=>(
              <div key={l} style={{ background: C.faint, borderRadius:10, padding:'10px 8px', textAlign:'center' }}>
                <div style={{ color: c, fontSize:20, fontWeight:900 }}>{n}</div>
                <div style={{ color: C.muted, fontSize:9, textTransform:'uppercase', letterSpacing:'0.1em', fontWeight:700, marginTop:2 }}>{l}</div>
              </div>
            ))}
          </div>
          <div style={{ background: C.faint, borderRadius:10, padding:'12px', textAlign:'center', color: C.muted, fontSize:13, fontWeight:600 }}>
            + Ajouter une affaire
          </div>
        </div>
      ),
    },
    {
      id: 3, color: C.logistique, icon: Home, title: 'Logistique',
      desc: 'Courses, urgences, tâches domestiques. Le fond de vie géré sans friction.',
      preview: (
        <div>
          <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:8, marginBottom:12 }}>
            {[['2','Urgentes',C.physique],['3','Tâches',C.logistique]].map(([n,l,c])=>(
              <div key={l} style={{ background:`${c}18`, borderRadius:10, padding:'12px', textAlign:'center' }}>
                <div style={{ color: c, fontSize:24, fontWeight:900 }}>{n}</div>
                <div style={{ color: c, fontSize:9, textTransform:'uppercase', letterSpacing:'0.1em', fontWeight:700, marginTop:2 }}>{l}</div>
              </div>
            ))}
          </div>
          {[['médecin','J-2',C.logistique],['Appel Marguerite','J-3',C.muted],['Prendre RDV Dentiste','',C.muted]].map(([t,d,c])=>(
            <div key={t} style={{ display:'flex', justifyContent:'space-between', alignItems:'center', padding:'5px 0', borderBottom:`1px solid ${C.faint}` }}>
              <span style={{ color: C.txt, fontSize:12, fontWeight:600 }}>{t}</span>
              {d && <Badge color={c}>{d}</Badge>}
            </div>
          ))}
        </div>
      ),
    },
    {
      id: 4, color: C.reseau, icon: Users, title: 'Réseau',
      desc: 'CRM personnel, priorités, relances. Ne perdez plus jamais un contact clé.',
      preview: (
        <div>
          <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:10 }}>
            <span style={{ color: C.muted, fontSize:10, textTransform:'uppercase', letterSpacing:'0.15em', fontWeight:700 }}>Priorités</span>
            <Badge color={C.logistique}>3 en attente</Badge>
          </div>
          {[['Contact Famille'],['Expert Comptable'],['Conseiller Juridique']].map(([n])=>(
            <div key={n} style={{ display:'flex', justifyContent:'space-between', alignItems:'center', padding:'7px 0', borderBottom:`1px solid ${C.faint}` }}>
              <div style={{ display:'flex', alignItems:'center', gap:8 }}>
                <div style={{ width:8, height:8, borderRadius:999, background: C.reseau }} />
                <span style={{ color: C.txt, fontSize:12, fontWeight:600 }}>{n}</span>
              </div>
              <Badge color={C.physique}>URGENT</Badge>
            </div>
          ))}
        </div>
      ),
    },
    {
      id: 5, color: C.mental, icon: Brain, title: 'Mental OS',
      desc: 'Deep Work, Dojo, Journal, La Matrice. Gérez votre bande passante mentale.',
      preview: (
        <div>
          <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:14 }}>
            <div>
              <div style={{ color: C.txt, fontSize:20, fontWeight:900 }}>0h00</div>
              <div style={{ color: C.muted, fontSize:9, textTransform:'uppercase', letterSpacing:'0.15em', fontWeight:700 }}>Deep Work</div>
            </div>
            <div style={{ display:'flex', gap:8 }}>
              <div style={{ background: C.faint, borderRadius:8, padding:6 }}><Zap size={14} style={{ color: C.logistique }} /></div>
            </div>
          </div>
          {[['Dojo','0 à réviser',C.mental],['Journal Intime','3 entrées',C.carriere],['La Matrice','0 livres',C.muted]].map(([l,v,c])=>(
            <Row key={l} label={l} value={v} color={c} />
          ))}
        </div>
      ),
    },
  ];

  const [r1, v1] = useReveal();
  const [r2, v2] = useReveal();
  const [r3, v3] = useReveal();
  const [r4, v4] = useReveal();

  return (
    <div style={{ background: C.bg, color: C.txt, fontFamily: "'DM Sans', system-ui, sans-serif", minHeight: '100vh', overflowX: 'hidden' }} translate="no">
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Syne:wght@400;500;600;700;800&family=DM+Sans:ital,wght@0,300;0,400;0,500;0,700;1,400&display=swap');
        .font-syne { font-family: 'Syne', sans-serif; }
        * { box-sizing: border-box; margin: 0; padding: 0; }
        ::selection { background: rgba(59,130,246,.25); color: #93C5FD; }
        @keyframes fadeUp { from { opacity:0; transform:translateY(28px); } to { opacity:1; transform:translateY(0); } }
        @keyframes fadeIn { from { opacity:0; } to { opacity:1; } }
        @keyframes pulse2 { 0%,100%{opacity:.5;} 50%{opacity:1;} }
        @keyframes scanline { 0%{transform:translateY(-100%);} 100%{transform:translateY(400%);} }
        .anim-up { animation: fadeUp .8s cubic-bezier(.16,1,.3,1) both; }
        .anim-in { animation: fadeIn 1s ease both; }
        .d1{animation-delay:.08s} .d2{animation-delay:.2s} .d3{animation-delay:.33s}
        .d4{animation-delay:.46s} .d5{animation-delay:.59s} .d6{animation-delay:.72s}
        .nav-link { color: ${C.muted}; font-size:13px; font-weight:600; text-decoration:none; transition:color .2s; }
        .nav-link:hover { color: ${C.txt}; }
        .btn-gold { background:#E8C547; color:#0B0D14; border:none; border-radius:12px; padding:11px 22px; font-size:13px; font-weight:800; cursor:pointer; display:flex; align-items:center; gap:7px; transition:all .2s; font-family:inherit; text-decoration:none; }
        .btn-gold:hover { background:#f0d060; transform:translateY(-1px); box-shadow:0 8px 24px rgba(232,197,71,.2); }
        .btn-outline { background:transparent; color:${C.muted}; border:1px solid ${C.border}; border-radius:12px; padding:11px 22px; font-size:13px; font-weight:600; cursor:pointer; transition:all .2s; font-family:inherit; text-decoration:none; display:inline-flex; align-items:center; gap:7px; }
        .btn-outline:hover { border-color:${C.borderHov}; color:${C.txt}; }
        .mod-tab { background:transparent; border:1px solid transparent; border-radius:12px; padding:10px 14px; cursor:pointer; text-align:left; transition:all .2s; font-family:inherit; display:flex; align-items:center; gap:10px; width:100%; }
        .mod-tab:hover { background:${C.faint}; }
        .mod-tab.active { border-color: var(--mc); background: color-mix(in srgb, var(--mc) 10%, transparent); }
        .grid-dash { display:grid; grid-template-columns:1fr 1fr 1fr; gap:10px; }
        @media(max-width:768px) { .grid-dash { grid-template-columns:1fr 1fr; } .hero-title { font-size: clamp(2.6rem,8vw,5rem) !important; } .hide-mobile { display:none !important; } .grid-modules { grid-template-columns:1fr !important; } }
        .glow-line { height:1px; background:linear-gradient(90deg, transparent, ${C.border} 30%, ${C.border} 70%, transparent); }
        .header-mock { background:#0F1420; border-bottom:1px solid ${C.border}; padding:10px 18px; display:flex; align-items:center; justify-content:space-between; border-radius:'16px 16px 0 0'; }
        .scanline-wrap { position:absolute; inset:0; overflow:hidden; border-radius:16px; pointer-events:none; opacity:.04; }
      `}</style>

      {/* ── NAV ──────────────────────────────────────────────── */}
      <nav style={{
        position: 'fixed', top: 0, left: 0, right: 0, zIndex: 50,
        background: scrolled ? 'rgba(11,13,20,.95)' : 'transparent',
        backdropFilter: scrolled ? 'blur(12px)' : 'none',
        borderBottom: scrolled ? `1px solid ${C.border}` : '1px solid transparent',
        transition: 'all .3s',
      }}>
        <div style={{ maxWidth:1200, margin:'0 auto', padding:'14px 24px', display:'flex', alignItems:'center', justifyContent:'space-between' }}>
          <div style={{ display:'flex', alignItems:'center', gap:10 }}>
            <div style={{ width:32, height:32, background:'#E8C547', borderRadius:8, overflow:'hidden', display:'flex', alignItems:'center', justifyContent:'center', flexShrink:0 }}>
              <Logo className="w-5 h-5" style={{ color: '#0B0D14' }} />
            </div>
            <div>
              <div className="font-syne" style={{ color: C.txt, fontWeight:800, fontSize:15, lineHeight:1, letterSpacing:'-.01em' }}>STRUCTURA</div>
              <div style={{ color: C.muted, fontSize:9, fontWeight:600, textTransform:'uppercase', letterSpacing:'0.15em' }}>Structure your life</div>
            </div>
          </div>
          <div className="hide-mobile" style={{ display:'flex', alignItems:'center', gap:24 }}>
            <button onClick={scrollToFeatures} className="nav-link" style={{ background:'none', border:'none', cursor:'pointer', fontFamily:'inherit' }}>Aperçu</button>
            <button onClick={() => document.getElementById('modules')?.scrollIntoView({ behavior:'smooth' })} className="nav-link" style={{ background:'none', border:'none', cursor:'pointer', fontFamily:'inherit' }}>Modules</button>
            <a href="/pricing" className="nav-link">Tarifs</a>
          </div>
          <div style={{ display:'flex', alignItems:'center', gap:10 }}>
            <a href="/login" className="nav-link hide-mobile">Connexion</a>
            <Link to="/dashboard" className="btn-gold">Ouvrir l'OS <ArrowRight size={14} /></Link>
          </div>
        </div>
      </nav>

      {/* ── HERO ─────────────────────────────────────────────── */}
      <section style={{ minHeight:'100vh', display:'flex', flexDirection:'column', justifyContent:'center', padding:'100px 24px 60px', maxWidth:1200, margin:'0 auto', position:'relative' }}>

        {/* Ambient glow */}
        <div style={{ position:'absolute', top:'30%', left:'50%', transform:'translate(-50%,-50%)', width:700, height:400, borderRadius:'50%', background:'radial-gradient(ellipse, rgba(59,130,246,.06) 0%, transparent 65%)', pointerEvents:'none' }} />

        {/* Tag */}
        <div className="anim-in d1" style={{ display:'inline-flex', alignItems:'center', gap:8, marginBottom:28 }}>
          <div style={{ width:6, height:6, borderRadius:999, background:C.finance, animation:'pulse2 2s ease infinite' }} />
          <span style={{ color: C.muted, fontSize:11, fontWeight:700, textTransform:'uppercase', letterSpacing:'0.22em' }}>Life Operating System · v2.0</span>
        </div>

        {/* Titre — même poids visuel que les titres de modules du dashboard */}
        <h1 className="anim-up d1 font-syne hero-title" style={{ fontSize:'clamp(3.2rem,6.5vw,6rem)', fontWeight:800, lineHeight:1.05, letterSpacing:'-.03em', marginBottom:4, color: C.txt }}>
          Tout votre système.
        </h1>
        <h1 className="anim-up d2 font-syne hero-title" style={{ fontSize:'clamp(3.2rem,6.5vw,6rem)', fontWeight:800, lineHeight:1.05, letterSpacing:'-.03em', marginBottom:4 }}>
          <span style={{ color: C.muted }}>Un seul</span>{' '}
          <span style={{ color: C.carriere }}>écran.</span>
        </h1>
        <h1 className="anim-up d3 font-syne hero-title" style={{ fontSize:'clamp(3.2rem,6.5vw,6rem)', fontWeight:800, lineHeight:1.05, letterSpacing:'-.03em', marginBottom:44, color:'#2E3C5A' }}>
          Zéro compromis.
        </h1>

        <p className="anim-up d4" style={{ color: C.muted, fontSize:16, maxWidth:480, lineHeight:1.7, marginBottom:36, fontWeight:400 }}>
          Santé, Finances, Mental, Logistique, Réseau, Calendrier — six modules connectés dans l'interface que vous voyez ici.
        </p>

        <div className="anim-up d5" style={{ display:'flex', flexWrap:'wrap', gap:12, marginBottom:56 }}>
          <Link to="/dashboard" className="btn-gold" style={{ fontSize:15, padding:'13px 28px' }}>
            Ouvrir Structura <ArrowUpRight size={15} />
          </Link>
          <button onClick={scrollToFeatures} className="btn-outline" style={{ fontSize:15, padding:'13px 28px' }}>
            Voir l'aperçu
          </button>
        </div>

        {/* Stats — style dashboard */}
        <div className="anim-up d6" style={{ display:'flex', flexWrap:'wrap', gap:0, borderTop:`1px solid ${C.border}`, paddingTop:28 }}>
          {[
            { n:6, s:'', label:'Modules de vie', c: C.carriere },
            { n:100, s:'%', label:'Données locales', c: C.finance },
            { n:0, s:'', label:'Publicité', c: C.muted },
            { n:1, s:'', label:'Dashboard central', c: C.mental },
          ].map(({ n, s, label, c }, i) => (
            <div key={i} style={{ flex:'1 1 120px', padding:'0 20px 0 0', borderRight: i<3 ? `1px solid ${C.border}` : 'none', marginRight:20 }}>
              <div className="font-syne" style={{ fontSize:32, fontWeight:800, color: c, letterSpacing:'-.02em' }}>
                <Counter to={n} suffix={s} />
              </div>
              <div style={{ color: C.muted, fontSize:11, fontWeight:600, textTransform:'uppercase', letterSpacing:'0.12em', marginTop:2 }}>{label}</div>
            </div>
          ))}
        </div>
      </section>

      <div className="glow-line" />

      {/* ── APERÇU DASHBOARD (mini-mock fidèle) ──────────────── */}
      <section id="apercu" style={{ padding:'80px 24px', maxWidth:1200, margin:'0 auto' }}>
        <div ref={r1} style={{ transition:'all .7s', opacity: v1?1:0, transform: v1?'translateY(0)':'translateY(24px)', marginBottom:48 }}>
          <p style={{ color: C.finance, fontSize:11, fontWeight:700, textTransform:'uppercase', letterSpacing:'0.22em', marginBottom:12 }}>Aperçu fidèle</p>
          <h2 className="font-syne" style={{ fontSize:'clamp(2rem,4vw,3.2rem)', fontWeight:800, color: C.txt, letterSpacing:'-.02em', lineHeight:1.1, maxWidth:600 }}>
            Ce que vous voyez<br />
            <span style={{ color: C.muted }}>est exactement ce que vous obtenez.</span>
          </h2>
        </div>

        {/* Fausse barre header du dashboard */}
        <div style={{ borderRadius:'16px 16px 0 0', background:'#0F1420', border:`1px solid ${C.border}`, borderBottom:'none', padding:'10px 16px', display:'flex', alignItems:'center', justifyContent:'space-between', flexWrap:'wrap', gap:8 }}>
          <div style={{ display:'flex', alignItems:'center', gap:12 }}>
            <div style={{ display:'flex', alignItems:'center', gap:8 }}>
              <div style={{ width:26, height:26, background:'#E8C547', borderRadius:6, overflow:'hidden', display:'flex', alignItems:'center', justifyContent:'center' }}>
                <Logo className="w-4 h-4" style={{ color:'#0B0D14' }} />
              </div>
              <div>
                <div className="font-syne" style={{ color: C.txt, fontWeight:800, fontSize:11, letterSpacing:'-.01em' }}>STRUCTURA</div>
                <div style={{ color: C.muted, fontSize:8, textTransform:'uppercase', letterSpacing:'0.1em' }}>Structure your life</div>
              </div>
            </div>
            <div style={{ marginLeft:12 }}>
              <div style={{ color: C.txt, fontWeight:700, fontSize:13 }}>Bonsoir, Clément</div>
              <div style={{ color: C.carriere, fontSize:10, fontWeight:600, display:'flex', alignItems:'center', gap:4 }}>
                <Calendar size={9} /> JEUDI 12 MARS
              </div>
            </div>
          </div>
          <div style={{ display:'flex', alignItems:'center', gap:8 }}>
            {[['0 Objectifs', C.mental], ['0% Systèmes', C.logistique], ['Capital 24h', C.carriere]].map(([t,c])=>(
              <div key={t} style={{ background: C.faint, borderRadius:8, padding:'5px 10px', fontSize:11, fontWeight:700, color: c, display:'flex', alignItems:'center', gap:5 }}>
                <span>{t}</span>
              </div>
            ))}
          </div>
          <div style={{ display:'flex', alignItems:'center', gap:8 }}>
            <div style={{ width:30, height:30, borderRadius:999, background: C.carriere, display:'flex', alignItems:'center', justifyContent:'center' }}>
              <span style={{ color:'#fff', fontWeight:800, fontSize:12 }}>C</span>
            </div>
            <div>
              <div style={{ color: C.txt, fontSize:12, fontWeight:700 }}>Clément Chrétien</div>
              <div style={{ color: C.muted, fontSize:9 }}>Pro Plan</div>
            </div>
          </div>
        </div>

        {/* Grille dashboard */}
        <div style={{ background: C.bg, border:`1px solid ${C.border}`, borderTop:'none', borderRadius:'0 0 16px 16px', padding:10 }}>
          <div className="grid-dash">
            {/* Physique */}
            <DashCard color={C.physique} icon={Activity} title="Physique & Nutrition" delay={0}>
              <div style={{ display:'flex', alignItems:'center', gap:10, marginBottom:12 }}>
                <div style={{ width:36, height:36, borderRadius:999, border:`2.5px solid ${C.physique}`, display:'flex', alignItems:'center', justifyContent:'center', flexShrink:0 }}>
                  <Activity size={14} style={{ color: C.physique }} />
                </div>
                <div>
                  <div style={{ color: C.txt, fontSize:20, fontWeight:900 }}>80.1<span style={{ fontSize:11, color:C.muted, marginLeft:3 }}>kg</span></div>
                  <div style={{ color: C.muted, fontSize:9, textTransform:'uppercase', letterSpacing:'0.12em', fontWeight:700 }}>Poids actuel</div>
                </div>
              </div>
              <div style={{ background:`${C.physique}18`, borderRadius:6, padding:'5px 8px', display:'flex', justifyContent:'space-between', marginBottom:8 }}>
                <span style={{ color: C.physique, fontSize:11, fontWeight:700 }}>Séances Semaine</span>
                <span style={{ color: C.physique, fontSize:11, fontWeight:800 }}>0 / 4</span>
              </div>
              <Row label="Nutrition" value="200 / 2500" color={C.physique} />
              <Row label="Protéines" value="5 / 180g" />
            </DashCard>

            {/* ── Finance — reproduction fidèle Finance.jsx Bento Dashboard ── */}
            <div style={{
              gridColumn: '1 / -1',
              background: C.card, border: `1px solid ${C.border}`, borderRadius: 16, overflow: 'hidden',
            }}>
              {/* Header */}
              <div style={{ padding:'14px 18px', borderBottom:`1px solid ${C.border}`, display:'flex', alignItems:'center', gap:10 }}>
                <div style={{ background:`${C.finance}18`, borderRadius:9, padding:7 }}>
                  <Wallet size={15} style={{ color: C.finance }} />
                </div>
                <span style={{ color: C.txt, fontWeight:800, fontSize:14, letterSpacing:'-.01em' }}>Pôle Finance</span>
                <span style={{ marginLeft:'auto', color: C.muted, fontSize:9, fontWeight:700, textTransform:'uppercase', letterSpacing:'0.15em' }}>Bento Dashboard</span>
              </div>

              <div style={{ padding:12, display:'flex', flexDirection:'column', gap:10 }}>

                {/* ── Hero Patrimoine Net ── */}
                <div style={{
                  background: '#0D1520', borderRadius:12, padding:'18px 20px', position:'relative', overflow:'hidden',
                  border:`1px solid ${C.border}`,
                }}>
                  {/* Glow */}
                  <div style={{ position:'absolute', top:-40, right:-40, width:180, height:180, borderRadius:'50%', background:`${C.finance}18`, filter:'blur(40px)', pointerEvents:'none' }} />
                  <div style={{ position:'relative', zIndex:1 }}>
                    <p style={{ color: C.muted, fontSize:9, fontWeight:700, textTransform:'uppercase', letterSpacing:'0.18em', marginBottom:6, display:'flex', alignItems:'center', gap:5 }}>
                      Patrimoine Net Total
                    </p>
                    {/* Montant */}
                    <div style={{ color:'#fff', fontSize:32, fontWeight:900, letterSpacing:'-.03em', marginBottom:2 }}>
                      10 633,62 <span style={{ fontSize:16, color: C.muted, fontWeight:500 }}>€</span>
                    </div>
                    {/* Barre répartition cash / investi */}
                    <div style={{ marginTop:12, marginBottom:12 }}>
                      <div style={{ display:'flex', justifyContent:'space-between', fontSize:9, fontWeight:700, textTransform:'uppercase', letterSpacing:'0.12em', color: C.muted, marginBottom:5 }}>
                        <span style={{ display:'flex', alignItems:'center', gap:4 }}>
                          <span style={{ width:6, height:6, borderRadius:999, background:'#60A5FA', display:'inline-block' }} />
                          Cash 0%
                        </span>
                        <span style={{ display:'flex', alignItems:'center', gap:4 }}>
                          Investi 100%
                          <span style={{ width:6, height:6, borderRadius:999, background: C.finance, display:'inline-block' }} />
                        </span>
                      </div>
                      <div style={{ height:6, background:'rgba(255,255,255,.08)', borderRadius:999, overflow:'hidden', display:'flex' }}>
                        <div style={{ height:'100%', width:'0%', background:'#60A5FA', borderRadius:'999px 0 0 999px' }} />
                        <div style={{ height:'100%', width:'100%', background: C.finance, borderRadius:'0 999px 999px 0' }} />
                      </div>
                    </div>
                    {/* Pills */}
                    <div style={{ display:'flex', flexWrap:'wrap', gap:6 }}>
                      {[
                        ['Investi', '10 633,62 €', C.finance],
                        ['Cash', '0,00 €', '#60A5FA'],
                        ['Charges', '-0 €/m', '#F43F5E'],
                      ].map(([label, val, c]) => (
                        <div key={label} style={{ display:'flex', alignItems:'center', gap:6, background:'rgba(255,255,255,.07)', border:'1px solid rgba(255,255,255,.08)', borderRadius:20, padding:'4px 10px' }}>
                          <span style={{ color: C.muted, fontSize:10, fontWeight:500 }}>{label}</span>
                          <span style={{ color:'#fff', fontSize:10, fontWeight:800 }}>{val}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                {/* ── 3 sous-cartes nav ── */}
                <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr 1fr', gap:8 }}>
                  {[
                    { label:'Liquidités',    val:'0,00 €',       sub:'0 compte',   icon: Landmark,   c:'#60A5FA' },
                    { label:'Portefeuille',  val:'10 633,62 €',  sub:'3 actifs',   icon: Building2,  c: C.finance },
                    { label:'Engagements',   val:'0 €/mois',     sub:'Urssaf ~0 · Abos 0 €', icon: ScrollText, c:'#F43F5E' },
                  ].map(({ label, val, sub, icon: Icon, c }) => (
                    <div key={label} style={{ background: C.bg, border:`1px solid ${C.border}`, borderRadius:10, padding:'12px 14px' }}>
                      <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:10 }}>
                        <div style={{ background:`${c}18`, borderRadius:7, padding:6 }}>
                          <Icon size={13} style={{ color: c }} />
                        </div>
                        <ChevronRight size={11} style={{ color: C.muted }} />
                      </div>
                      <p style={{ color: C.muted, fontSize:8, fontWeight:700, textTransform:'uppercase', letterSpacing:'0.12em', marginBottom:3 }}>{label}</p>
                      <div style={{ color: C.txt, fontSize:15, fontWeight:900, letterSpacing:'-.01em' }}>{val}</div>
                      <p style={{ color: C.muted, fontSize:9, marginTop:3, whiteSpace:'nowrap', overflow:'hidden', textOverflow:'ellipsis' }}>{sub}</p>
                    </div>
                  ))}
                </div>

                {/* ── Intelligence financière ── */}
                <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:8 }}>

                  {/* Score santé */}
                  <div style={{ background: C.bg, border:`1px solid ${C.border}`, borderRadius:10, padding:'14px 16px' }}>
                    <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', marginBottom:12 }}>
                      <div style={{ display:'flex', alignItems:'center', gap:6 }}>
                        <Heart size={13} style={{ color: C.finance }} />
                        <span style={{ color: C.muted, fontSize:9, fontWeight:700, textTransform:'uppercase', letterSpacing:'0.12em' }}>Santé financière</span>
                      </div>
                      <span style={{ background:`${C.finance}18`, color: C.finance, fontSize:8, fontWeight:800, padding:'2px 7px', borderRadius:999, textTransform:'uppercase', letterSpacing:'0.08em' }}>
                        Bonne santé
                      </span>
                    </div>
                    <div style={{ display:'flex', alignItems:'flex-end', gap:12, marginBottom:12 }}>
                      <span style={{ color: C.finance, fontSize:38, fontWeight:900, letterSpacing:'-.03em', lineHeight:1 }}>72</span>
                      <div style={{ flex:1, paddingBottom:4 }}>
                        <div style={{ height:7, background: C.faint, borderRadius:999, overflow:'hidden' }}>
                          <div style={{ height:'100%', width:'72%', background: C.finance, borderRadius:999 }} />
                        </div>
                        <div style={{ display:'flex', justifyContent:'space-between', fontSize:8, color: C.muted, marginTop:3 }}>
                          <span>0</span><span>50</span><span>100</span>
                        </div>
                      </div>
                    </div>
                    {[
                      ['Ratio charges/revenus', '0%', true, 'Excellent'],
                      ["Taux d'épargne", '0%', false, 'Nul'],
                      ['Diversification actifs', '24/25 pts', true, 'Diversifié'],
                    ].map(([label, val, good, tip]) => (
                      <div key={label} style={{ display:'flex', alignItems:'center', gap:6, marginBottom:5 }}>
                        <div style={{ width:6, height:6, borderRadius:999, background: good ? C.finance : '#F59E0B', flexShrink:0 }} />
                        <span style={{ color: C.muted, fontSize:9, flex:1 }}>{label}</span>
                        <span style={{ color: C.txt, fontSize:9, fontWeight:700 }}>{val}</span>
                        <span style={{ background: good ? `${C.finance}18` : 'rgba(245,158,11,.12)', color: good ? C.finance : '#F59E0B', fontSize:8, fontWeight:700, padding:'1px 5px', borderRadius:4 }}>{tip}</span>
                      </div>
                    ))}
                  </div>

                  {/* M vs M-1 + sparkline */}
                  <div style={{ display:'flex', flexDirection:'column', gap:8 }}>
                    <div style={{ background: C.bg, border:`1px solid ${C.border}`, borderRadius:10, padding:'14px 16px', flex:1 }}>
                      <div style={{ display:'flex', alignItems:'center', gap:6, marginBottom:10 }}>
                        <Activity size={13} style={{ color:'#60A5FA' }} />
                        <span style={{ color: C.muted, fontSize:9, fontWeight:700, textTransform:'uppercase', letterSpacing:'0.12em' }}>Ce mois vs précédent</span>
                      </div>
                      <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:6 }}>
                        {[['Entrées','0 €','—',true],['Dépenses','0 €','—',true]].map(([label,val,delta,up])=>(
                          <div key={label} style={{ background: C.faint, borderRadius:8, padding:'8px 10px' }}>
                            <p style={{ color: C.muted, fontSize:8, fontWeight:700, textTransform:'uppercase', letterSpacing:'0.1em', marginBottom:3 }}>{label}</p>
                            <p style={{ color: C.txt, fontSize:14, fontWeight:900 }}>{val}</p>
                            <div style={{ display:'flex', alignItems:'center', gap:3, marginTop:3, color: C.muted, fontSize:9, fontWeight:700 }}>
                              <Minus size={9} /><span>{delta}</span>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                    <div style={{ background: C.bg, border:`1px solid ${C.border}`, borderRadius:10, padding:'14px 16px' }}>
                      <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', marginBottom:8 }}>
                        <div style={{ display:'flex', alignItems:'center', gap:6 }}>
                          <TrendingUp size={13} style={{ color: C.finance }} />
                          <span style={{ color: C.muted, fontSize:9, fontWeight:700, textTransform:'uppercase', letterSpacing:'0.12em' }}>Évolution patrimoine</span>
                        </div>
                      </div>
                      <div style={{ display:'flex', alignItems:'flex-end', justifyContent:'space-between', gap:8 }}>
                        <p style={{ color: C.muted, fontSize:9, fontStyle:'italic', lineHeight:1.5 }}>Reviens le mois prochain<br/>pour voir l'évolution ✦</p>
                        {/* Sparkline factice */}
                        <svg width={80} height={28} viewBox="0 0 80 28" fill="none">
                          <polyline points="0,22 13,18 26,20 40,12 53,15 66,8 80,4" stroke={C.finance} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                          <circle cx="80" cy="4" r="2.5" fill={C.finance} />
                        </svg>
                      </div>
                    </div>
                  </div>

                </div>

              </div>
            </div>

            {/* Carrière */}
            <DashCard color={C.carriere} icon={Briefcase} title="Carrière" delay={160}>
              <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr 1fr', gap:6, marginBottom:12 }}>
                {[['1','Cibles',C.carriere],['0','Actifs',C.muted],['0','Vol. €',C.muted]].map(([n,l,c])=>(
                  <div key={l} style={{ background:C.faint, borderRadius:8, padding:'8px 4px', textAlign:'center' }}>
                    <div style={{ color:c, fontSize:18, fontWeight:900 }}>{n}</div>
                    <div style={{ color:C.muted, fontSize:8, textTransform:'uppercase', letterSpacing:'0.1em', fontWeight:700 }}>{l}</div>
                  </div>
                ))}
              </div>
              <div style={{ background:C.faint, borderRadius:8, padding:'10px', textAlign:'center', color:C.muted, fontSize:12, fontWeight:600 }}>+ Ajouter une affaire</div>
            </DashCard>

            {/* Logistique */}
            <DashCard color={C.logistique} icon={ShoppingCart} title="Logistique" delay={240}>
              <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:6, marginBottom:10 }}>
                {[['2','Urgentes',C.physique],['3','Tâches',C.logistique]].map(([n,l,c])=>(
                  <div key={l} style={{ background:`${c}18`, borderRadius:8, padding:'10px', textAlign:'center' }}>
                    <div style={{ color:c, fontSize:22, fontWeight:900 }}>{n}</div>
                    <div style={{ color:c, fontSize:8, textTransform:'uppercase', letterSpacing:'0.1em', fontWeight:700, marginTop:2 }}>{l}</div>
                  </div>
                ))}
              </div>
              {['médecin','Appel Marguerite','RDV Dentiste'].map(t=>(
                <div key={t} style={{ display:'flex', justifyContent:'space-between', padding:'4px 0', borderBottom:`1px solid ${C.faint}` }}>
                  <span style={{ color:C.txt, fontSize:11, fontWeight:600 }}>{t}</span>
                </div>
              ))}
            </DashCard>

            {/* Réseau */}
            <DashCard color={C.reseau} icon={Users} title="Réseau" delay={320}>
              <div style={{ display:'flex', justifyContent:'space-between', marginBottom:10 }}>
                <span style={{ color:C.muted, fontSize:10, textTransform:'uppercase', letterSpacing:'0.12em', fontWeight:700 }}>Priorités</span>
                <Badge color={C.logistique}>3 en attente</Badge>
              </div>
              {['Contact Famille','Expert Comptable','Conseiller Juridique'].map(n=>(
                <div key={n} style={{ display:'flex', justifyContent:'space-between', alignItems:'center', padding:'6px 0', borderBottom:`1px solid ${C.faint}` }}>
                  <div style={{ display:'flex', alignItems:'center', gap:7 }}>
                    <div style={{ width:7, height:7, borderRadius:999, background:C.reseau }} />
                    <span style={{ color:C.txt, fontSize:11, fontWeight:600 }}>{n}</span>
                  </div>
                  <Badge color={C.physique}>URGENT</Badge>
                </div>
              ))}
            </DashCard>

            {/* Mental */}
            <DashCard color={C.mental} icon={Brain} title="Mental OS" delay={400}>
              <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:12 }}>
                <div>
                  <div style={{ color:C.txt, fontSize:18, fontWeight:900 }}>0h00</div>
                  <div style={{ color:C.muted, fontSize:9, textTransform:'uppercase', letterSpacing:'0.12em', fontWeight:700 }}>Deep Work</div>
                </div>
                <div style={{ display:'flex', gap:6 }}>
                  <div style={{ background:C.faint, borderRadius:7, padding:5 }}><Zap size={12} style={{ color:C.logistique }} /></div>
                </div>
              </div>
              <Row label="Dojo" value="0 à réviser" color={C.mental} />
              <Row label="Journal Intime" value="3 entrées" color={C.carriere} />
              <Row label="La Matrice" value="0 livres" />
            </DashCard>
          </div>
        </div>
      </section>

      <div className="glow-line" />

      {/* ── MODULES INTERACTIFS ───────────────────────────────── */}
      <section id="modules" style={{ padding:'80px 24px', maxWidth:1200, margin:'0 auto' }}>
        <div ref={r2} style={{ transition:'all .7s', opacity:v2?1:0, transform:v2?'translateY(0)':'translateY(24px)', marginBottom:48 }}>
          <p style={{ color:C.mental, fontSize:11, fontWeight:700, textTransform:'uppercase', letterSpacing:'0.22em', marginBottom:12 }}>6 modules</p>
          <h2 className="font-syne" style={{ fontSize:'clamp(2rem,4vw,3.2rem)', fontWeight:800, color:C.txt, letterSpacing:'-.02em', lineHeight:1.1 }}>
            Chaque domaine de vie,<br />
            <span style={{ color:C.muted }}>un module dédié.</span>
          </h2>
        </div>

        <div className="grid-modules" style={{ display:'grid', gridTemplateColumns:'300px 1fr', gap:16, alignItems:'start' }}>
          {/* Tabs */}
          <div style={{ display:'flex', flexDirection:'column', gap:4 }}>
            {modules.map((m, i) => (
              <button key={i} className={`mod-tab ${activeModule===i?'active':''}`}
                style={{ '--mc': m.color }}
                onClick={() => setActiveModule(i)}>
                <div style={{ width:32, height:32, borderRadius:8, background:`${m.color}${activeModule===i?'22':'12'}`, display:'flex', alignItems:'center', justifyContent:'center', flexShrink:0, transition:'background .2s' }}>
                  <m.icon size={15} style={{ color: activeModule===i ? m.color : C.muted }} />
                </div>
                <div style={{ textAlign:'left' }}>
                  <div style={{ color: activeModule===i ? C.txt : C.muted, fontSize:13, fontWeight:700, transition:'color .2s' }}>{m.title}</div>
                  {activeModule===i && <div style={{ color:m.color, fontSize:10, fontWeight:600, marginTop:1, maxWidth:200, lineHeight:1.4 }}>{m.desc}</div>}
                </div>
              </button>
            ))}
          </div>

          {/* Preview card */}
          <div style={{ background:C.card, border:`1px solid ${modules[activeModule].color}30`, borderRadius:16, padding:24, transition:'border-color .3s', minHeight:280 }}>
            <div style={{ display:'flex', alignItems:'center', gap:10, marginBottom:20, paddingBottom:16, borderBottom:`1px solid ${C.border}` }}>
              <div style={{ background:`${modules[activeModule].color}18`, borderRadius:10, padding:9 }}>
                {React.createElement(modules[activeModule].icon, { size:18, style:{ color: modules[activeModule].color } })}
              </div>
              <span className="font-syne" style={{ color:C.txt, fontWeight:800, fontSize:17, letterSpacing:'-.01em' }}>{modules[activeModule].title}</span>
            </div>
            {modules[activeModule].preview}
          </div>
        </div>
      </section>

      <div className="glow-line" />

      {/* ── AVANTAGES ─────────────────────────────────────────── */}
      <section style={{ padding:'72px 24px', background:'#0D0F18' }}>
        <div ref={r3} style={{ maxWidth:1200, margin:'0 auto', transition:'all .7s', opacity:v3?1:0, transform:v3?'translateY(0)':'translateY(24px)' }}>
          <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fit, minmax(260px, 1fr))', gap:16 }}>
            {[
              { icon: Lock,       color: C.finance,   title: 'Données 100% locales',   desc: 'Rien ne quitte votre navigateur. localStorage uniquement. Aucun serveur, aucune fuite.' },
              { icon: RefreshCw,  color: C.carriere,  title: 'Synchronisation iCal',   desc: 'Exportez votre calendrier en .ics. Compatible Google Calendar, Apple Calendar, Outlook.' },
              { icon: TrendingUp, color: C.mental,    title: 'Intelligence financière', desc: 'Score de santé, sparklines, patrimoine M vs M-1. Visualisez vos tendances au premier coup d\'œil.' },
              { icon: Zap,        color: C.logistique,title: 'Capital 24H',            desc: 'Allouez votre énergie quotidienne par blocs horaires. Deep Work, récupération, logistique.' },
            ].map(({ icon: Icon, color, title, desc }, i) => (
              <div key={i} style={{ background:C.card, border:`1px solid ${C.border}`, borderRadius:14, padding:22, transition:'border-color .2s' }}
                onMouseEnter={e => e.currentTarget.style.borderColor=`${color}40`}
                onMouseLeave={e => e.currentTarget.style.borderColor=C.border}>
                <div style={{ background:`${color}18`, borderRadius:9, padding:8, display:'inline-flex', marginBottom:14 }}>
                  <Icon size={16} style={{ color }} />
                </div>
                <h3 className="font-syne" style={{ color:C.txt, fontWeight:700, fontSize:15, marginBottom:8, letterSpacing:'-.01em' }}>{title}</h3>
                <p style={{ color:C.muted, fontSize:13, lineHeight:1.65, fontWeight:400 }}>{desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── CTA FINAL ─────────────────────────────────────────── */}
      <section style={{ padding:'100px 24px' }}>
        <div ref={r4} style={{ maxWidth:800, margin:'0 auto', textAlign:'center', transition:'all .8s', opacity:v4?1:0, transform:v4?'translateY(0)':'translateY(24px)' }}>
          <div style={{ display:'inline-flex', alignItems:'center', gap:8, marginBottom:24 }}>
            <div style={{ width:6, height:6, borderRadius:999, background:C.finance, animation:'pulse2 2s ease infinite' }} />
            <span style={{ color:C.muted, fontSize:11, fontWeight:700, textTransform:'uppercase', letterSpacing:'0.22em' }}>Prêt à commencer</span>
          </div>
          <h2 className="font-syne" style={{ fontSize:'clamp(2.4rem,5vw,4.5rem)', fontWeight:800, color:C.txt, lineHeight:1.05, letterSpacing:'-.03em', marginBottom:20 }}>
            Reprenez le contrôle.<br />
            <span style={{ color:C.faint }}>Pour de bon.</span>
          </h2>
          <p style={{ color:C.muted, fontSize:15, lineHeight:1.7, maxWidth:440, margin:'0 auto 36px', fontWeight:400 }}>
            Rejoignez les indépendants qui ont choisi la clarté sur le chaos.
          </p>
          <div style={{ display:'flex', flexWrap:'wrap', justifyContent:'center', gap:12 }}>
            <Link to="/dashboard" className="btn-gold" style={{ fontSize:15, padding:'14px 32px' }}>
              Ouvrir Structura <ArrowUpRight size={16} />
            </Link>
            <a href="/login" className="btn-outline" style={{ fontSize:15, padding:'14px 32px' }}>
              J'ai déjà un compte
            </a>
          </div>
          <div style={{ marginTop:40, display:'flex', justifyContent:'center', gap:24, flexWrap:'wrap' }}>
            {[['Gratuit pour toujours', C.finance],['Données locales', C.carriere],['Aucune pub', C.mental]].map(([t,c])=>(
              <div key={t} style={{ display:'flex', alignItems:'center', gap:6, color:C.muted, fontSize:12, fontWeight:600 }}>
                <Check size={12} style={{ color:c }} /> {t}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── FOOTER ────────────────────────────────────────────── */}
      <footer style={{ borderTop:`1px solid ${C.border}`, padding:'28px 24px' }}>
        <div style={{ maxWidth:1200, margin:'0 auto', display:'flex', flexWrap:'wrap', alignItems:'center', justifyContent:'space-between', gap:16 }}>
          <div style={{ display:'flex', alignItems:'center', gap:10 }}>
            <div style={{ width:28, height:28, background:'#E8C547', borderRadius:7, overflow:'hidden', display:'flex', alignItems:'center', justifyContent:'center', flexShrink:0 }}>
              <Logo className="w-4 h-4" style={{ color:'#0B0D14' }} />
            </div>
            <div>
              <div className="font-syne" style={{ color:C.txt, fontWeight:800, fontSize:13, letterSpacing:'-.01em' }}>STRUCTURA</div>
              <div style={{ color:C.muted, fontSize:8, fontWeight:600, textTransform:'uppercase', letterSpacing:'0.15em' }}>Structure your life</div>
            </div>
          </div>
          <p style={{ color:C.faint, fontSize:11, fontWeight:600, textTransform:'uppercase', letterSpacing:'0.15em' }}>
            © {new Date().getFullYear()} — Life Operating System
          </p>
          <div style={{ display:'flex', gap:20 }}>
            <a href="/pricing" className="nav-link" style={{ fontSize:11 }}>Tarifs</a>
            <a href="/login" className="nav-link" style={{ fontSize:11 }}>Connexion</a>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default Landing;