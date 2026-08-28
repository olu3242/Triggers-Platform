import { useState } from 'react';
import {
  Activity,
  AlertTriangle,
  CheckCircle,
  XCircle,
  RefreshCw,
  Database,
  Zap,
  Brain,
  Bell,
  Shield,
  DollarSign,
  Globe,
  AlertCircle
} from 'lucide-react';
import { useAdminOperations } from '../../hooks/useAdminOperations';

interface HealthIssue {
  id?: string;
  category: string;
  severity: 'low' | 'warning' | 'critical';
  message: string;
  recordsAffected?: number;
  fixAvailable: boolean;
  issue_key?: string;
  metadata?: any;
}

export function HealthCheck() {
  const { runHealthCheck } = useAdminOperations();
  const [checking, setChecking] = useState(false);
  const [lastCheck, setLastCheck] = useState<Date | null>(null);
  const [healthScore, setHealthScore] = useState(0);
  const [passedCount, setPassedCount] = useState(0);
  const [issues, setIssues] = useState<HealthIssue[]>([]);

  const [selectedCategory, setSelectedCategory] = useState('all');

  const categories = [
    { id: 'all', name: 'All Checks', icon: Activity },
    { id: 'automation', name: 'Automation', icon: Zap },
    { id: 'data', name: 'Data Integrity', icon: Database },
    { id: 'refinement', name: 'Refinement', icon: Brain },
    { id: 'notifications', name: 'Notifications', icon: Bell },
    { id: 'moderation', name: 'Moderation', icon: Shield },
    { id: 'funding', name: 'Funding', icon: DollarSign },
    { id: 'geography', name: 'Geography', icon: Globe }
  ];

  const handleRunHealthCheck = async () => {
    setChecking(true);
    const result = await runHealthCheck();

    if (result) {
      setHealthScore(result.score);
      setPassedCount(result.passedChecks);
      setIssues(result.issues.map((issue: any, index: number) => ({
        id: `${index}`,
        category: issue.category,
        severity: issue.severity,
        message: issue.message,
        recordsAffected: issue.metadata?.count || 0,
        fixAvailable: true,
        issue_key: issue.issue_key,
        metadata: issue.metadata
      })));
      setLastCheck(new Date());
    }

    setChecking(false);
  };

  const getHealthStatus = () => {
    if (healthScore >= 90) return { status: 'Healthy', color: 'green', icon: CheckCircle };
    if (healthScore >= 70) return { status: 'Warning', color: 'yellow', icon: AlertCircle };
    return { status: 'Critical', color: 'red', icon: XCircle };
  };

  const healthStatus = getHealthStatus();
  const StatusIcon = healthStatus.icon;

  const criticalCount = issues.filter(i => i.severity === 'critical').length;
  const warningCount = issues.filter(i => i.severity === 'warning').length;
  const lowCount = issues.filter(i => i.severity === 'low').length;

  const getSeverityBadge = (severity: string) => {
    switch (severity) {
      case 'critical':
        return (
          <span className="flex items-center space-x-1 px-3 py-1 bg-red-900/30 text-red-400 rounded-full text-sm font-medium">
            <XCircle className="w-4 h-4" />
            <span>Critical</span>
          </span>
        );
      case 'warning':
        return (
          <span className="flex items-center space-x-1 px-3 py-1 bg-yellow-900/30 text-yellow-400 rounded-full text-sm font-medium">
            <AlertTriangle className="w-4 h-4" />
            <span>Warning</span>
          </span>
        );
      case 'low':
        return (
          <span className="flex items-center space-x-1 px-3 py-1 bg-blue-900/30 text-blue-400 rounded-full text-sm font-medium">
            <AlertCircle className="w-4 h-4" />
            <span>Low</span>
          </span>
        );
      default:
        return null;
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-slate-800 rounded-lg p-8 border border-slate-700">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center space-x-4">
            <div className={`p-3 bg-${healthStatus.color}-900/30 rounded-lg`}>
              <StatusIcon className={`w-8 h-8 text-${healthStatus.color}-400`} />
            </div>
            <div>
              <h2 className="text-2xl font-bold text-white">Platform Health Check</h2>
              <p className="text-slate-400 mt-1">
                {lastCheck ? `Last checked: ${lastCheck.toLocaleString()}` : 'Not yet checked'}
              </p>
            </div>
          </div>
          <button
            onClick={handleRunHealthCheck}
            disabled={checking}
            className={`flex items-center space-x-2 px-6 py-3 rounded-lg font-medium transition-colors ${
              checking
                ? 'bg-slate-700 text-slate-400 cursor-not-allowed'
                : 'bg-blue-600 hover:bg-blue-700 text-white'
            }`}
          >
            <RefreshCw className={`w-5 h-5 ${checking ? 'animate-spin' : ''}`} />
            <span>{checking ? 'Checking...' : 'Run Health Check'}</span>
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
          <div className="bg-slate-900 rounded-lg p-4 border border-slate-700">
            <p className="text-slate-400 text-sm mb-1">Health Score</p>
            <p className={`text-3xl font-bold text-${healthStatus.color}-400`}>{healthScore}</p>
            <p className={`text-sm text-${healthStatus.color}-400 mt-1`}>{healthStatus.status}</p>
          </div>

          <div className="bg-slate-900 rounded-lg p-4 border border-slate-700">
            <p className="text-slate-400 text-sm mb-1">Checks Passed</p>
            <p className="text-3xl font-bold text-green-400">{passedCount}</p>
          </div>

          <div className="bg-slate-900 rounded-lg p-4 border border-slate-700">
            <p className="text-slate-400 text-sm mb-1">Warnings</p>
            <p className="text-3xl font-bold text-yellow-400">{warningCount}</p>
          </div>

          <div className="bg-slate-900 rounded-lg p-4 border border-slate-700">
            <p className="text-slate-400 text-sm mb-1">Critical</p>
            <p className="text-3xl font-bold text-red-400">{criticalCount}</p>
          </div>

          <div className="bg-slate-900 rounded-lg p-4 border border-slate-700">
            <p className="text-slate-400 text-sm mb-1">Low Priority</p>
            <p className="text-3xl font-bold text-blue-400">{lowCount}</p>
          </div>
        </div>
      </div>

      <div className="flex space-x-2 overflow-x-auto pb-2">
        {categories.map(cat => {
          const Icon = cat.icon;
          return (
            <button
              key={cat.id}
              onClick={() => setSelectedCategory(cat.id)}
              className={`flex items-center space-x-2 px-4 py-2 rounded-lg whitespace-nowrap transition-colors ${
                selectedCategory === cat.id
                  ? 'bg-blue-600 text-white'
                  : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{cat.name}</span>
            </button>
          );
        })}
      </div>

      <div className="space-y-4">
        {issues.length === 0 ? (
          <div className="bg-slate-800 rounded-lg p-12 border border-slate-700 text-center">
            <CheckCircle className="w-16 h-16 text-green-400 mx-auto mb-4" />
            <h3 className="text-xl font-semibold text-white mb-2">All Systems Healthy</h3>
            <p className="text-slate-400">No issues detected in the platform</p>
          </div>
        ) : (
          issues.map(issue => (
            <div
              key={issue.id}
              className="bg-slate-800 rounded-lg p-6 border border-slate-700 hover:border-slate-600 transition-colors"
            >
              <div className="flex items-start justify-between mb-4">
                <div className="flex-1">
                  <div className="flex items-center space-x-3 mb-2">
                    {getSeverityBadge(issue.severity)}
                    <span className="text-sm text-slate-400">{issue.category}</span>
                  </div>
                  <h3 className="text-lg font-medium text-white mb-1">{issue.message}</h3>
                  <p className="text-sm text-slate-400">
                    {issue.recordsAffected} record{issue.recordsAffected !== 1 ? 's' : ''} affected
                  </p>
                </div>
                <div className="flex items-center space-x-2">
                  <button className="px-4 py-2 bg-slate-700 hover:bg-slate-600 text-white rounded-lg transition-colors">
                    View Details
                  </button>
                  {issue.fixAvailable && (
                    <button className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors">
                      Fix Now
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
