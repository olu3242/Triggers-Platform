import { CheckCircle2 } from 'lucide-react';

interface PolicyChecklistProps {
  policies: {
    key: string;
    label: string;
    checked: boolean;
  }[];
  onChange: (key: string, checked: boolean) => void;
}

export function PolicyChecklist({ policies, onChange }: PolicyChecklistProps) {
  return (
    <div className="space-y-3">
      {policies.map((policy) => (
        <label
          key={policy.key}
          className="flex items-start gap-3 p-3 rounded-lg border border-slate-700 hover:border-slate-600 cursor-pointer transition-colors"
        >
          <input
            type="checkbox"
            checked={policy.checked}
            onChange={(e) => onChange(policy.key, e.target.checked)}
            className="mt-1 w-4 h-4 rounded border-slate-600 bg-slate-700 text-blue-500 focus:ring-2 focus:ring-blue-500 focus:ring-offset-0"
          />
          <div className="flex-1">
            <div className="flex items-center gap-2">
              <span className="text-sm text-slate-200">{policy.label}</span>
              {policy.checked && (
                <CheckCircle2 className="w-4 h-4 text-green-400" />
              )}
            </div>
          </div>
        </label>
      ))}
    </div>
  );
}