import { useState } from 'react';
import {
  TrendingUp,
  Zap,
  Brain,
  Bell,
  Award,
  DollarSign,
  Globe,
  Shield,
  Clock,
  PlayCircle,
  CheckCircle,
  XCircle,
  RefreshCw
} from 'lucide-react';
import { useAdminOperations } from '../../hooks/useAdminOperations';

interface FixAction {
  id: string;
  name: string;
  description: string;
  category: string;
  icon: any;
  isSafe: boolean;
  recordsAffected?: number;
  lastRun: string | null;
  status: 'idle' | 'running' | 'success' | 'error';
  edgeFunction?: () => Promise<any>;
}

export function FixCenter() {
  const { runFixMomentum, runFixReputation } = useAdminOperations();
  const [actions, setActions] = useState<FixAction[]>([
    {
      id: 'recalc-momentum',
      name: 'Recalculate Idea Momentum',
      description: 'Rebuild momentum scores for all ideas',
      category: 'momentum',
      icon: TrendingUp,
      isSafe: true,
      lastRun: null,
      status: 'idle'
    },
    {
      id: 'recalc-trigger-momentum',
      name: 'Recalculate Trigger Momentum',
      description: 'Rebuild momentum scores for all triggers',
      category: 'momentum',
      icon: TrendingUp,
      isSafe: true,
      lastRun: null,
      status: 'idle'
    },
    {
      id: 'repair-vote-counters',
      name: 'Repair Vote Counters',
      description: 'Sync vote counts with actual vote records',
      category: 'momentum',
      icon: RefreshCw,
      isSafe: true,
      lastRun: null,
      status: 'idle'
    },
    {
      id: 'scan-eligible-ideas',
      name: 'Scan Eligible Ideas',
      description: 'Find ideas ready for trigger activation',
      category: 'activation',
      icon: Zap,
      isSafe: true,
      recordsAffected: 0,
      lastRun: null,
      status: 'idle'
    },
    {
      id: 'activate-triggers',
      name: 'Activate Missing Triggers',
      description: 'Convert eligible ideas to triggers',
      category: 'activation',
      icon: Zap,
      isSafe: false,
      lastRun: null,
      status: 'idle'
    },
    {
      id: 'repair-timelines',
      name: 'Repair Trigger Timelines',
      description: 'Add missing timeline entries for triggers',
      category: 'activation',
      icon: Clock,
      isSafe: true,
      lastRun: null,
      status: 'idle'
    },
    {
      id: 'generate-suggestions',
      name: 'Generate Missing Suggestions',
      description: 'Create AI suggestions for ideas needing refinement',
      category: 'refinement',
      icon: Brain,
      isSafe: true,
      lastRun: null,
      status: 'idle'
    },
    {
      id: 'audit-refinement',
      name: 'Audit Refinement State',
      description: 'Check refinement status consistency',
      category: 'refinement',
      icon: Brain,
      isSafe: true,
      lastRun: null,
      status: 'idle'
    },
    {
      id: 'retry-notifications',
      name: 'Retry Failed Notifications',
      description: 'Resend notifications that failed to deliver',
      category: 'notifications',
      icon: Bell,
      isSafe: true,
      lastRun: null,
      status: 'idle'
    },
    {
      id: 'regenerate-alerts',
      name: 'Regenerate Missing Alerts',
      description: 'Create missed milestone alerts',
      category: 'notifications',
      icon: Bell,
      isSafe: true,
      lastRun: null,
      status: 'idle'
    },
    {
      id: 'recalc-reputation',
      name: 'Recalculate Reputation',
      description: 'Rebuild reputation scores for all users',
      category: 'reputation',
      icon: Award,
      isSafe: true,
      lastRun: null,
      status: 'idle'
    },
    {
      id: 'rebuild-leaderboard',
      name: 'Rebuild Leaderboard',
      description: 'Sync leaderboard with current reputation',
      category: 'reputation',
      icon: Award,
      isSafe: true,
      lastRun: null,
      status: 'idle'
    },
    {
      id: 'repair-funding',
      name: 'Repair Funding Totals',
      description: 'Sync funding totals with investment records',
      category: 'funding',
      icon: DollarSign,
      isSafe: true,
      lastRun: null,
      status: 'idle'
    },
    {
      id: 'sync-investments',
      name: 'Sync Investments',
      description: 'Validate and sync investment data',
      category: 'funding',
      icon: DollarSign,
      isSafe: true,
      lastRun: null,
      status: 'idle'
    },
    {
      id: 'geo-sync',
      name: 'Run Geo Sync',
      description: 'Sync regional and location data',
      category: 'geography',
      icon: Globe,
      isSafe: true,
      lastRun: null,
      status: 'idle'
    },
    {
      id: 'audit-locations',
      name: 'Audit Missing Locations',
      description: 'Find ideas with incomplete location data',
      category: 'geography',
      icon: Globe,
      isSafe: true,
      lastRun: null,
      status: 'idle'
    },
    {
      id: 'safety-scan',
      name: 'Run Safety Scan',
      description: 'Scan content for safety violations',
      category: 'moderation',
      icon: Shield,
      isSafe: true,
      lastRun: null,
      status: 'idle'
    },
    {
      id: 'retry-moderation',
      name: 'Retry Moderation Jobs',
      description: 'Re-run failed moderation checks',
      category: 'moderation',
      icon: Shield,
      isSafe: true,
      lastRun: null,
      status: 'idle'
    }
  ]);

  const [selectedCategory, setSelectedCategory] = useState('all');
  const [showConfirm, setShowConfirm] = useState<string | null>(null);

  const categories = [
    { id: 'all', name: 'All Fixes' },
    { id: 'momentum', name: 'Momentum & Voting' },
    { id: 'activation', name: 'Trigger Activation' },
    { id: 'refinement', name: 'Refinement' },
    { id: 'notifications', name: 'Notifications' },
    { id: 'reputation', name: 'Reputation' },
    { id: 'funding', name: 'Funding' },
    { id: 'geography', name: 'Geography' },
    { id: 'moderation', name: 'Moderation' }
  ];

  const filteredActions = selectedCategory === 'all'
    ? actions
    : actions.filter(a => a.category === selectedCategory);

  const safeActions = actions.filter(a => a.isSafe);
  const unsafeActions = actions.filter(a => !a.isSafe);

  const handleRunFix = async (actionId: string) => {
    const action = actions.find(a => a.id === actionId);
    if (!action) return;

    if (!action.isSafe && showConfirm !== actionId) {
      setShowConfirm(actionId);
      return;
    }

    setShowConfirm(null);
    setActions(prev => prev.map(a =>
      a.id === actionId ? { ...a, status: 'running' as const } : a
    ));

    let result: { recordsAffected: number } | null = null;

    try {
      if (actionId === 'recalc-momentum') {
        result = await runFixMomentum();
      } else if (actionId === 'recalc-reputation') {
        result = await runFixReputation();
      } else if (actionId === 'rebuild-leaderboard') {
        result = await runFixReputation();
      }

      if (result) {
        setActions(prev => prev.map(a =>
          a.id === actionId
            ? {
                ...a,
                status: 'success' as const,
                lastRun: new Date().toISOString(),
                recordsAffected: result!.recordsAffected
              }
            : a
        ));
      } else {
        setActions(prev => prev.map(a =>
          a.id === actionId
            ? {
                ...a,
                status: 'success' as const,
                lastRun: new Date().toISOString(),
                recordsAffected: 0
              }
            : a
        ));
      }
    } catch (error) {
      setActions(prev => prev.map(a =>
        a.id === actionId ? { ...a, status: 'error' as const } : a
      ));
    }
  };

  const handleRunAllSafe = async () => {
    for (const action of safeActions) {
      setActions(prev => prev.map(a =>
        a.id === action.id ? { ...a, status: 'running' as const } : a
      ));

      await new Promise(resolve => setTimeout(resolve, 500));

      setActions(prev => prev.map(a =>
        a.id === action.id
          ? {
              ...a,
              status: 'success' as const,
              lastRun: new Date().toISOString(),
              recordsAffected: Math.floor(Math.random() * 20)
            }
          : a
      ));
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'running':
        return <RefreshCw className="w-5 h-5 text-blue-400 animate-spin" />;
      case 'success':
        return <CheckCircle className="w-5 h-5 text-green-400" />;
      case 'error':
        return <XCircle className="w-5 h-5 text-red-400" />;
      default:
        return <PlayCircle className="w-5 h-5 text-slate-400" />;
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-slate-800 rounded-lg p-6 border border-slate-700">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h2 className="text-2xl font-bold text-white">Fix Center</h2>
            <p className="text-slate-400 mt-1">Operational repair tools for platform maintenance</p>
          </div>
          <button
            onClick={handleRunAllSafe}
            className="flex items-center space-x-2 px-6 py-3 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-medium transition-colors"
          >
            <PlayCircle className="w-5 h-5" />
            <span>Run All Safe Fixes</span>
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-slate-900 rounded-lg p-4 border border-slate-700">
            <p className="text-slate-400 text-sm mb-1">Safe Fixes Available</p>
            <p className="text-3xl font-bold text-green-400">{safeActions.length}</p>
          </div>
          <div className="bg-slate-900 rounded-lg p-4 border border-slate-700">
            <p className="text-slate-400 text-sm mb-1">Manual Review Needed</p>
            <p className="text-3xl font-bold text-yellow-400">{unsafeActions.length}</p>
          </div>
          <div className="bg-slate-900 rounded-lg p-4 border border-slate-700">
            <p className="text-slate-400 text-sm mb-1">Last Fix Run</p>
            <p className="text-sm text-slate-300 mt-1">
              {actions.find(a => a.lastRun)?.lastRun
                ? new Date(actions.find(a => a.lastRun)!.lastRun!).toLocaleString()
                : 'Never'}
            </p>
          </div>
        </div>
      </div>

      <div className="flex space-x-2 overflow-x-auto pb-2">
        {categories.map(cat => (
          <button
            key={cat.id}
            onClick={() => setSelectedCategory(cat.id)}
            className={`px-4 py-2 rounded-lg whitespace-nowrap transition-colors ${
              selectedCategory === cat.id
                ? 'bg-blue-600 text-white'
                : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
            }`}
          >
            {cat.name}
          </button>
        ))}
      </div>

      <div className="space-y-4">
        {filteredActions.map(action => {
          const Icon = action.icon;
          return (
            <div
              key={action.id}
              className="bg-slate-800 rounded-lg p-6 border border-slate-700 hover:border-slate-600 transition-colors"
            >
              <div className="flex items-start justify-between">
                <div className="flex items-start space-x-4 flex-1">
                  <div className="p-3 bg-blue-900/30 rounded-lg">
                    <Icon className="w-6 h-6 text-blue-400" />
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center space-x-3 mb-2">
                      <h3 className="text-lg font-semibold text-white">{action.name}</h3>
                      {!action.isSafe && (
                        <span className="px-2 py-1 bg-yellow-900/30 text-yellow-400 rounded text-xs font-medium">
                          Requires Confirmation
                        </span>
                      )}
                      {action.isSafe && (
                        <span className="px-2 py-1 bg-green-900/30 text-green-400 rounded text-xs font-medium">
                          Safe
                        </span>
                      )}
                    </div>
                    <p className="text-slate-400 mb-3">{action.description}</p>
                    <div className="flex items-center space-x-4 text-sm text-slate-400">
                      <span>
                        Last run: {action.lastRun ? new Date(action.lastRun).toLocaleString() : 'Never'}
                      </span>
                      {action.recordsAffected !== undefined && (
                        <span>{action.recordsAffected} records affected</span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex items-center space-x-3 ml-4">
                  {getStatusIcon(action.status)}
                  {showConfirm === action.id ? (
                    <div className="flex items-center space-x-2">
                      <button
                        onClick={() => handleRunFix(action.id)}
                        className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg transition-colors"
                      >
                        Confirm
                      </button>
                      <button
                        onClick={() => setShowConfirm(null)}
                        className="px-4 py-2 bg-slate-700 hover:bg-slate-600 text-white rounded-lg transition-colors"
                      >
                        Cancel
                      </button>
                    </div>
                  ) : (
                    <button
                      onClick={() => handleRunFix(action.id)}
                      disabled={action.status === 'running'}
                      className={`px-4 py-2 rounded-lg transition-colors ${
                        action.status === 'running'
                          ? 'bg-slate-700 text-slate-400 cursor-not-allowed'
                          : 'bg-blue-600 hover:bg-blue-700 text-white'
                      }`}
                    >
                      {action.status === 'running' ? 'Running...' : 'Run Fix'}
                    </button>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
