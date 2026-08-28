import { useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { LoadingSpinner } from '../components/shared/LoadingSpinner';

export function AuthCallback() {
  const { user, loading } = useAuth();

  useEffect(() => {
    if (!loading && user) {
      window.location.href = '/';
    } else if (!loading && !user) {
      window.location.href = '/login';
    }
  }, [user, loading]);

  return (
    <div className="min-h-screen bg-ink flex items-center justify-center">
      <div className="text-center">
        <LoadingSpinner size="lg" />
        <p className="mt-4 text-mist font-barlow">Completing sign in...</p>
      </div>
    </div>
  );
}
