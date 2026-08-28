import { useEffect, useState } from 'react';
import { supabase } from '../../lib/supabase';
import { Shield, Clock } from 'lucide-react';

interface SLARule {
  id: string;
  rule_key: string;
  entity_type: string;
  severity: string;
  response_hours: number;
  escalation_hours: number;
  escalation_target_role: string;
  active: boolean;
}

export function SLAManagement() {
  const [rules, setRules] = useState<SLARule[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchRules();
  }, []);

  const fetchRules = async () => {
    const { data } = await supabase
      .from('sla_rules')
      .select('*')
      .order('entity_type', { ascending: true });

    setRules(data || []);
    setLoading(false);
  };

  const toggleActive = async (id: string, currentStatus: boolean) => {
    await supabase
      .from('sla_rules')
      .update({ active: !currentStatus })
      .eq('id', id);

    fetchRules();
  };

  if (loading) {
    return <div className="text-slate-400">Loading SLA rules...</div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold text-white flex items-center gap-2">
          <Shield className="w-6 h-6 text-blue-400" />
          SLA Rules Management
        </h2>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {rules.map((rule) => (
          <div
            key={rule.id}
            className="bg-slate-800 rounded-lg p-6 border border-slate-700"
          >
            <div className="flex items-start justify-between mb-4">
              <div>
                <h3 className="text-lg font-semibold text-white mb-1">
                  {rule.entity_type.replace(/_/g, ' ')}
                </h3>
                <p className="text-sm text-slate-400">{rule.rule_key}</p>
              </div>
              <button
                onClick={() => toggleActive(rule.id, rule.active)}
                className={`px-3 py-1 rounded text-xs font-medium transition-colors ${
                  rule.active
                    ? 'bg-green-500/20 text-green-300'
                    : 'bg-slate-600 text-slate-300'
                }`}
              >
                {rule.active ? 'Active' : 'Inactive'}
              </button>
            </div>

            <div className="space-y-3">
              <div className="flex items-center justify-between text-sm">
                <span className="text-slate-400">Severity</span>
                <span className={`px-2 py-1 rounded text-xs font-medium ${
                  rule.severity === 'critical' ? 'bg-red-500/20 text-red-300' :
                  rule.severity === 'high' ? 'bg-orange-500/20 text-orange-300' :
                  'bg-yellow-500/20 text-yellow-300'
                }`}>
                  {rule.severity}
                </span>
              </div>

              <div className="flex items-center justify-between text-sm">
                <span className="text-slate-400">Response Time</span>
                <span className="text-white flex items-center gap-1">
                  <Clock className="w-3 h-3" />
                  {rule.response_hours}h
                </span>
              </div>

              <div className="flex items-center justify-between text-sm">
                <span className="text-slate-400">Escalation Time</span>
                <span className="text-white flex items-center gap-1">
                  <Clock className="w-3 h-3" />
                  {rule.escalation_hours}h
                </span>
              </div>

              <div className="flex items-center justify-between text-sm">
                <span className="text-slate-400">Escalates To</span>
                <span className="text-white">{rule.escalation_target_role}</span>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
