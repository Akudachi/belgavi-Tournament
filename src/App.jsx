import { useState, useCallback, useEffect } from 'react';
import { BrowserRouter, Routes, Route, useLocation } from 'react-router-dom';
import { AnimatePresence, MotionConfig } from 'framer-motion';

import { AuthProvider } from './contexts/AuthContext';
import { apiFetch } from './lib/api';
import LoadingScreen from './components/LoadingScreen';
import AmbientEffects from './components/AmbientEffects';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import { ProtectedRoute } from './components/ProtectedRoute';

import Home from './pages/Home';
import Roadmap from './pages/Roadmap';
import Prizes from './pages/Prizes';
import Rules from './pages/Rules';
import PointsTable from './pages/PointsTable';
import Register from './pages/Register';
import Login from './pages/Login';
import Contact from './pages/Contact';
import MyTeam from './pages/MyTeam';
import Admin from './pages/Admin';

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [pathname]);
  return null;
}

export default function App() {
  // Show loading screen once per browser tab session while Render server wakes
  const [showLoader, setShowLoader] = useState(() => {
    try {
      return sessionStorage.getItem('bb_loaded') !== '1';
    } catch {
      return true;
    }
  });

  const handleLoaderDone = useCallback(() => {
    try {
      sessionStorage.setItem('bb_loaded', '1');
    } catch {
      // ignore storage errors
    }
    setShowLoader(false);
  }, []);

  // Privacy-first anonymous visitor tracking + live auto-refresh (Today's & Total Visitors)
  const [visitorStats, setVisitorStats] = useState(null);
  useEffect(() => {
    if (showLoader) return;
    let active = true;

    const refreshStats = async () => {
      if (document.hidden) return;
      try {
        const stats = await apiFetch('/api/public/stats');
        if (active && stats) setVisitorStats(stats);
      } catch {
        // Ignore transient polling failures
      }
    };

    const track = async () => {
      try {
        let alreadyCounted = false;
        try {
          alreadyCounted = sessionStorage.getItem('bb_visit_counted') === '1';
        } catch {
          alreadyCounted = false;
        }
        if (alreadyCounted) {
          await refreshStats();
          return;
        }
        let visitorId = '';
        try {
          visitorId = localStorage.getItem('bb_visitor_id') || '';
          if (!visitorId) {
            visitorId =
              typeof crypto !== 'undefined' && crypto.randomUUID
                ? crypto.randomUUID()
                : `${Date.now()}-${Math.random().toString(36).slice(2)}`;
            localStorage.setItem('bb_visitor_id', visitorId);
          }
        } catch {
          visitorId = `${Date.now()}-${Math.random().toString(36).slice(2)}`;
        }
        const stats = await apiFetch('/api/public/visit', {
          method: 'POST',
          body: JSON.stringify({ visitorId }),
        });
        if (stats && Number(stats.total_visits) > 0) {
          try {
            sessionStorage.setItem('bb_visit_counted', '1');
          } catch {
            // ignore storage errors
          }
        }
        if (active && stats) setVisitorStats(stats);
      } catch {
        // Never break rendering if stats endpoint is unavailable
      }
    };

    track();
    const interval = setInterval(refreshStats, 10000);
    const onVisible = () => {
      if (!document.hidden) refreshStats();
    };
    document.addEventListener('visibilitychange', onVisible);

    return () => {
      active = false;
      clearInterval(interval);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [showLoader]);

  return (
    <MotionConfig reducedMotion="user">
      <AuthProvider>
        <BrowserRouter>
          <ScrollToTop />
          <AnimatePresence>
            {showLoader && <LoadingScreen onComplete={handleLoaderDone} />}
          </AnimatePresence>

          <div className="relative flex min-h-screen flex-col bg-obsidian-950 text-zinc-100">
            <AmbientEffects />
            <Navbar />
            <main className="flex-1">
              <Routes>
                <Route path="/" element={<Home />} />
                <Route path="/roadmap" element={<Roadmap />} />
                <Route path="/prizes" element={<Prizes />} />
                <Route path="/rules" element={<Rules />} />
                <Route path="/points" element={<PointsTable />} />
                <Route path="/register" element={<Register />} />
                <Route path="/login" element={<Login />} />
                <Route path="/contact" element={<Contact />} />
                <Route
                  path="/my-team"
                  element={
                    <ProtectedRoute>
                      <MyTeam />
                    </ProtectedRoute>
                  }
                />
                {/* Hidden admin route — NO button or link anywhere on public site */}
                <Route
                  path="/admin"
                  element={
                    <ProtectedRoute requireAdmin>
                      <Admin />
                    </ProtectedRoute>
                  }
                />
                <Route path="*" element={<Home />} />
              </Routes>
            </main>
            <Footer visitorStats={visitorStats} />
          </div>
        </BrowserRouter>
      </AuthProvider>
    </MotionConfig>
  );
}
