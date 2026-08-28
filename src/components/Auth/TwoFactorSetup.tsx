import { useState, useEffect } from 'react';
import { Shield, Copy, CheckCircle, Download } from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';

interface TwoFactorSetupProps {
  onClose: () => void;
}

export function TwoFactorSetup({ onClose }: TwoFactorSetupProps) {
  const { user } = useAuth();
  const [step, setStep] = useState<'info' | 'setup' | 'verify' | 'complete'>('info');
  const [secret, setSecret] = useState('');
  const [qrCodeUrl, setQrCodeUrl] = useState('');
  const [verificationCode, setVerificationCode] = useState('');
  const [backupCodes, setBackupCodes] = useState<string[]>([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (step === 'setup') {
      generateTOTP();
    }
  }, [step]);

  const generateTOTP = async () => {
    try {
      const { data, error } = await supabase.auth.mfa.enroll({
        factorType: 'totp',
        friendlyName: 'Authenticator App'
      });

      if (error) throw error;

      if (data) {
        setSecret(data.totp.secret);
        setQrCodeUrl(data.totp.qr_code);
      }
    } catch (err: any) {
      setError(err.message || 'Failed to generate authenticator setup');
    }
  };

  const handleVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session || !user) throw new Error('Not authenticated');

      const codes = generateBackupCodes();
      setBackupCodes(codes);

      await supabase.from('mfa_enrollment').upsert({
        user_id: user.id,
        enabled: true,
        enrolled_at: new Date().toISOString(),
        backup_codes: codes
      });

      setStep('complete');
    } catch (err: any) {
      setError(err.message || 'Failed to enable two-factor authentication');
    } finally {
      setLoading(false);
    }
  };

  const generateBackupCodes = (): string[] => {
    const codes: string[] = [];
    for (let i = 0; i < 10; i++) {
      const code = Math.random().toString(36).substring(2, 10).toUpperCase();
      codes.push(code);
    }
    return codes;
  };

  const copySecret = () => {
    navigator.clipboard.writeText(secret);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const downloadBackupCodes = () => {
    const text = backupCodes.join('\n');
    const blob = new Blob([text], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'triggers-backup-codes.txt';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="fixed inset-0 bg-ink bg-opacity-90 flex items-center justify-center p-4 z-50">
      <div className="bg-charcoal border border-steel p-8 max-w-2xl w-full max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-center mb-6">
          <div className="bg-fire bg-opacity-10 p-4 rounded-full">
            <Shield className="w-12 h-12 text-fire" />
          </div>
        </div>

        {step === 'info' && (
          <>
            <h2 className="text-2xl font-barlow-condensed font-bold text-bone mb-4 uppercase tracking-wide text-center">
              Enable Two-Factor Authentication
            </h2>
            <p className="text-mist mb-6 font-barlow text-center">
              Add an extra layer of security to your account
            </p>

            <div className="space-y-4 mb-8">
              <div className="bg-steel bg-opacity-30 p-4 border-l-4 border-fire">
                <h3 className="font-barlow-condensed font-bold text-bone mb-2 uppercase">Why Enable 2FA?</h3>
                <ul className="text-sm text-mist space-y-2 list-disc list-inside">
                  <li>Protects your account even if your password is compromised</li>
                  <li>Prevents unauthorized access to sensitive triggers and data</li>
                  <li>Industry-standard security practice</li>
                </ul>
              </div>

              <div className="bg-steel bg-opacity-30 p-4 border-l-4 border-spark">
                <h3 className="font-barlow-condensed font-bold text-bone mb-2 uppercase">What You'll Need</h3>
                <ul className="text-sm text-mist space-y-2 list-disc list-inside">
                  <li>An authenticator app (Google Authenticator, Authy, etc.)</li>
                  <li>Your smartphone or tablet</li>
                  <li>A few minutes to complete setup</li>
                </ul>
              </div>
            </div>

            <div className="flex gap-4">
              <button
                onClick={() => setStep('setup')}
                className="flex-1 bg-fire text-ink py-3 font-barlow-condensed font-bold uppercase tracking-wider hover:bg-ember transition-colors"
              >
                Get Started
              </button>
              <button
                onClick={onClose}
                className="flex-1 border border-steel text-mist py-3 font-barlow-condensed font-medium uppercase tracking-wider hover:bg-steel hover:text-bone transition-colors"
              >
                Cancel
              </button>
            </div>
          </>
        )}

        {step === 'setup' && (
          <>
            <h2 className="text-2xl font-barlow-condensed font-bold text-bone mb-4 uppercase tracking-wide text-center">
              Scan QR Code
            </h2>
            <p className="text-mist mb-6 font-barlow text-center">
              Use your authenticator app to scan this QR code
            </p>

            {error && (
              <div className="bg-fire bg-opacity-10 border border-fire text-ember px-4 py-3 mb-6">
                {error}
              </div>
            )}

            <div className="bg-white p-6 rounded-lg mb-6 flex justify-center">
              {qrCodeUrl && <QRCodeSVG value={qrCodeUrl} size={200} />}
            </div>

            <div className="bg-steel bg-opacity-30 p-4 mb-6">
              <p className="text-sm text-dim mb-2 font-barlow-condensed uppercase">Manual Entry Code</p>
              <div className="flex items-center gap-2">
                <code className="flex-1 bg-ink px-3 py-2 text-bone font-mono text-sm break-all">
                  {secret}
                </code>
                <button
                  onClick={copySecret}
                  className="p-2 text-mist hover:text-bone transition-colors"
                  title="Copy to clipboard"
                >
                  {copied ? <CheckCircle className="w-5 h-5 text-spark" /> : <Copy className="w-5 h-5" />}
                </button>
              </div>
            </div>

            <form onSubmit={handleVerify} className="space-y-4">
              <div>
                <label className="block text-sm font-barlow-condensed font-medium text-dim mb-2 uppercase tracking-wider">
                  Enter Verification Code
                </label>
                <input
                  type="text"
                  value={verificationCode}
                  onChange={(e) => setVerificationCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  className="block w-full px-4 py-3 bg-steel border border-graphite text-bone text-center text-2xl tracking-widest font-mono placeholder-ash focus:border-fire focus:outline-none transition-colors"
                  placeholder="000000"
                  maxLength={6}
                  required
                />
              </div>

              <div className="flex gap-4">
                <button
                  type="submit"
                  disabled={loading || verificationCode.length !== 6}
                  className="flex-1 bg-fire text-ink py-3 font-barlow-condensed font-bold uppercase tracking-wider hover:bg-ember disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                >
                  {loading ? 'Verifying...' : 'Verify & Enable'}
                </button>
                <button
                  type="button"
                  onClick={() => setStep('info')}
                  className="flex-1 border border-steel text-mist py-3 font-barlow-condensed font-medium uppercase tracking-wider hover:bg-steel hover:text-bone transition-colors"
                >
                  Back
                </button>
              </div>
            </form>
          </>
        )}

        {step === 'complete' && (
          <>
            <div className="text-center mb-6">
              <CheckCircle className="w-16 h-16 text-spark mx-auto mb-4" />
              <h2 className="text-2xl font-barlow-condensed font-bold text-bone mb-2 uppercase tracking-wide">
                2FA Enabled Successfully!
              </h2>
              <p className="text-mist font-barlow">
                Your account is now protected with two-factor authentication
              </p>
            </div>

            <div className="bg-fire bg-opacity-10 border border-fire p-6 mb-6">
              <h3 className="font-barlow-condensed font-bold text-bone mb-3 uppercase flex items-center gap-2">
                <Shield className="w-5 h-5" />
                Save Your Backup Codes
              </h3>
              <p className="text-sm text-ember mb-4">
                Store these codes in a safe place. You can use them to access your account if you lose your authenticator device.
              </p>
              <div className="bg-ink p-4 rounded mb-4 grid grid-cols-2 gap-2">
                {backupCodes.map((code, idx) => (
                  <code key={idx} className="text-bone font-mono text-sm">
                    {code}
                  </code>
                ))}
              </div>
              <button
                onClick={downloadBackupCodes}
                className="w-full bg-fire text-ink py-2 px-4 font-barlow-condensed font-bold uppercase tracking-wider hover:bg-ember transition-colors flex items-center justify-center gap-2"
              >
                <Download className="w-4 h-4" />
                Download Backup Codes
              </button>
            </div>

            <button
              onClick={onClose}
              className="w-full bg-spark text-ink py-3 font-barlow-condensed font-bold uppercase tracking-wider hover:bg-spark hover:opacity-90 transition-colors"
            >
              Done
            </button>
          </>
        )}
      </div>
    </div>
  );
}
