import { useState } from 'react';
import { Shield, AlertCircle } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useApprovals } from '../../hooks/useApprovals';
import ApprovalTypeTabs from './ApprovalTypeTabs';
import ApprovalRequestCard from './ApprovalRequestCard';
import ApprovalHistoryTable from './ApprovalHistoryTable';
import { LoadingSpinner } from '../shared/LoadingSpinner';

export default function ApprovalsQueue() {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState('all');
  const { pendingRequests, historyRequests, checksMap, loading, error, approveRequest } =
    useApprovals(activeTab);

  const handleApprove = async (requestId: string, approve: boolean, notes?: string) => {
    if (!user) return;

    const request = pendingRequests.find((r) => r.id === requestId);
    if (!request) return;

    await approveRequest(requestId, request.approval_type, user.id, approve, notes);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <LoadingSpinner size="lg" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-xl border border-rose-500/20 bg-rose-500/10 p-6">
        <div className="flex items-center gap-3">
          <AlertCircle className="w-5 h-5 text-rose-400" />
          <p className="text-rose-300">{error}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-slate-700/50 bg-slate-900/50 p-6">
        <div className="flex items-center gap-3">
          <Shield className="w-8 h-8 text-blue-400" />
          <div>
            <h1 className="text-2xl font-bold text-white">Approvals Queue</h1>
            <p className="text-sm text-slate-400 mt-1">
              Review validation results, approve execution, and track approval history
            </p>
          </div>
        </div>
      </div>

      <ApprovalTypeTabs active={activeTab} onChange={setActiveTab} />

      <div className="space-y-4">
        {pendingRequests.length === 0 ? (
          <div className="rounded-xl border border-slate-700/50 bg-slate-900/50 p-8 text-center">
            <Shield className="w-12 h-12 text-slate-600 mx-auto mb-3" />
            <p className="text-slate-400">No pending approvals in this category</p>
          </div>
        ) : (
          pendingRequests.map((request) => (
            <ApprovalRequestCard
              key={request.id}
              request={request}
              checks={checksMap[request.id] || []}
              onApprove={handleApprove}
            />
          ))
        )}
      </div>

      <ApprovalHistoryTable rows={historyRequests} />
    </div>
  );
}
