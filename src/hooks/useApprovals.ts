import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';

interface ApprovalRequest {
  id: string;
  entity_type: string;
  entity_id: string;
  approval_type: string;
  status: string;
  requested_by?: string;
  reviewed_by?: string;
  validation_summary: any;
  approval_notes?: string;
  created_at: string;
  reviewed_at?: string;
}

interface ApprovalCheck {
  id: string;
  approval_request_id: string;
  check_key: string;
  check_status: string;
  message: string;
  created_at: string;
}

export function useApprovals(approvalType?: string) {
  const [requests, setRequests] = useState<ApprovalRequest[]>([]);
  const [checksMap, setChecksMap] = useState<Record<string, ApprovalCheck[]>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadApprovals = async () => {
    try {
      setLoading(true);
      setError(null);

      let query = supabase
        .from('approval_requests')
        .select('*')
        .order('created_at', { ascending: false });

      if (approvalType && approvalType !== 'all') {
        query = query.eq('approval_type', approvalType);
      }

      const { data: requestData, error: requestError } = await query;

      if (requestError) throw requestError;

      const requestsList = requestData || [];
      setRequests(requestsList);

      if (requestsList.length > 0) {
        const requestIds = requestsList.map((r) => r.id);
        const { data: checks, error: checksError } = await supabase
          .from('approval_request_checks')
          .select('*')
          .in('approval_request_id', requestIds)
          .order('created_at', { ascending: true });

        if (checksError) throw checksError;

        const grouped: Record<string, ApprovalCheck[]> = {};
        for (const check of checks || []) {
          if (!grouped[check.approval_request_id]) {
            grouped[check.approval_request_id] = [];
          }
          grouped[check.approval_request_id].push(check);
        }

        setChecksMap(grouped);
      } else {
        setChecksMap({});
      }
    } catch (err) {
      console.error('Error loading approvals:', err);
      setError(err instanceof Error ? err.message : 'Failed to load approvals');
    } finally {
      setLoading(false);
    }
  };

  const approveRequest = async (
    approvalRequestId: string,
    approvalType: string,
    userId: string,
    approve: boolean,
    notes?: string
  ) => {
    try {
      const endpoint =
        approvalType === 'funding_readiness'
          ? 'approve-funding-readiness'
          : approvalType === 'stage_transition'
          ? 'approve-stage-transition'
          : approvalType === 'partner_routing'
          ? 'approve-partner-routing'
          : approvalType === 'partner_onboarding'
          ? 'approve-partner-onboarding'
          : null;

      if (!endpoint) {
        throw new Error(`No approval handler configured for ${approvalType}`);
      }

      const response = await fetch(
        `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/${endpoint}`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${import.meta.env.VITE_SUPABASE_ANON_KEY}`,
          },
          body: JSON.stringify({
            approval_request_id: approvalRequestId,
            reviewed_by: userId,
            approval_notes: notes || '',
            approve,
          }),
        }
      );

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Approval action failed');
      }

      await loadApprovals();
    } catch (err) {
      console.error('Error approving request:', err);
      throw err;
    }
  };

  useEffect(() => {
    loadApprovals();

    const channel = supabase
      .channel('approvals-updates')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'approval_requests',
        },
        () => {
          loadApprovals();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [approvalType]);

  const pendingRequests = requests.filter((r) =>
    ['pending', 'validated'].includes(r.status)
  );
  const historyRequests = requests.filter((r) =>
    ['approved', 'rejected', 'executed'].includes(r.status)
  );

  return {
    requests,
    pendingRequests,
    historyRequests,
    checksMap,
    loading,
    error,
    approveRequest,
    refresh: loadApprovals,
  };
}
