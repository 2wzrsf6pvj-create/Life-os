import React, { Suspense } from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';

import { ROUTE_DEFINITIONS } from './config/routes';

// Contextes
import { AppProvider }   from './context/AppContext';
import { TimerProvider } from './context/TimerContext';

// UI globale
import NotificationToast from './components/ui/NotificationToast';
import GlobalSearch      from './components/ui/GlobalSearch';
import ErrorBoundary     from './components/ui/ErrorBoundary';
import AuthGate          from './components/auth/AuthGate';

// Groupes de routes non protégées par AuthGate : landing, auth, pricing, login/signup,
// onboarding. Tout le reste nécessite une session (dashboard, modules, settings…).
const PUBLIC_GROUPS = new Set(['public']);

const App = () => {
  return (
    <ErrorBoundary>
      <AppProvider>
        <TimerProvider>
          <Router>
            {/* ── Composants globaux rendus hors du flux de routes ── */}
            <NotificationToast />
            <GlobalSearch />

            <div className="min-h-screen bg-slate-50 text-slate-900 font-sans">
              <Suspense fallback={<div className="min-h-screen" aria-hidden="true" />}>
                <Routes>
                  {ROUTE_DEFINITIONS.map(({ path, element: Element, group }) => {
                    const isPublic = PUBLIC_GROUPS.has(group);
                    return (
                      <Route
                        key={path}
                        path={path}
                        element={isPublic ? <Element /> : <AuthGate><Element /></AuthGate>}
                      />
                    );
                  })}
                </Routes>
              </Suspense>
            </div>
          </Router>
        </TimerProvider>
      </AppProvider>
    </ErrorBoundary>
  );
};

export default App;
