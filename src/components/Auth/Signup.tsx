import { useState, useEffect } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { Mail, Lock, ExternalLink, Clock } from 'lucide-react';
import { SimpleCaptcha } from './SimpleCaptcha';
import { supabase } from '../../lib/supabase';

interface SignupProps {
  onToggleMode: () => void;
}

export function Signup({ onToggleMode }: SignupProps) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [acceptedGuidelines, setAcceptedGuidelines] = useState(false);
  const [acceptedNonViolence, setAcceptedNonViolence] = useState(false);
  const [captchaVerified, setCaptchaVerified] = useState(false);
  const [timeoutSeconds, setTimeoutSeconds] = useState(300);
  const [isTimedOut, setIsTimedOut] = useState(false);
  const { signUp, signInWithGoogle } = useAuth();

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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess(false);

    if (isTimedOut) {
      setError('Session timed out. Please refresh the page.');
      return;
    }

    if (password !== confirmPassword) {
      setError('Passwords do not match');
      return;
    }

    if (password.length < 8) {
      setError('Password must be at least 8 characters');
      return;
    }

    if (!/(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/.test(password)) {
      setError('Password must contain uppercase, lowercase, and numbers');
      return;
    }

    if (!acceptedTerms || !acceptedGuidelines || !acceptedNonViolence) {
      setError('You must accept all required agreements to create an account');
      return;
    }

    if (!captchaVerified) {
      setError('Please complete the CAPTCHA verification');
      return;
    }

    setLoading(true);

    try {
      await signUp(email, password);

      await supabase.from('login_attempts').insert({
        email,
        ip_address: 'client',
        success: true,
        user_agent: navigator.userAgent
      });

      setSuccess(true);
      setEmail('');
      setPassword('');
      setConfirmPassword('');
      setAcceptedTerms(false);
      setAcceptedGuidelines(false);
      setAcceptedNonViolence(false);
      setCaptchaVerified(false);
    } catch (err: any) {
      await supabase.from('login_attempts').insert({
        email,
        ip_address: 'client',
        success: false,
        failure_reason: err.message,
        user_agent: navigator.userAgent
      });
      setError(err.message || 'Failed to create account');
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleSignUp = async () => {
    if (!acceptedTerms || !acceptedGuidelines || !acceptedNonViolence) {
      setError('You must accept all required agreements before signing up with Google');
      return;
    }

    try {
      setError('');
      setLoading(true);
      await signInWithGoogle();
    } catch (err: any) {
      setError(err.message || 'Failed to sign up with Google');
      setLoading(false);
    }
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  return (
    <div className="min-h-screen bg-ink flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        <div className="bg-charcoal border border-steel p-8">
          <div className="flex items-center justify-center mb-8">
            <img src="/image.png" alt="TRIGGERS" className="h-16" />
          </div>

          <h1 className="text-3xl font-barlow-condensed font-bold text-center text-bone mb-2 uppercase tracking-wide">
            Create Account
          </h1>
          <p className="text-center text-mist mb-4 font-barlow">
            Join the platform for change and innovation
          </p>

          <div className="flex items-center justify-center gap-2 mb-6 text-sm text-ash">
            <Clock className="w-4 h-4" />
            <span>Session timeout: {formatTime(timeoutSeconds)}</span>
          </div>

          {error && (
            <div className="bg-fire bg-opacity-10 border border-fire text-ember px-4 py-3 mb-6">
              {error}
            </div>
          )}

          {success && (
            <div className="bg-spark bg-opacity-10 border border-spark text-spark px-4 py-3 mb-6">
              Account created successfully! You can now sign in.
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
                  placeholder="At least 8 characters with uppercase, lowercase, and numbers"
                />
              </div>
              <p className="text-xs text-ash mt-1">
                Must be 8+ characters with uppercase, lowercase, and numbers
              </p>
            </div>

            <div>
              <label htmlFor="confirmPassword" className="block text-sm font-barlow-condensed font-medium text-dim mb-2 uppercase tracking-wider">
                Confirm Password
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <Lock className="h-5 w-5 text-mist" />
                </div>
                <input
                  id="confirmPassword"
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  required
                  className="block w-full pl-10 pr-3 py-3 bg-steel border border-graphite text-bone placeholder-ash focus:border-fire focus:outline-none transition-colors font-barlow"
                  placeholder="Confirm your password"
                />
              </div>
            </div>

            <div className="border border-steel p-4 bg-charcoal space-y-3">
              <p className="text-xs font-barlow-condensed font-bold uppercase tracking-wider text-dim mb-3">
                Legal Requirements
              </p>

              <label className="flex items-start gap-3 cursor-pointer group">
                <input
                  type="checkbox"
                  checked={acceptedTerms}
                  onChange={(e) => setAcceptedTerms(e.target.checked)}
                  className="mt-1 w-4 h-4 bg-steel border border-graphite focus:ring-2 focus:ring-fire accent-fire cursor-pointer"
                />
                <span className="text-sm text-mist group-hover:text-bone transition-colors flex-1">
                  I agree to the{' '}
                  <a
                    href="/terms"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-spark hover:text-fire underline inline-flex items-center gap-1"
                    onClick={(e) => e.stopPropagation()}
                  >
                    Terms of Service
                    <ExternalLink className="w-3 h-3" />
                  </a>
                  {' '}and platform rules
                </span>
              </label>

              <label className="flex items-start gap-3 cursor-pointer group">
                <input
                  type="checkbox"
                  checked={acceptedGuidelines}
                  onChange={(e) => setAcceptedGuidelines(e.target.checked)}
                  className="mt-1 w-4 h-4 bg-steel border border-graphite focus:ring-2 focus:ring-fire accent-fire cursor-pointer"
                />
                <span className="text-sm text-mist group-hover:text-bone transition-colors flex-1">
                  I agree to the{' '}
                  <a
                    href="/community-guidelines"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-spark hover:text-fire underline inline-flex items-center gap-1"
                    onClick={(e) => e.stopPropagation()}
                  >
                    Community Guidelines
                    <ExternalLink className="w-3 h-3" />
                  </a>
                  , Responsible Innovation Policy, AI Safety Policy, and Global Compliance requirements
                </span>
              </label>

              <label className="flex items-start gap-3 cursor-pointer group">
                <input
                  type="checkbox"
                  checked={acceptedNonViolence}
                  onChange={(e) => setAcceptedNonViolence(e.target.checked)}
                  className="mt-1 w-4 h-4 bg-steel border border-graphite focus:ring-2 focus:ring-fire accent-fire cursor-pointer"
                />
                <span className="text-sm text-mist group-hover:text-bone transition-colors flex-1">
                  I understand that "Trigger" on TRIGGERS does not mean violence or harmful action of any kind, and I will not use the platform for violence, terrorism, extremism, unlawful disruption, or any unlawful activity
                </span>
              </label>

              <div className="pt-2 border-t border-graphite">
                <p className="text-xs text-ash leading-relaxed">
                  By creating an account, you acknowledge that TRIGGERS provides infrastructure and coordination tools but does not guarantee funding, outcomes, sponsorship, approvals, or commercial success. TRIGGERS may log actions, enforce policies, and suspend access to protect platform integrity.
                </p>
              </div>
            </div>

            <SimpleCaptcha onVerify={setCaptchaVerified} />

            <button
              type="submit"
              disabled={loading || !acceptedTerms || !acceptedGuidelines || !acceptedNonViolence || !captchaVerified || isTimedOut}
              className="w-full bg-fire text-ink py-3 font-barlow-condensed font-bold uppercase tracking-wider hover:bg-ember focus:outline-none disabled:opacity-50 disabled:cursor-not-allowed transition-all flex items-center justify-center gap-2"
            >
              {loading ? (
                <>
                  <div className="h-5 w-5 animate-spin border-2 border-ink border-t-transparent rounded-full"></div>
                  Creating account...
                </>
              ) : (
                'Create Account'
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
              onClick={handleGoogleSignUp}
              disabled={loading || !acceptedTerms || !acceptedGuidelines || !acceptedNonViolence || isTimedOut}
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
              Sign up with Google
            </button>
            <p className="text-xs text-ash mt-2 text-center">
              By signing up with Google, you agree to all policies above
            </p>
          </div>

          <div className="mt-6 text-center">
            <p className="text-mist font-barlow">
              Already have an account?{' '}
              <button
                onClick={onToggleMode}
                className="text-spark hover:text-ember font-semibold"
              >
                Sign in
              </button>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
