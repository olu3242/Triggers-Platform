import { Shield, AlertTriangle } from 'lucide-react';

interface Warranty {
  warranty_type: string;
  warranty_text: string;
}

interface Condition {
  condition_type: string;
  condition_text: string;
}

interface Props {
  warranties: Warranty[];
  conditions: Condition[];
}

const warrantyLabels: Record<string, string> = {
  platform_services: 'Platform Services',
  no_outcome_guarantee: 'No Outcome Guarantee',
  founder_materials: 'Founder Materials',
  sponsor_authority: 'Sponsor Authority',
};

const conditionLabels: Record<string, string> = {
  lawful_use: 'Lawful Use',
  anti_violence: 'Anti-Violence',
  anti_corruption: 'Anti-Corruption',
  ethical_ai: 'Ethical AI',
  reputational_safety: 'Reputational Safety',
};

export function ConditionsAndWarrantiesPanel({ warranties, conditions }: Props) {
  return (
    <div className="space-y-6">
      <div className="bg-slate-900 rounded-lg border border-slate-700 p-6">
        <div className="flex items-center gap-3 mb-4">
          <Shield className="w-6 h-6 text-blue-400" />
          <h3 className="text-lg font-semibold text-white">Warranties</h3>
        </div>

        <div className="space-y-3">
          {warranties.length === 0 ? (
            <p className="text-slate-500 text-sm">No warranties defined</p>
          ) : (
            warranties.map((warranty, index) => (
              <div key={index} className="p-3 bg-slate-800 rounded-lg">
                <p className="text-sm font-medium text-blue-300 mb-2">
                  {warrantyLabels[warranty.warranty_type] || warranty.warranty_type}
                </p>
                <p className="text-sm text-slate-400">{warranty.warranty_text}</p>
              </div>
            ))
          )}
        </div>
      </div>

      <div className="bg-slate-900 rounded-lg border border-slate-700 p-6">
        <div className="flex items-center gap-3 mb-4">
          <AlertTriangle className="w-6 h-6 text-yellow-400" />
          <h3 className="text-lg font-semibold text-white">Conditions</h3>
        </div>

        <div className="space-y-3">
          {conditions.length === 0 ? (
            <p className="text-slate-500 text-sm">No conditions defined</p>
          ) : (
            conditions.map((condition, index) => (
              <div key={index} className="p-3 bg-slate-800 rounded-lg border-l-4 border-yellow-500">
                <p className="text-sm font-medium text-yellow-300 mb-2">
                  {conditionLabels[condition.condition_type] || condition.condition_type}
                </p>
                <p className="text-sm text-slate-400">{condition.condition_text}</p>
              </div>
            ))
          )}
        </div>
      </div>

      <div className="bg-blue-500/10 border border-blue-500/30 rounded-lg p-4">
        <p className="text-sm text-blue-300">
          <strong>Legal Posture:</strong> Non-exclusive by default, 6-month term, milestone-based disbursement,
          lawful-use restriction, ethical AI required, no outcome guarantee, founder retains pre-existing IP.
        </p>
      </div>
    </div>
  );
}
