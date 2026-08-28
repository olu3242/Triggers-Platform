import { Shield } from 'lucide-react';

export function SocialGuardrailNotice() {
  return (
    <div className="bg-amber-900/20 border border-amber-700/30 rounded-lg p-4">
      <div className="flex gap-3">
        <Shield className="w-5 h-5 text-amber-400 flex-shrink-0 mt-0.5" />
        <div className="flex-1 space-y-2">
          <p className="text-sm text-amber-100">
            <strong>Share responsibly:</strong> TRIGGERS is for lawful, peaceful, constructive
            initiatives only. Do not use platform content to promote violence, extremism, unlawful
            disruption, or harmful conduct.
          </p>
          <p className="text-xs text-amber-200/80">
            A "Trigger" on TRIGGERS means a lawful, constructive initiative or workflow — never
            violence or harmful action.
          </p>
        </div>
      </div>
    </div>
  );
}