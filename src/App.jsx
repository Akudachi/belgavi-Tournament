import { useState, useCallback, useEffect } from 'react';
import { BrowserRouter, Routes, Route, useLocation } from 'react-router-dom';
import { AnimatePresence, MotionConfig } from 'framer-motion';

import { AuthProvider } from './contexts/AuthContext';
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
            <Footer />
          </div>
        </BrowserRouter>
      </AuthProvider>
    </MotionConfig>
  );
}
