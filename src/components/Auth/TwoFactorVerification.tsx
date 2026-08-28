import { useState } from 'react';
import { Shield, ArrowLeft } from 'lucide-react';
import { supabase } from '../../lib/supabase';

interface TwoFactorVerificationProps {
  userId: string;
  onSuccess: () => void;
  onCancel: () => void;
}

export function TwoFactorVerification({ userId, onSuccess, onCancel }: TwoFactorVerificationProps) {
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (code.length !== 6) {
      setError('Please enter a 6-digit code');
      return;
    }

    setLoading(true);

    try {
      const { error: mfaError } = await supabase.auth.mfa.verify({
        factorId: userId,
        challengeId: userId,
        code
      });

      if (mfaError) throw mfaError;

      await supabase.from('login_attempts').insert({
        email: '',
        ip_address: 'client',
        success: true,
        user_agent: navigator.userAgent
      });

      onSuccess();
    } catch (err: any) {
      setError('Invalid verification code. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-ink flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        <div className="bg-charcoal border border-steel p-8">
          <div className="flex items-center justify-center mb-8">
            <img src="/image.png" alt="TRIGGERS" className="h-16" />
          </div>

          <div className="flex items-center justify-center mb-6">
            <div className="bg-fire bg-opacity-10 p-4 rounded-full">
              <Shield className="w-12 h-12 text-fire" />
            </div>
          </div>

          <h1 className="text-3xl font-barlow-condensed font-bold text-center text-bone mb-2 uppercase tracking-wide">
            Two-Factor Authentication
          </h1>
          <p className="text-center text-mist mb-8 font-barlow">
            Enter the 6-digit code from your authenticator app
          </p>

          {error && (
            <div className="bg-fire bg-opacity-10 border border-fire text-ember px-4 py-3 mb-6">
              {error}
            </div>
          )}

          <form onSubmit={handleVerify} className="space-y-6">
            <div>
              <label htmlFor="code" className="block text-sm font-barlow-condensed font-medium text-dim mb-2 uppercase tracking-wider">
                Verification Code
              </label>
              <input
                id="code"
                type="text"
                value={code}
                onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                required
                className="block w-full px-4 py-3 bg-steel border border-graphite text-bone text-center text-2xl tracking-widest font-mono placeholder-ash focus:border-fire focus:outline-none transition-colors"
                placeholder="000000"
                autoComplete="one-time-code"
                maxLength={6}
              />
              <p className="text-xs text-ash mt-2 text-center">
                Enter the code from Google Authenticator or similar app
              </p>
            </div>

            <button
              type="submit"
              disabled={loading || code.length !== 6}
              className="w-full bg-fire text-ink py-3 font-barlow-condensed font-bold uppercase tracking-wider hover:bg-ember focus:outline-none disabled:opacity-50 disabled:cursor-not-allowed transition-all flex items-center justify-center gap-2"
            >
              {loading ? (
                <>
                  <div className="h-5 w-5 animate-spin border-2 border-ink border-t-transparent rounded-full"></div>
                  Verifying...
                </>
              ) : (
                <>
                  <Shield className="w-5 h-5" />
                  Verify Code
                </>
              )}
            </button>

            <button
              type="button"
              onClick={onCancel}
              className="w-full border border-steel text-mist py-3 font-barlow-condensed font-medium uppercase tracking-wider hover:bg-steel hover:text-bone focus:outline-none transition-all flex items-center justify-center gap-2"
            >
              <ArrowLeft className="w-5 h-5" />
              Back to Login
            </button>
          </form>

          <div className="mt-6 text-center">
            <p className="text-sm text-ash font-barlow">
              Lost access to your authenticator?{' '}
              <button className="text-spark hover:text-ember underline">
                Use backup code
              </button>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
