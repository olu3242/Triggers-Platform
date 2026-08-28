import { useState } from 'react';
import {
  Play,
  Pause,
  RefreshCw,
  TrendingUp,
  Zap,
  Brain,
  Bell,
  Award,
  Shield,
  Clock,
  Globe,
  DollarSign,
  CheckCircle,
  XCircle,
  AlertCircle
} from 'lucide-react';

interface AutomationJob {
  id: string;
  name: string;
  description: string;
  icon: any;
  status: 'healthy' | 'warning' | 'error' | 'disabled';
  lastRun: string | null;
  enabled: boolean;
  category: string;
}

export function AutomationCenter() {
  const [jobs, setJobs] = useState<AutomationJob[]>([
    {
      id: 'momentum-engine',
      name: 'Momentum Engine',
      description: 'Recalculates momentum scores on vote changes',
      icon: TrendingUp,
      status: 'healthy',
      lastRun: new Date().toISOString(),
      enabled: true,
      category: 'momentum'
    },
    {
      id: 'trigger-activation',
      name: 'Trigger Activation Engine',
      description: 'Scans ideas and activates eligible triggers',
      icon: Zap,
      status: 'healthy',
      lastRun: null,
      enabled: true,
      category: 'activation'
    },
    {
      id: 'refinement-engine',
      name: 'AI Refinement Engine',
      description: 'Generates suggestions for ideas needing refinement',
      icon: Brain,
      status: 'healthy',
      lastRun: null,
      enabled: true,
      category: 'refinement'
    },
    {
      id: 'notification-engine',
      name: 'Notification Engine',
      description: 'Sends alerts and digests to users',
      icon: Bell,
      status: 'healthy',
      lastRun: null,
      enabled: true,
      category: 'notifications'
    },
    {
      id: 'reputation-engine',
      name: 'Reputation Engine',
      description: 'Awards reputation points for achievements',
      icon: Award,
      status: 'healthy',
      lastRun: null,
      enabled: true,
      category: 'reputation'
    },
    {
      id: 'moderation-engine',
      name: 'Moderation Engine',
      description: 'Scans content for safety violations',
      icon: Shield,
      status: 'healthy',
      lastRun: null,
      enabled: false,
      category: 'moderation'
    },
    {
      id: 'scheduled-jobs',
      name: 'Scheduled Jobs',
      description: 'Runs periodic maintenance tasks',
      icon: Clock,
      status: 'healthy',
      lastRun: null,
      enabled: true,
      category: 'system'
    },
    {
      id: 'geo-sync',
      name: 'Geography Sync Engine',
      description: 'Syncs regional and location data',
      icon: Globe,
      status: 'healthy',
      lastRun: null,
      enabled: true,
      category: 'geography'
    },
    {
      id: 'funding-engine',
      name: 'Funding Engine',
      description: 'Tracks funding milestones and notifications',
      icon: DollarSign,
      status: 'healthy',
      lastRun: null,
      enabled: true,
      category: 'funding'
    }
  ]);

  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [running, setRunning] = useState<string | null>(null);

  const categories = [
    { id: 'all', name: 'All Automations' },
    { id: 'momentum', name: 'Momentum' },
    { id: 'activation', name: 'Activation' },
    { id: 'refinement', name: 'Refinement' },
    { id: 'notifications', name: 'Notifications' },
    { id: 'reputation', name: 'Reputation' },
    { id: 'funding', name: 'Funding' },
    { id: 'geography', name: 'Geography' },
    { id: 'moderation', name: 'Moderation' },
    { id: 'system', name: 'System' }
  ];

  const filteredJobs = selectedCategory === 'all'
    ? jobs
    : jobs.filter(j => j.category === selectedCategory);

  const healthyCount = jobs.filter(j => j.status === 'healthy').length;
  const warningCount = jobs.filter(j => j.status === 'warning').length;
  const errorCount = jobs.filter(j => j.status === 'error').length;
  const activeCount = jobs.filter(j => j.enabled).length;

  const handleRunJob = async (jobId: string) => {
    setRunning(jobId);
    setTimeout(() => {
      setJobs(prev => prev.map(j =>
        j.id === jobId
          ? { ...j, lastRun: new Date().toISOString(), status: 'healthy' as const }
          : j
      ));
      setRunning(null);
    }, 2000);
  };

  const handleToggleJob = (jobId: string) => {
    setJobs(prev => prev.map(j =>
      j.id === jobId ? { ...j, enabled: !j.enabled } : j
    ));
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'healthy':
        return (
          <span className="flex items-center space-x-1 px-3 py-1 bg-green-900/30 text-green-400 rounded-full text-sm">
            <CheckCircle className="w-4 h-4" />
            <span>Healthy</span>
          </span>
        );
      case 'warning':
        return (
          <span className="flex items-center space-x-1 px-3 py-1 bg-yellow-900/30 text-yellow-400 rounded-full text-sm">
            <AlertCircle className="w-4 h-4" />
            <span>Warning</span>
          </span>
        );
      case 'error':
        return (
          <span className="flex items-center space-x-1 px-3 py-1 bg-red-900/30 text-red-400 rounded-full text-sm">
            <XCircle className="w-4 h-4" />
            <span>Error</span>
          </span>
        );
      case 'disabled':
        return (
          <span className="px-3 py-1 bg-slate-700 text-slate-400 rounded-full text-sm">
            Disabled
          </span>
        );
      default:
        return null;
    }
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-slate-800 rounded-lg p-6 border border-slate-700">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-slate-400 text-sm">Active Automations</p>
              <p className="text-3xl font-bold text-white mt-1">{activeCount}</p>
            </div>
            <Play className="w-8 h-8 text-blue-400" />
          </div>
        </div>

        <div className="bg-slate-800 rounded-lg p-6 border border-slate-700">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-slate-400 text-sm">Healthy</p>
              <p className="text-3xl font-bold text-green-400 mt-1">{healthyCount}</p>
            </div>
            <CheckCircle className="w-8 h-8 text-green-400" />
          </div>
        </div>

        <div className="bg-slate-800 rounded-lg p-6 border border-slate-700">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-slate-400 text-sm">Warnings</p>
              <p className="text-3xl font-bold text-yellow-400 mt-1">{warningCount}</p>
            </div>
            <AlertCircle className="w-8 h-8 text-yellow-400" />
          </div>
        </div>

        <div className="bg-slate-800 rounded-lg p-6 border border-slate-700">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-slate-400 text-sm">Errors</p>
              <p className="text-3xl font-bold text-red-400 mt-1">{errorCount}</p>
            </div>
            <XCircle className="w-8 h-8 text-red-400" />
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

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {filteredJobs.map(job => {
          const Icon = job.icon;
          return (
            <div
              key={job.id}
              className="bg-slate-800 rounded-lg p-6 border border-slate-700 hover:border-slate-600 transition-colors"
            >
              <div className="flex items-start justify-between mb-4">
                <div className="flex items-start space-x-3">
                  <div className="p-2 bg-blue-900/30 rounded-lg">
                    <Icon className="w-6 h-6 text-blue-400" />
                  </div>
                  <div>
                    <h3 className="text-lg font-semibold text-white">{job.name}</h3>
                    <p className="text-sm text-slate-400 mt-1">{job.description}</p>
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between mb-4">
                {getStatusBadge(job.enabled ? job.status : 'disabled')}
                <div className="text-sm text-slate-400">
                  {job.lastRun ? (
                    <span>Last run: {new Date(job.lastRun).toLocaleString()}</span>
                  ) : (
                    <span>Never run</span>
                  )}
                </div>
              </div>

              <div className="flex items-center space-x-2">
                <button
                  onClick={() => handleRunJob(job.id)}
                  disabled={!job.enabled || running === job.id}
                  className={`flex items-center space-x-2 px-4 py-2 rounded-lg transition-colors ${
                    job.enabled && running !== job.id
                      ? 'bg-blue-600 hover:bg-blue-700 text-white'
                      : 'bg-slate-700 text-slate-400 cursor-not-allowed'
                  }`}
                >
                  {running === job.id ? (
                    <>
                      <RefreshCw className="w-4 h-4 animate-spin" />
                      <span>Running...</span>
                    </>
                  ) : (
                    <>
                      <Play className="w-4 h-4" />
                      <span>Run Now</span>
                    </>
                  )}
                </button>

                <button
                  onClick={() => handleToggleJob(job.id)}
                  className={`flex items-center space-x-2 px-4 py-2 rounded-lg transition-colors ${
                    job.enabled
                      ? 'bg-slate-700 hover:bg-slate-600 text-white'
                      : 'bg-green-900/30 hover:bg-green-900/40 text-green-400'
                  }`}
                >
                  {job.enabled ? (
                    <>
                      <Pause className="w-4 h-4" />
                      <span>Disable</span>
                    </>
                  ) : (
                    <>
                      <Play className="w-4 h-4" />
                      <span>Enable</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
