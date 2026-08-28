import { useEffect, useState } from 'react';
import { supabase } from '../../lib/supabase';
import { Play, CheckCircle, Clock, Users, Zap } from 'lucide-react';

interface DemoScenario {
  id: string;
  scenario_key: string;
  title: string;
  description: string;
  duration_minutes: number;
  demo_type: string;
  roles_covered: string[];
  talking_points: string[];
  is_active: boolean;
}

interface DemoRun {
  id: string;
  scenario_id: string;
  run_type: string;
  status: string;
  started_at: string;
  completed_at: string | null;
  demo_scenarios?: {
    title: string;
  };
}

export function DemoOperator() {
  const [scenarios, setScenarios] = useState<DemoScenario[]>([]);
  const [recentRuns, setRecentRuns] = useState<DemoRun[]>([]);
  const [loading, setLoading] = useState(true);
  const [seeding, setSeeding] = useState(false);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    const [scenariosRes, runsRes] = await Promise.all([
      supabase.from('demo_scenarios').select('*').eq('is_active', true).order('sort_order'),
      supabase.from('demo_runs').select('*, demo_scenarios(title)').order('started_at', { ascending: false }).limit(10),
    ]);

    setScenarios(scenariosRes.data || []);
    setRecentRuns(runsRes.data || []);
    setLoading(false);
  };

  const handleSeedDemoData = async () => {
    setSeeding(true);
    const apiUrl = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/seed-demo-operator-pack`;

    try {
      const response = await fetch(apiUrl, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${import.meta.env.VITE_SUPABASE_ANON_KEY}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({}),
      });

      const result = await response.json();

      if (result.ok) {
        alert('Demo data seeded successfully!');
      } else {
        alert(`Error: ${result.error}`);
      }
    } catch (error) {
      alert('Failed to seed demo data');
    }

    setSeeding(false);
  };

  const handleStartDemo = async (scenarioKey: string) => {
    const apiUrl = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/start-demo-run`;

    try {
      const response = await fetch(apiUrl, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${import.meta.env.VITE_SUPABASE_ANON_KEY}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ scenario_key: scenarioKey, run_type: 'live' }),
      });

      const result = await response.json();

      if (result.ok) {
        alert(`Demo started! ${result.total_steps} steps ready.`);
        fetchData();
      } else {
        alert(`Error: ${result.error}`);
      }
    } catch (error) {
      alert('Failed to start demo');
    }
  };

  if (loading) {
    return <div className="text-slate-400">Loading demo operator...</div>;
  }

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-white flex items-center gap-2">
            <Zap className="w-6 h-6 text-blue-400" />
            Demo Operator
          </h2>
          <p className="text-slate-400 mt-1">Run structured demos with seeded data and scripted flows</p>
        </div>
        <button
          onClick={handleSeedDemoData}
          disabled={seeding}
          className="px-4 py-2 bg-green-500 text-white rounded-lg hover:bg-green-600 transition-colors disabled:opacity-50"
        >
          {seeding ? 'Seeding...' : 'Seed Demo Data'}
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {scenarios.map((scenario) => (
          <div key={scenario.id} className="bg-slate-800 rounded-lg border border-slate-700 p-6 space-y-4">
            <div className="flex items-start justify-between">
              <div>
                <h3 className="text-lg font-semibold text-white">{scenario.title}</h3>
                <p className="text-sm text-slate-400 mt-1">{scenario.description}</p>
              </div>
              <span className={`px-2 py-1 rounded text-xs font-medium ${
                scenario.demo_type === 'short' ? 'bg-green-500/20 text-green-300' :
                scenario.demo_type === 'full' ? 'bg-blue-500/20 text-blue-300' :
                'bg-purple-500/20 text-purple-300'
              }`}>
                {scenario.demo_type}
              </span>
            </div>

            <div className="flex items-center gap-4 text-sm text-slate-400">
              <div className="flex items-center gap-1">
                <Clock className="w-4 h-4" />
                <span>{scenario.duration_minutes} min</span>
              </div>
              <div className="flex items-center gap-1">
                <Users className="w-4 h-4" />
                <span>{scenario.roles_covered.length} roles</span>
              </div>
            </div>

            <div className="space-y-2">
              <p className="text-xs font-semibold text-slate-300 uppercase">Roles Covered</p>
              <div className="flex flex-wrap gap-1">
                {scenario.roles_covered.map((role) => (
                  <span key={role} className="px-2 py-1 bg-slate-700 rounded text-xs text-slate-300">
                    {role.replace('_', ' ')}
                  </span>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <p className="text-xs font-semibold text-slate-300 uppercase">Talking Points</p>
              <ul className="space-y-1">
                {scenario.talking_points.slice(0, 2).map((point, idx) => (
                  <li key={idx} className="text-xs text-slate-400 flex items-start gap-2">
                    <span className="text-blue-400 mt-0.5">•</span>
                    <span>{point}</span>
                  </li>
                ))}
              </ul>
            </div>

            <button
              onClick={() => handleStartDemo(scenario.scenario_key)}
              className="w-full px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-colors flex items-center justify-center gap-2"
            >
              <Play className="w-4 h-4" />
              Start Demo
            </button>
          </div>
        ))}
      </div>

      <div className="bg-slate-800 rounded-lg border border-slate-700 overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-700">
          <h3 className="text-lg font-semibold text-white">Recent Demo Runs</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-slate-700/50">
              <tr>
                <th className="text-left px-6 py-3 text-sm font-semibold text-slate-300">Scenario</th>
                <th className="text-left px-6 py-3 text-sm font-semibold text-slate-300">Type</th>
                <th className="text-left px-6 py-3 text-sm font-semibold text-slate-300">Status</th>
                <th className="text-left px-6 py-3 text-sm font-semibold text-slate-300">Started</th>
                <th className="text-left px-6 py-3 text-sm font-semibold text-slate-300">Duration</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-700">
              {recentRuns.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-6 py-8 text-center text-slate-400">
                    No demo runs yet
                  </td>
                </tr>
              ) : (
                recentRuns.map((run) => (
                  <tr key={run.id} className="hover:bg-slate-700/30">
                    <td className="px-6 py-4 text-sm text-white">
                      {run.demo_scenarios?.title || 'Unknown'}
                    </td>
                    <td className="px-6 py-4 text-sm text-slate-300">{run.run_type}</td>
                    <td className="px-6 py-4">
                      <span className={`px-2 py-1 rounded text-xs font-medium ${
                        run.status === 'completed' ? 'bg-green-500/20 text-green-300' :
                        run.status === 'in_progress' ? 'bg-blue-500/20 text-blue-300' :
                        'bg-slate-600 text-slate-300'
                      }`}>
                        {run.status === 'in_progress' && <Clock className="w-3 h-3 inline mr-1" />}
                        {run.status === 'completed' && <CheckCircle className="w-3 h-3 inline mr-1" />}
                        {run.status}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-sm text-slate-400">
                      {new Date(run.started_at).toLocaleString()}
                    </td>
                    <td className="px-6 py-4 text-sm text-slate-400">
                      {run.completed_at
                        ? `${Math.round((new Date(run.completed_at).getTime() - new Date(run.started_at).getTime()) / 60000)} min`
                        : 'In progress'}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
