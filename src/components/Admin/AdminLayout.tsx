import { ReactNode } from 'react';
import { Shield, Activity, Wrench, Settings, Home, List, CheckSquare, Building2, Bell, AlertOctagon, ShieldCheck, Zap, Users } from 'lucide-react';

interface AdminLayoutProps {
  children: ReactNode;
  currentView: 'automation' | 'health' | 'fix-center' | 'jobs' | 'approvals' | 'partners' | 'reminders' | 'escalations' | 'sla' | 'demo';
  onViewChange: (view: 'automation' | 'health' | 'fix-center' | 'jobs' | 'approvals' | 'partners' | 'reminders' | 'escalations' | 'sla' | 'demo') => void;
  onBackToDashboard: () => void;
}

export function AdminLayout({ children, currentView, onViewChange, onBackToDashboard }: AdminLayoutProps) {
  return (
    <div className="min-h-screen bg-ink">
      <div className="border-b border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center space-x-4">
              <Shield className="w-6 h-6 text-blue-400" />
              <h1 className="text-xl font-bold text-white">Admin Command Center</h1>
            </div>
            <div className="flex items-center space-x-3">
              <a
                href="/admin/users"
                className="flex items-center space-x-2 px-4 py-2 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white rounded-lg transition-colors font-medium"
              >
                <Users className="w-4 h-4" />
                <span>User Management</span>
              </a>
              <button
                onClick={onBackToDashboard}
                className="flex items-center space-x-2 px-4 py-2 bg-slate-800 hover:bg-slate-700 text-white rounded-lg transition-colors"
              >
                <Home className="w-4 h-4" />
                <span>Back to Dashboard</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <div className="flex space-x-4 mb-6">
          <button
            onClick={() => onViewChange('automation')}
            className={`flex items-center space-x-2 px-6 py-3 rounded-lg font-medium transition-all ${
              currentView === 'automation'
                ? 'bg-blue-600 text-white shadow-lg'
                : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
            }`}
          >
            <Settings className="w-5 h-5" />
            <span>Automation</span>
          </button>
          <button
            onClick={() => onViewChange('health')}
            className={`flex items-center space-x-2 px-6 py-3 rounded-lg font-medium transition-all ${
              currentView === 'health'
                ? 'bg-blue-600 text-white shadow-lg'
                : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
            }`}
          >
            <Activity className="w-5 h-5" />
            <span>Health Check</span>
          </button>
          <button
            onClick={() => onViewChange('fix-center')}
            className={`flex items-center space-x-2 px-6 py-3 rounded-lg font-medium transition-all ${
              currentView === 'fix-center'
                ? 'bg-blue-600 text-white shadow-lg'
                : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
            }`}
          >
            <Wrench className="w-5 h-5" />
            <span>Fix Center</span>
          </button>
          <button
            onClick={() => onViewChange('jobs')}
            className={`flex items-center space-x-2 px-6 py-3 rounded-lg font-medium transition-all ${
              currentView === 'jobs'
                ? 'bg-blue-600 text-white shadow-lg'
                : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
            }`}
          >
            <List className="w-5 h-5" />
            <span>Jobs & Logs</span>
          </button>
          <button
            onClick={() => onViewChange('approvals')}
            className={`flex items-center space-x-2 px-6 py-3 rounded-lg font-medium transition-all ${
              currentView === 'approvals'
                ? 'bg-blue-600 text-white shadow-lg'
                : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
            }`}
          >
            <CheckSquare className="w-5 h-5" />
            <span>Approvals</span>
          </button>
          <button
            onClick={() => onViewChange('partners')}
            className={`flex items-center space-x-2 px-6 py-3 rounded-lg font-medium transition-all ${
              currentView === 'partners'
                ? 'bg-blue-600 text-white shadow-lg'
                : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
            }`}
          >
            <Building2 className="w-5 h-5" />
            <span>Partners</span>
          </button>
          <button
            onClick={() => onViewChange('reminders')}
            className={`flex items-center space-x-2 px-6 py-3 rounded-lg font-medium transition-all ${
              currentView === 'reminders'
                ? 'bg-blue-600 text-white shadow-lg'
                : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
            }`}
          >
            <Bell className="w-5 h-5" />
            <span>Reminders</span>
          </button>
          <button
            onClick={() => onViewChange('escalations')}
            className={`flex items-center space-x-2 px-6 py-3 rounded-lg font-medium transition-all ${
              currentView === 'escalations'
                ? 'bg-blue-600 text-white shadow-lg'
                : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
            }`}
          >
            <AlertOctagon className="w-5 h-5" />
            <span>Escalations</span>
          </button>
          <button
            onClick={() => onViewChange('sla')}
            className={`flex items-center space-x-2 px-6 py-3 rounded-lg font-medium transition-all ${
              currentView === 'sla'
                ? 'bg-blue-600 text-white shadow-lg'
                : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
            }`}
          >
            <ShieldCheck className="w-5 h-5" />
            <span>SLA Rules</span>
          </button>
          <button
            onClick={() => onViewChange('demo')}
            className={`flex items-center space-x-2 px-6 py-3 rounded-lg font-medium transition-all ${
              currentView === 'demo'
                ? 'bg-blue-600 text-white shadow-lg'
                : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
            }`}
          >
            <Zap className="w-5 h-5" />
            <span>Demo Operator</span>
          </button>
        </div>

        <div className="space-y-6">{children}</div>
      </div>
    </div>
  );
}
