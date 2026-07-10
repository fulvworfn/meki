import { useEffect, useState } from 'react';
import { Routes, Route, useLocation } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { TabBar, Sidebar } from './components/TabBar.jsx';
import Onboarding from './pages/Onboarding.jsx';
import Dashboard from './pages/Dashboard.jsx';
import CravingLog from './pages/CravingLog.jsx';
import Routine from './pages/Routine.jsx';
import Recommendations from './pages/Recommendations.jsx';
import Tools from './pages/Tools.jsx';
import History from './pages/History.jsx';
import MonthlySummary from './pages/MonthlySummary.jsx';
import Settings from './pages/Settings.jsx';
import PinLock from './pages/PinLock.jsx';
import { api } from './api.js';

const pageVariants = {
  initial: { opacity: 0, y: 10 },
  animate: { opacity: 1, y: 0 },
  exit: { opacity: 0, y: -6 },
};

function AnimatedPage({ children }) {
  return (
    <motion.div
      variants={pageVariants}
      initial="initial"
      animate="animate"
      exit="exit"
      transition={{ duration: 0.22, ease: 'easeOut' }}
      style={{ minHeight: '100%' }}
    >
      {children}
    </motion.div>
  );
}

function ConnectingScreen({ slow, onRetry }) {
  return (
    <div className="app-root">
      <div className="app-shell">
        <div className="screen" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center', minHeight: '80vh', textAlign: 'center', gap: 14 }}>
          <div className="breathing-ring-wrap" style={{ padding: 0 }}>
            <div className="breathing-ring" style={{ color: 'var(--neutral)', width: 64, height: 64 }}>
              <div className="breathing-ring-core" style={{ backgroundColor: 'var(--neutral)', width: 44, height: 44 }} />
            </div>
          </div>
          <p className="muted">
            {slow
              ? 'El servidor está despertando, puede tardar unos 30-50 segundos la primera vez. Ya casi está.'
              : 'Conectando con Meki...'}
          </p>
          {slow && (
            <button className="btn btn-secondary" style={{ maxWidth: 220, margin: '0 auto' }} onClick={onRetry}>
              Reintentar
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

function ConnectionErrorScreen({ onRetry }) {
  return (
    <div className="app-root">
      <div className="app-shell">
        <div className="screen" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center', minHeight: '80vh', textAlign: 'center', gap: 14 }}>
          <h1 className="display" style={{ fontSize: 20 }}>No pudimos conectar con el servidor</h1>
          <p className="muted">Revisa tu conexión, o puede que el backend esté inactivo. Intenta de nuevo en unos segundos.</p>
          <button className="btn btn-primary" style={{ maxWidth: 220, margin: '0 auto' }} onClick={onRetry}>
            Reintentar
          </button>
        </div>
      </div>
    </div>
  );
}

export default function App() {
  const [settings, setSettings] = useState(null);
  const [unlocked, setUnlocked] = useState(false);
  const [connectionError, setConnectionError] = useState(false);
  const [slow, setSlow] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const location = useLocation();

  useEffect(() => {
    let cancelled = false;
    setConnectionError(false);
    setSlow(false);

    const slowTimer = setTimeout(() => { if (!cancelled) setSlow(true); }, 4000);

    api.getSettings()
      .then((s) => {
        if (cancelled) return;
        setSettings(s);
        document.documentElement.dataset.theme = s.theme === 'system' ? '' : s.theme;
        setUnlocked(!s.pin_enabled);
      })
      .catch(() => { if (!cancelled) setConnectionError(true); })
      .finally(() => clearTimeout(slowTimer));

    return () => { cancelled = true; clearTimeout(slowTimer); };
  }, [attempt]);

  const refreshSettings = () => api.getSettings().then(setSettings).catch(() => setConnectionError(true));

  if (connectionError) {
    return <ConnectionErrorScreen onRetry={() => setAttempt((a) => a + 1)} />;
  }

  if (!settings) {
    return <ConnectingScreen slow={slow} onRetry={() => setAttempt((a) => a + 1)} />;
  }

  if (!settings.onboarding_completed) {
    return <Onboarding onDone={refreshSettings} />;
  }

  if (settings.pin_enabled && !unlocked) {
    return <PinLock onUnlock={() => setUnlocked(true)} />;
  }

  const showChrome = !location.pathname.startsWith('/registrar');

  return (
    <div className="app-root">
      {showChrome && <Sidebar />}
      <div className="app-shell">
        <AnimatePresence mode="wait">
          <Routes location={location} key={location.pathname}>
            <Route path="/" element={<AnimatedPage><Dashboard /></AnimatedPage>} />
            <Route path="/registrar" element={<CravingLog />} />
            <Route path="/rutina" element={<AnimatedPage><Routine /></AnimatedPage>} />
            <Route path="/recomendaciones" element={<AnimatedPage><Recommendations /></AnimatedPage>} />
            <Route path="/herramientas" element={<AnimatedPage><Tools /></AnimatedPage>} />
            <Route path="/historial" element={<AnimatedPage><History /></AnimatedPage>} />
            <Route path="/resumen" element={<AnimatedPage><MonthlySummary /></AnimatedPage>} />
            <Route path="/ajustes" element={<AnimatedPage><Settings settings={settings} onUpdate={refreshSettings} /></AnimatedPage>} />
          </Routes>
        </AnimatePresence>
        {showChrome && <TabBar />}
      </div>
    </div>
  );
}
