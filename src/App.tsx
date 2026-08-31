import { useEffect, useState } from 'react';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { LanguageProvider } from './contexts/LanguageContext';
import { Login } from './components/Auth/Login';
import { Signup } from './components/Auth/Signup';
import { useReferralAttribution } from './hooks/useReferralAttribution';
import { Dashboard } from './components/Dashboard/Dashboard';
import { LandingPage } from './components/Landing/LandingPage';
import { FAQ } from './components/Landing/FAQ';
import { TermsOfService } from './pages/TermsOfService';
import { CommunityGuidelines } from './pages/CommunityGuidelines';
import { About } from './pages/About';
import MigrationVerification from './pages/MigrationVerification';
import AdminUserManagement from './pages/AdminUserManagement';
import { AuthCallback } from './pages/AuthCallback';
import { LoadingSpinner } from './components/shared/LoadingSpinner';
import { LegalAcceptanceModal } from './components/legal/LegalAcceptanceModal';
import { useLegalAcceptance } from './hooks/useLegalAcceptance';
import { CanonicalMetadata } from './components/shared/CanonicalMetadata';
import { DeveloperSite } from './pages/DeveloperSite';
import { PublicContentPage, SurfaceNotFound } from './pages/PublicContentPage';
import { isDeveloperPath, isPublicPath, referralJoinUrl, surfaceFor } from './lib/domains';
import { rememberAuthIntent } from './lib/authIntent';
import { InvitationRedemption } from './components/squads/InvitationRedemption';

const path = window.location.pathname.replace(/\/$/, '') || '/';
const surface = surfaceFor(window.location.hostname, path);

function ReferralJoinRedirect() {
  useEffect(() => {
    const code = new URLSearchParams(window.location.search).get('ref');
    try {
      window.location.replace(code ? referralJoinUrl(code) : '/signup');
    } catch {
      window.location.replace('/signup');
    }
  }, []);
  return <div className="min-h-screen bg-ink flex items-center justify-center"><LoadingSpinner size="lg" /></div>;
}

function PublicSurface() {
  if (path === '/join') return <ReferralJoinRedirect />;
  if (path === '/') return <LandingPage />;
  if (path === '/faq') return <AuthProvider><LanguageProvider remote={false}><FAQ /></LanguageProvider></AuthProvider>;
  if (path === '/terms') return <TermsOfService />;
  if (path === '/community-guidelines') return <CommunityGuidelines />;
  if (path === '/about') return <About />;
  if (isPublicPath(path)) return <PublicContentPage path={path} />;
  return <SurfaceNotFound surface="public" />;
}

function ProductSurface() {
  const { user, loading, signOut } = useAuth();
  const [authMode, setAuthMode] = useState<'login' | 'signup'>(path === '/signup' ? 'signup' : 'login');
  const { hasAccepted, loading: legalLoading, recordAcceptance } = useLegalAcceptance(user?.id || null);
  const [showLegalModal, setShowLegalModal] = useState(false);

  useEffect(() => {
    if (path === '/login' || path === '/signup') rememberAuthIntent(new URLSearchParams(window.location.search).get('intent'));
  }, []);
  useEffect(() => { if (user && !legalLoading && hasAccepted === false) setShowLegalModal(true); }, [user, hasAccepted, legalLoading]);

  if (loading || (user && legalLoading)) return <div className="min-h-screen bg-ink flex items-center justify-center"><LoadingSpinner size="lg" /></div>;
  if (path === '/auth/callback') return <AuthCallback />;
  const knownProductPath = path === '/' || path === '/login' || path === '/signup' || path === '/verify-migrations' || ['/dashboard', '/ideas', '/triggers', '/squads', '/funding', '/milestones', '/knowledge', '/notifications', '/settings', '/admin'].some(prefix => path === prefix || path.startsWith(`${prefix}/`));
  if (!knownProductPath) return <SurfaceNotFound surface="app" />;
  if (!user) {
    if (path === '/verify-migrations') return <MigrationVerification />;
    if (path !== '/' && path !== '/login' && path !== '/signup') return <Login onToggleMode={() => setAuthMode('signup')} />;
    return authMode === 'login' ? <Login onToggleMode={() => setAuthMode('signup')} /> : <Signup onToggleMode={() => setAuthMode('login')} />;
  }
  if (path === '/admin/users') return <AdminUserManagement />;
  const invitationToken = new URLSearchParams(window.location.search).get('invite');
  if (invitationToken) return <InvitationRedemption token={invitationToken} onDone={() => window.location.assign('/dashboard')} />;
  return <LanguageProvider><Dashboard /><LegalAcceptanceModal isOpen={showLegalModal} onClose={async () => { await signOut(); setShowLegalModal(false); }} onAccept={async () => { setShowLegalModal(false); await recordAcceptance(); }} context="post-authentication" /></LanguageProvider>;
}

function App() {
  useReferralAttribution();
  const page = surface === 'public' ? <PublicSurface /> : surface === 'developer' && isDeveloperPath(path) ? <DeveloperSite path={path} /> : surface === 'developer' ? <SurfaceNotFound surface="developer" /> : <AuthProvider><ProductSurface /></AuthProvider>;
  return <><CanonicalMetadata surface={surface} path={path} />{page}</>;
}

export default App;
