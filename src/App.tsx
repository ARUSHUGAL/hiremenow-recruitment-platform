import { BrowserRouter, Routes, Route, Link, useLocation } from "react-router-dom";
import { useState } from "react";
import Home from "./pages/Home";
import About from "./pages/About";
import LearnMore from "./pages/LearnMore";
import Candidate from "./pages/Candidate";
import Recruiter from "./pages/Recruiter";
import { AuthProvider, useAuth } from "./contexts/AuthContext";
import AuthModal from "./components/AuthModal";
import ProtectedRoute from "./components/ProtectedRoute";

function Navbar() {
  const location = useLocation();
  const [showAuthModal, setShowAuthModal] = useState(false);
  const { user, isAuthenticated, signOut } = useAuth();

  const navLink = (to: string, label: string) => (
    <Link
      to={to}
      className={`text-sm transition-colors duration-200 ${
        location.pathname === to
          ? "text-white font-medium"
          : "text-white/50 hover:text-white/80"
      }`}
    >
      {label}
    </Link>
  );

  return (
    <>
      <nav className="fixed top-0 left-0 right-0 z-40 h-14 flex items-center px-8"
        style={{ background: 'rgba(8,8,16,0.72)', backdropFilter: 'blur(24px)', borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
        {/* Logo */}
        <Link to="/" className="text-white font-semibold text-base tracking-tight mr-10 flex-shrink-0">
          HireMeNow
        </Link>

        {/* Nav links */}
        <div className="flex items-center gap-7 flex-1">
          {navLink("/", "Home")}
          {navLink("/about", "About")}
          {navLink("/learn-more", "How it works")}
          {isAuthenticated && user?.role === 'recruiter' && navLink("/recruiter", "Dashboard")}
          {isAuthenticated && user?.role === 'candidate' && navLink("/candidate", "Dashboard")}
        </div>

        {/* Auth */}
        <div className="flex items-center gap-3">
          {isAuthenticated ? (
            <>
              <div className="text-right hidden sm:block">
                <p className="text-sm text-white/80 font-medium leading-tight">{user?.displayName}</p>
                <p className="text-xs text-white/30 leading-tight capitalize">{user?.role}</p>
              </div>
              <button
                onClick={signOut}
                className="text-sm text-white/40 hover:text-white/70 transition-colors"
              >
                Sign out
              </button>
            </>
          ) : (
            <button
              onClick={() => setShowAuthModal(true)}
              className="btn-primary py-2 px-5 text-sm"
            >
              Sign in
            </button>
          )}
        </div>
      </nav>

      <AuthModal
        isOpen={showAuthModal}
        onClose={() => setShowAuthModal(false)}
        onSuccess={() => setShowAuthModal(false)}
      />
    </>
  );
}

function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <div className="min-h-screen" style={{ background: '#080810' }}>
          <Navbar />
          <div className="pt-14">
            <Routes>
              <Route path="/" element={<Home />} />
              <Route path="/about" element={<About />} />
              <Route path="/learn-more" element={<LearnMore />} />
              <Route
                path="/recruiter"
                element={
                  <ProtectedRoute requiredRole="recruiter">
                    <Recruiter />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/candidate"
                element={
                  <ProtectedRoute requiredRole="candidate">
                    <Candidate />
                  </ProtectedRoute>
                }
              />
            </Routes>
          </div>
        </div>
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;
