import React from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';

// Pages
import Landing        from './pages/Landing';
import Login          from './pages/Login';
import Signup         from './pages/Signup';
import Pricing        from './pages/Pricing';
import Onboarding     from './pages/Onboarding';
import Dashboard      from './pages/Dashboard';
import Settings       from './pages/Settings';
import Health         from './pages/Health';
import Career         from './pages/Career';
import Network        from './pages/Network';
import Mental         from './pages/Mental';
import Logistics      from './pages/Logistics';
import Finance        from './pages/Finance';
import DisciplinePage from './pages/DisciplinePage';
import GoalFormPage   from './pages/GoalFormPage';
import Skills         from './pages/Skills';
import Tools          from './pages/Tools';
import Software       from './pages/Software';
import Calendar       from './pages/Calendar';
import Agenda         from './pages/Agenda';
import Capital24h     from './pages/Capital24h';

// Contextes
import { AppProvider }   from './context/AppContext';
import { TimerProvider } from './context/TimerContext';

// UI globale
import NotificationToast from './components/ui/NotificationToast';
import GlobalSearch      from './components/ui/GlobalSearch';

const App = () => {
  return (
    <AppProvider>
      <TimerProvider>
        <Router>
          {/* ── Composants globaux rendus hors du flux de routes ── */}
          <NotificationToast />
          {/* Recherche globale Cmd+K — disponible sur toutes les pages */}
          <GlobalSearch />

          <div className="min-h-screen bg-slate-50 text-slate-900 font-sans">
            <Routes>

              {/* Vitrine publique & auth */}
              <Route path="/"           element={<Landing />} />
              <Route path="/login"      element={<Login />} />
              <Route path="/signup"     element={<Signup />} />
              <Route path="/pricing"    element={<Pricing />} />
              <Route path="/onboarding" element={<Onboarding />} />

              {/* Dashboard */}
              <Route path="/dashboard"  element={<Dashboard />} />
              <Route path="/settings"   element={<Settings />} />

              {/* Modules transverses */}
              <Route path="/discipline"                          element={<DisciplinePage />} />
              <Route path="/discipline/objectifs/nouveau"        element={<GoalFormPage />} />
              <Route path="/discipline/objectifs/:id/modifier"  element={<GoalFormPage />} />
              <Route path="/skills"     element={<Skills />} />
              <Route path="/tools"      element={<Tools />} />
              <Route path="/software"   element={<Software />} />
              <Route path="/calendar"   element={<Calendar />} />

              {/* 6 piliers */}
              <Route path="/health"     element={<Health />} />
              <Route path="/career"     element={<Career />} />
              <Route path="/finance"    element={<Finance />} />
              <Route path="/logistics"  element={<Logistics />} />
              <Route path="/network"    element={<Network />} />
              <Route path="/mental"     element={<Mental />} />

              {/* Sous-pages */}
              <Route path="/health/calendar" element={<Agenda />} />
              <Route path="/capital24h"      element={<Capital24h />} />

            </Routes>
          </div>
        </Router>
      </TimerProvider>
    </AppProvider>
  );
};

export default App;