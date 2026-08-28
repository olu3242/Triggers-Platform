import { AlertCircle } from 'lucide-react';

export function TriggerMeaningNotice() {
  return (
    <div className="bg-blue-900/20 border border-blue-700/30 rounded-lg p-4">
      <div className="flex gap-3">
        <AlertCircle className="w-5 h-5 text-blue-400 flex-shrink-0 mt-0.5" />
        <div className="flex-1">
          <p className="text-sm text-blue-100">
            <strong>Important:</strong> On TRIGGERS, a "Trigger" means a lawful, constructive
            initiative or coordinated workflow. It does not mean violence, aggression, terrorism,
            extremism, unlawful disruption, or any harmful act.
          </p>
        </div>
      </div>
    </div>
  );
}

export function TriggerMeaningBanner() {
  return (
    <div className="bg-slate-800/50 border-t border-slate-700/50 py-3 px-4 text-center">
      <p className="text-xs text-slate-400">
        TRIGGERS uses the word "Trigger" to mean a lawful, constructive initiative or coordinated
        workflow — never violence, terrorism, extremism, or unlawful action.
      </p>
    </div>
  );
}