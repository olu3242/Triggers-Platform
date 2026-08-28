import { useState, useEffect, useCallback } from 'react';
import { RefreshCw } from 'lucide-react';

interface SimpleCaptchaProps {
  onVerify: (isValid: boolean) => void;
}

export function SimpleCaptcha({ onVerify }: SimpleCaptchaProps) {
  const [captchaText, setCaptchaText] = useState('');
  const [userInput, setUserInput] = useState('');
  const [isVerified, setIsVerified] = useState(false);

  const generateCaptcha = useCallback(() => {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789';
    let result = '';
    for (let i = 0; i < 6; i++) {
      result += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    setCaptchaText(result);
    setUserInput('');
    setIsVerified(false);
    onVerify(false);
  }, [onVerify]);

  useEffect(() => {
    generateCaptcha();
  }, [generateCaptcha]);

  const handleVerify = (input: string) => {
    const verified = input === captchaText;
    setIsVerified(verified);
    onVerify(verified);
  };

  return (
    <div className="space-y-3">
      <label className="block text-sm font-barlow-condensed font-medium text-dim uppercase tracking-wider">
        Security Verification
      </label>

      <div className="flex items-center gap-3">
        <div className="flex-1 bg-steel border-2 border-graphite p-4 select-none">
          <div className="font-mono text-2xl tracking-widest text-center text-bone font-bold transform -skew-x-6">
            {captchaText.split('').map((char, idx) => (
              <span
                key={idx}
                className="inline-block"
                style={{
                  transform: `rotate(${(Math.random() - 0.5) * 20}deg) translateY(${(Math.random() - 0.5) * 4}px)`,
                }}
              >
                {char}
              </span>
            ))}
          </div>
        </div>

        <button
          type="button"
          onClick={generateCaptcha}
          className="p-3 text-mist hover:text-bone hover:bg-steel transition-colors"
          aria-label="Refresh CAPTCHA"
        >
          <RefreshCw className="w-5 h-5" />
        </button>
      </div>

      <input
        type="text"
        value={userInput}
        onChange={(e) => {
          setUserInput(e.target.value);
          handleVerify(e.target.value);
        }}
        placeholder="Enter the text above"
        className={`w-full px-4 py-3 bg-steel border font-barlow text-bone placeholder-ash focus:outline-none transition-colors ${
          userInput && isVerified
            ? 'border-spark bg-steel'
            : userInput && !isVerified
            ? 'border-fire bg-steel'
            : 'border-graphite focus:border-fire'
        }`}
        autoComplete="off"
      />

      {userInput && (
        <p className={`text-sm font-barlow ${isVerified ? 'text-spark' : 'text-ember'}`}>
          {isVerified ? 'Verified successfully' : 'Text does not match'}
        </p>
      )}
    </div>
  );
}
