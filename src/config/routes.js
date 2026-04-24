import { lazy } from 'react';

// ─────────────────────────────────────────────────────────────────────────────
// Pages publiques / auth : chargées eager (petites, premier affichage critique)
// ─────────────────────────────────────────────────────────────────────────────
import Landing    from '../pages/Landing';
import Login      from '../pages/Login';
import Signup     from '../pages/Signup';
import Auth       from '../pages/Auth';
import Pricing    from '../pages/Pricing';
import Onboarding from '../pages/Onboarding';

// ─────────────────────────────────────────────────────────────────────────────
// Pages applicatives : lazy-loaded → chunk séparé par page
// → réduit le bundle initial, chargement à la demande sur navigation
// ─────────────────────────────────────────────────────────────────────────────
const Dashboard      = lazy(() => import('../pages/Dashboard'));
const Settings       = lazy(() => import('../pages/Settings'));
const Health         = lazy(() => import('../pages/Health'));
const Career         = lazy(() => import('../pages/Career'));
const Network        = lazy(() => import('../pages/Network'));
const Mental         = lazy(() => import('../pages/Mental'));
const Logistics      = lazy(() => import('../pages/Logistics'));
const Finance        = lazy(() => import('../pages/Finance'));
const DisciplinePage = lazy(() => import('../pages/DisciplinePage'));
const GoalFormPage   = lazy(() => import('../pages/GoalFormPage'));
const Skills         = lazy(() => import('../pages/Skills'));
const Tools          = lazy(() => import('../pages/Tools'));
const Software       = lazy(() => import('../pages/Software'));
const Calendar       = lazy(() => import('../pages/Calendar'));
const Agenda         = lazy(() => import('../pages/Agenda'));
const Capital24h     = lazy(() => import('../pages/Capital24h'));
const Knowledge      = lazy(() => import('../pages/Knowledge'));

// Chemins nommés — à réutiliser partout où l'on navigue (évite les strings volantes)
export const ROUTES = {
  LANDING:        '/',
  LOGIN:          '/login',
  SIGNUP:         '/signup',
  AUTH:           '/auth',
  PRICING:        '/pricing',
  ONBOARDING:     '/onboarding',

  DASHBOARD:      '/dashboard',
  SETTINGS:       '/settings',

  DISCIPLINE:     '/discipline',
  GOAL_NEW:       '/discipline/objectifs/nouveau',
  GOAL_EDIT:      '/discipline/objectifs/:id/modifier',
  SKILLS:         '/skills',
  KNOWLEDGE:      '/knowledge',
  TOOLS:          '/tools',
  SOFTWARE:       '/software',
  CALENDAR:       '/calendar',

  HEALTH:         '/health',
  CAREER:         '/career',
  FINANCE:        '/finance',
  LOGISTICS:      '/logistics',
  NETWORK:        '/network',
  MENTAL:         '/mental',

  HEALTH_CALENDAR: '/health/calendar',
  CAPITAL_24H:    '/capital24h',
};

// Définitions groupées par catégorie — consommé par App.jsx pour construire <Routes>
export const ROUTE_DEFINITIONS = [
  { group: 'public', path: ROUTES.LANDING,    element: Landing },
  { group: 'public', path: ROUTES.LOGIN,      element: Login },
  { group: 'public', path: ROUTES.SIGNUP,     element: Signup },
  { group: 'public', path: ROUTES.AUTH,       element: Auth },
  { group: 'public', path: ROUTES.PRICING,    element: Pricing },
  { group: 'public', path: ROUTES.ONBOARDING, element: Onboarding },

  { group: 'dashboard', path: ROUTES.DASHBOARD, element: Dashboard },
  { group: 'dashboard', path: ROUTES.SETTINGS,  element: Settings },

  { group: 'transverse', path: ROUTES.DISCIPLINE, element: DisciplinePage },
  { group: 'transverse', path: ROUTES.GOAL_NEW,   element: GoalFormPage },
  { group: 'transverse', path: ROUTES.GOAL_EDIT,  element: GoalFormPage },
  { group: 'transverse', path: ROUTES.SKILLS,     element: Skills },
  { group: 'transverse', path: ROUTES.KNOWLEDGE,  element: Knowledge },
  { group: 'transverse', path: ROUTES.TOOLS,      element: Tools },
  { group: 'transverse', path: ROUTES.SOFTWARE,   element: Software },
  { group: 'transverse', path: ROUTES.CALENDAR,   element: Calendar },

  { group: 'pillar', path: ROUTES.HEALTH,    element: Health },
  { group: 'pillar', path: ROUTES.CAREER,    element: Career },
  { group: 'pillar', path: ROUTES.FINANCE,   element: Finance },
  { group: 'pillar', path: ROUTES.LOGISTICS, element: Logistics },
  { group: 'pillar', path: ROUTES.NETWORK,   element: Network },
  { group: 'pillar', path: ROUTES.MENTAL,    element: Mental },

  { group: 'sub', path: ROUTES.HEALTH_CALENDAR, element: Agenda },
  { group: 'sub', path: ROUTES.CAPITAL_24H,     element: Capital24h },
];
