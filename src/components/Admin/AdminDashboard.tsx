import { useState, useEffect } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { supabase } from '../../lib/supabase';
import { AdminLayout } from './AdminLayout';
import { AutomationCenter } from './AutomationCenter';
import { HealthCheck } from './HealthCheck';
import { FixCenter } from './FixCenter';
import JobsManager from './JobsManager';
import AutomationLogs from './AutomationLogs';
import ApprovalsQueue from './ApprovalsQueue';
import PartnersManagement from './PartnersManagement';
import { RemindersManagement } from './RemindersManagement';
import { EscalationsManagement } from './EscalationsManagement';
import { SLAManagement } from './SLAManagement';
import { DemoOperator } from './DemoOperator';
import { LoadingSpinner } from '../shared/LoadingSpinner';
import { Shield } from 'lucide-react';
import { useJobs } from '../../hooks/useJobs';

interface AdminDashboardProps {
  onBackToDashboard: () => void;
}

export function AdminDashboard({ onBackToDashboard }: AdminDashboardProps) {
  const { user } = useAuth();
  const [currentView, setCurrentView] = useState<'automation' | 'health' | 'fix-center' | 'jobs' | 'approvals' | 'partners' | 'reminders' | 'escalations' | 'sla' | 'demo'>('automation');
  const [isAdmin, setIsAdmin] = useState<boolean | null>(null);
  const { jobs, runs, loading: jobsLoading, handleJobAction, refresh: refreshJobs } = useJobs();

  useEffect(() => {
    checkAdminAccess();
  }, [user]);

  const checkAdminAccess = async () => {
    if (!user) {
      setIsAdmin(false);
      return;
    }

    const { data, error } = await supabase
      .from('users')
      .select('role')
      .eq('id', user.id)
      .maybeSingle();

    if (error || !data) {
      setIsAdmin(false);
      return;
    }

    setIsAdmin(data.role === 'admin');
  };

  if (isAdmin === null) {
    return (
      <div className="min-h-screen bg-ink flex items-center justify-center">
        <LoadingSpinner size="lg" />
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div className="min-h-screen bg-ink flex items-center justify-center">
        <div className="text-center">
          <Shield className="w-16 h-16 text-red-400 mx-auto mb-4" />
          <h1 className="text-2xl font-bold text-white mb-2">Access Denied</h1>
          <p className="text-slate-400 mb-6">You do not have admin privileges.</p>
          <button
            onClick={onBackToDashboard}
            className="px-6 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors"
          >
            Return to Dashboard
          </button>
        </div>
      </div>
    );
  }

  return (
    <AdminLayout
      currentView={currentView}
      onViewChange={setCurrentView}
      onBackToDashboard={onBackToDashboard}
    >
      {currentView === 'automation' && <AutomationCenter />}
      {currentView === 'health' && <HealthCheck />}
      {currentView === 'fix-center' && <FixCenter />}
      {currentView === 'approvals' && <ApprovalsQueue />}
      {currentView === 'partners' && <PartnersManagement />}
      {currentView === 'reminders' && <RemindersManagement />}
      {currentView === 'escalations' && <EscalationsManagement />}
      {currentView === 'sla' && <SLAManagement />}
      {currentView === 'demo' && <DemoOperator />}
      {currentView === 'jobs' && (
        <div className="space-y-6">
          {jobsLoading ? (
            <div className="flex items-center justify-center py-12">
              <LoadingSpinner size="lg" />
            </div>
          ) : (
            <>
              <JobsManager
                jobs={jobs}
                onJobAction={handleJobAction}
                onRefresh={refreshJobs}
              />
              <AutomationLogs
                runs={runs}
                onRefresh={refreshJobs}
              />
            </>
          )}
        </div>
      )}
    </AdminLayout>
  );
}
