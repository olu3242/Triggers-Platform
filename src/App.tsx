import { useState, useEffect } from 'react';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { LanguageProvider } from './contexts/LanguageContext';
import { Login } from './components/Auth/Login';
import { Signup } from './components/Auth/Signup';
import { Dashboard } from './components/Dashboard/Dashboard';
import { LandingPage } from './components/Landing/LandingPage';
import { FAQ } from './components/Landing/FAQ';
import { TermsOfService } from './pages/TermsOfService';
import { CommunityGuidelines } from './pages/CommunityGuidelines';
import { ApiDocumentation } from './pages/ApiDocumentation';
import { About } from './pages/About';
import MigrationVerification from './pages/MigrationVerification';
import AdminUserManagement from './pages/AdminUserManagement';
import { LoadingSpinner } from './components/shared/LoadingSpinner';
import { LegalAcceptanceModal } from './components/legal/LegalAcceptanceModal';
import { useLegalAcceptance } from './hooks/useLegalAcceptance';
import { AuthCallback } from './pages/AuthCallback';

function AppContent() {
  const { user, loading, signOut } = useAuth();
  const [authMode, setAuthMode] = useState<'login' | 'signup'>('login');
  const [showLanding, setShowLanding] = useState(true);
  const [currentPage, setCurrentPage] = useState<'landing' | 'faq' | 'auth' | 'terms' | 'guidelines' | 'api' | 'about' | 'verify' | 'admin-users' | 'auth-callback'>('landing');
  const { hasAccepted, loading: legalLoading, recordAcceptance } = useLegalAcceptance(user?.id || null);
  const [showLegalModal, setShowLegalModal] = useState(false);

  useEffect(() => {
    const path = window.location.pathname;
    if (path === '/faq') {
      setCurrentPage('faq');
      setShowLanding(false);
    } else if (path === '/terms') {
      setCurrentPage('terms');
      setShowLanding(false);
    } else if (path === '/community-guidelines') {
      setCurrentPage('guidelines');
      setShowLanding(false);
    } else if (path === '/api') {
      setCurrentPage('api');
      setShowLanding(false);
    } else if (path === '/about') {
      setCurrentPage('about');
      setShowLanding(false);
    } else if (path === '/verify-migrations') {
      setCurrentPage('verify');
      setShowLanding(false);
    } else if (path === '/admin/users') {
      setCurrentPage('admin-users');
      setShowLanding(false);
    } else if (path === '/auth/callback') {
      setCurrentPage('auth-callback');
      setShowLanding(false);
    } else if (path === '/login' || path === '/signup') {
      setCurrentPage('auth');
      setShowLanding(false);
    } else {
      setCurrentPage('landing');
    }
  }, []);

  useEffect(() => {
    if (user && !legalLoading && hasAccepted === false) {
      setShowLegalModal(true);
    }
  }, [user, hasAccepted, legalLoading]);

  const handleLegalAccept = async () => {
    setShowLegalModal(false);
    await recordAcceptance();
  };

  const handleLegalClose = async () => {
    await signOut();
    setShowLegalModal(false);
  };

  if (loading || (user && legalLoading)) {
    return (
      <div className="min-h-screen bg-ink flex items-center justify-center">
        <LoadingSpinner size="lg" />
      </div>
    );
  }

  if (currentPage === 'auth-callback') {
    return <AuthCallback />;
  }

  if (!user) {
    if (currentPage === 'faq') {
      return <FAQ />;
    }

    if (currentPage === 'terms') {
      return <TermsOfService />;
    }

    if (currentPage === 'guidelines') {
      return <CommunityGuidelines />;
    }

    if (currentPage === 'api') {
      return <ApiDocumentation />;
    }

    if (currentPage === 'about') {
      return <About />;
    }

    if (currentPage === 'verify') {
      return <MigrationVerification />;
    }

    if (showLanding && currentPage === 'landing') {
      return <LandingPage onGetStarted={() => setShowLanding(false)} />;
    }

    return authMode === 'login' ? (
      <Login onToggleMode={() => setAuthMode('signup')} />
    ) : (
      <Signup onToggleMode={() => setAuthMode('login')} />
    );
  }

  if (currentPage === 'faq') {
    return <FAQ />;
  }

  if (currentPage === 'terms') {
    return <TermsOfService />;
  }

  if (currentPage === 'guidelines') {
    return <CommunityGuidelines />;
  }

  if (currentPage === 'api') {
    return <ApiDocumentation />;
  }

  if (currentPage === 'about') {
    return <About />;
  }

  if (currentPage === 'verify') {
    return <MigrationVerification />;
  }

  if (currentPage === 'admin-users') {
    return <AdminUserManagement />;
  }

  return (
    <>
      <Dashboard />
      {user && (
        <LegalAcceptanceModal
          isOpen={showLegalModal}
          onClose={handleLegalClose}
          onAccept={handleLegalAccept}
          context="post-authentication"
        />
      )}
    </>
  );
}

function App() {
  return (
    <AuthProvider>
      <LanguageProvider>
        <AppContent />
      </LanguageProvider>
    </AuthProvider>
  );
}

export default App;
