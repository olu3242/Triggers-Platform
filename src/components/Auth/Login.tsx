import { useState, useEffect } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { appUrl } from '../../lib/domains';
import { Mail, Lock, Clock, AlertTriangle } from 'lucide-react';
import { SimpleCaptcha } from './SimpleCaptcha';
import { TwoFactorVerification } from './TwoFactorVerification';
import { supabase } from '../../lib/supabase';

interface LoginProps {
  onToggleMode: () => void;
}

export function Login({ onToggleMode }: LoginProps) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [captchaVerified, setCaptchaVerified] = useState(false);
  const [showTwoFactor, setShowTwoFactor] = useState(false);
  const [userId, setUserId] = useState<string | null>(null);
  const [timeoutSeconds, setTimeoutSeconds] = useState(300);
  const [isTimedOut, setIsTimedOut] = useState(false);
  const [isLockedOut, setIsLockedOut] = useState(false);
  const [failedAttempts, setFailedAttempts] = useState(0);
  const [showForgotPassword, setShowForgotPassword] = useState(false);
  const [resetEmail, setResetEmail] = useState('');
  const [resetSent, setResetSent] = useState(false);
  const { signIn, signInWithGoogle } = useAuth();

  useEffect(() => {
    if (timeoutSeconds > 0 && !isTimedOut) {
      const timer = setTimeout(() => {
        setTimeoutSeconds(prev => prev - 1);
      }, 1000);
      return () => clearTimeout(timer);
    } else if (timeoutSeconds === 0 && !isTimedOut) {
      setIsTimedOut(true);
      setError('Session timed out. Please refresh the page to try again.');
    }
  }, [timeoutSeconds, isTimedOut]);

  useEffect(() => {
    checkLockoutStatus();
  }, [email]);

  const checkLockoutStatus = async () => {
    if (!email) return;

    const { data } = await supabase.rpc('is_user_locked_out', { p_email: email });

    if (data) {
      setIsLockedOut(true);
      setError('Too many failed login attempts. Please try again in 15 minutes.');
    } else {
      setIsLockedOut(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (isTimedOut) {
      setError('Session timed out. Please refresh the page.');
      return;
    }

    if (isLockedOut) {
      setError('Account is locked due to too many failed attempts. Try again in 15 minutes.');
      return;
    }

    if (!captchaVerified) {
      setError('Please complete the CAPTCHA verification');
      return;
    }

    setLoading(true);

    try {
      const { data, error: authError } = await supabase.auth.signInWithPassword({
        email,
        password
      });

      if (authError) {
        if (authError.message.includes('Invalid login credentials')) {
          throw new Error('Invalid email or password. Please check your credentials and try again.');
        }
        if (authError.message.includes('Email not confirmed')) {
          throw new Error('Please check your email and confirm your account before logging in.');
        }
        throw authError;
      }

      const { data: mfaData } = await supabase
        .from('mfa_enrollment')
        .select('enabled, user_id')
        .eq('user_id', data.user?.id)
        .single();

      await supabase.from('login_attempts').insert({
        email,
        ip_address: 'client',
        success: !mfaData?.enabled,
        user_agent: navigator.userAgent
      });

      if (mfaData?.enabled) {
        console.log('[LOGIN] MFA enabled for user, showing 2FA verification');
        setUserId(data.user?.id || null);
        setShowTwoFactor(true);
      } else {
        console.log('[LOGIN] No MFA, completing sign in');
        await signIn(email, password);
      }
    } catch (err: any) {
      setFailedAttempts(prev => prev + 1);

      await supabase.from('login_attempts').insert({
        email,
        ip_address: 'client',
        success: false,
        failure_reason: err.message,
        user_agent: navigator.userAgent
      });

      setError(err.message || 'Failed to sign in');

      if (failedAttempts >= 4) {
        await checkLockoutStatus();
      }
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleSignIn = async () => {
    try {
      setError('');
      setLoading(true);
      await signInWithGoogle();
    } catch (err: any) {
      setError(err.message || 'Failed to sign in with Google');
      setLoading(false);
    }
  };

  const handle2FASuccess = async () => {
    try {
      await signIn(email, password);
      setShowTwoFactor(false);
    } catch (err: any) {
      setError(err.message || 'Failed to complete sign in');
    }
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const handleForgotPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const { error: resetError } = await supabase.auth.resetPasswordForEmail(resetEmail, {
        redirectTo: appUrl('/reset-password'),
      });

      if (resetError) throw resetError;

      setResetSent(true);
    } catch (err: any) {
      setError(err.message || 'Failed to send password reset email');
    } finally {
      setLoading(false);
    }
  };

  if (showTwoFactor && userId) {
    return <TwoFactorVerification userId={userId} onSuccess={handle2FASuccess} onCancel={() => setShowTwoFactor(false)} />;
  }

  if (showForgotPassword) {
    return (
      <div className="min-h-screen bg-ink flex items-center justify-center p-4">
        <div className="w-full max-w-md">
          <div className="bg-charcoal border border-steel p-8">
            <div className="flex items-center justify-center mb-8">
              <img src="/image.png" alt="TRIGGERS" className="h-16" />
            </div>

            <h1 className="text-3xl font-barlow-condensed font-bold text-center text-bone mb-2 uppercase tracking-wide">
              Reset Password
            </h1>
            <p className="text-center text-mist mb-6 font-barlow">
              Enter your email to receive a password reset link
            </p>

            {error && (
              <div className="bg-fire bg-opacity-10 border border-fire text-ember px-4 py-3 mb-6">
                {error}
              </div>
            )}

            {resetSent && (
              <div className="bg-spark bg-opacity-10 border border-spark text-spark px-4 py-3 mb-6">
                Password reset link sent! Check your email.
              </div>
            )}

            <form onSubmit={handleForgotPassword} className="space-y-6">
              <div>
                <label htmlFor="reset-email" className="block text-sm font-barlow-condensed font-medium text-dim mb-2 uppercase tracking-wider">
                  Email Address
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <Mail className="h-5 w-5 text-mist" />
                  </div>
                  <input
                    id="reset-email"
                    type="email"
                    value={resetEmail}
                    onChange={(e) => setResetEmail(e.target.value)}
                    required
                    className="block w-full pl-10 pr-3 py-3 bg-steel border border-graphite text-bone placeholder-ash focus:border-fire focus:outline-none transition-colors font-barlow"
                    placeholder="you@example.com"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading || resetSent}
                className="w-full bg-fire text-ink py-3 font-barlow-condensed font-bold uppercase tracking-wider hover:bg-ember focus:outline-none disabled:opacity-50 disabled:cursor-not-allowed transition-all flex items-center justify-center gap-2"
              >
                {loading ? (
                  <>
                    <div className="h-5 w-5 animate-spin border-2 border-ink border-t-transparent rounded-full"></div>
                    Sending...
                  </>
                ) : resetSent ? (
                  'Link Sent'
                ) : (
                  'Send Reset Link'
                )}
              </button>
            </form>

            <div className="mt-6 text-center">
              <button
                onClick={() => {
                  setShowForgotPassword(false);
                  setResetEmail('');
                  setResetSent(false);
                  setError('');
                }}
                className="text-spark hover:text-ember font-semibold font-barlow"
              >
                Back to sign in
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-ink flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        <div className="bg-charcoal border border-steel p-8">
          <div className="flex items-center justify-center mb-8">
            <img src="/image.png" alt="TRIGGERS" className="h-16" />
          </div>

          <h1 className="text-3xl font-barlow-condensed font-bold text-center text-bone mb-2 uppercase tracking-wide">
            Welcome Back
          </h1>
          <p className="text-center text-mist mb-4 font-barlow">
            Sign in to ignite your triggers
          </p>

          <div className="flex items-center justify-center gap-2 mb-6 text-sm text-ash">
            <Clock className="w-4 h-4" />
            <span>Session timeout: {formatTime(timeoutSeconds)}</span>
          </div>

          {isLockedOut && (
            <div className="bg-fire bg-opacity-10 border border-fire text-ember px-4 py-3 mb-6 flex items-start gap-2">
              <AlertTriangle className="w-5 h-5 flex-shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold">Account Locked</p>
                <p className="text-sm">Too many failed login attempts. Please try again in 15 minutes.</p>
              </div>
            </div>
          )}

          {error && (
            <div className="bg-fire bg-opacity-10 border border-fire text-ember px-4 py-3 mb-6">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-6">
            <div>
              <label htmlFor="email" className="block text-sm font-barlow-condensed font-medium text-dim mb-2 uppercase tracking-wider">
                Email Address
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <Mail className="h-5 w-5 text-mist" />
                </div>
                <input
                  id="email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  className="block w-full pl-10 pr-3 py-3 bg-steel border border-graphite text-bone placeholder-ash focus:border-fire focus:outline-none transition-colors font-barlow"
                  placeholder="you@example.com"
                />
              </div>
            </div>

            <div>
              <label htmlFor="password" className="block text-sm font-barlow-condensed font-medium text-dim mb-2 uppercase tracking-wider">
                Password
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <Lock className="h-5 w-5 text-mist" />
                </div>
                <input
                  id="password"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  className="block w-full pl-10 pr-3 py-3 bg-steel border border-graphite text-bone placeholder-ash focus:border-fire focus:outline-none transition-colors font-barlow"
                  placeholder="Enter your password"
                />
              </div>
            </div>

            <SimpleCaptcha onVerify={setCaptchaVerified} />

            <div className="flex items-center justify-end">
              <button
                type="button"
                onClick={() => setShowForgotPassword(true)}
                className="text-sm text-spark hover:text-ember font-barlow"
              >
                Forgot your password?
              </button>
            </div>

            <button
              type="submit"
              disabled={loading || !captchaVerified || isTimedOut || isLockedOut}
              className="w-full bg-fire text-ink py-3 font-barlow-condensed font-bold uppercase tracking-wider hover:bg-ember focus:outline-none disabled:opacity-50 disabled:cursor-not-allowed transition-all flex items-center justify-center gap-2"
            >
              {loading ? (
                <>
                  <div className="h-5 w-5 animate-spin border-2 border-ink border-t-transparent rounded-full"></div>
                  Signing in...
                </>
              ) : (
                'Sign In'
              )}
            </button>
          </form>

          <div className="mt-6">
            <div className="relative">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-steel"></div>
              </div>
              <div className="relative flex justify-center text-sm">
                <span className="px-2 bg-charcoal text-mist">Or continue with</span>
              </div>
            </div>

            <button
              type="button"
              onClick={handleGoogleSignIn}
              disabled={loading || isTimedOut || isLockedOut}
              className="mt-4 w-full flex items-center justify-center gap-3 px-4 py-3 border border-steel bg-steel hover:bg-graphite text-bone font-barlow transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <svg className="w-5 h-5" viewBox="0 0 24 24">
                <path
                  fill="currentColor"
                  d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                />
                <path
                  fill="currentColor"
                  d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                />
                <path
                  fill="currentColor"
                  d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                />
                <path
                  fill="currentColor"
                  d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                />
              </svg>
              Sign in with Google
            </button>
          </div>

          <div className="mt-6 text-center">
            <p className="text-mist font-barlow">
              Don't have an account?{' '}
              <button
                onClick={onToggleMode}
                className="text-spark hover:text-ember font-semibold"
              >
                Sign up
              </button>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
