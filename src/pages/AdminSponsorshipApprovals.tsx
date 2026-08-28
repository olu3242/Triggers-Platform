import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { SponsorshipCommitmentCard } from '../components/sponsorship/SponsorshipCommitmentCard';
import { TermSheetSummaryCard } from '../components/sponsorship/TermSheetSummaryCard';
import { ParticipationSummaryBadge } from '../components/sponsorship/ParticipationSummaryBadge';
import { CheckSquare, FileText, DollarSign } from 'lucide-react';

export function AdminSponsorshipApprovals() {
  const [pendingCommitments, setPendingCommitments] = useState<any[]>([]);
  const [pendingTermSheets, setPendingTermSheets] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchApprovals();
  }, []);

  const fetchApprovals = async () => {
    const [commitmentsRes, termSheetsRes] = await Promise.all([
      supabase
        .from('sponsorship_commitments')
        .select(`
          *,
          sponsorship_programs(program_name, sponsors(sponsor_name)),
          sponsorship_participation(*),
          sponsorship_approvals(*)
        `)
        .eq('status', 'pending')
        .order('created_at', { ascending: false }),
      supabase
        .from('sponsorship_term_sheets')
        .select(`
          *,
          sponsorship_term_sheet_approvals(*)
        `)
        .in('status', ['draft', 'pending_approval'])
        .order('created_at', { ascending: false }),
    ]);

    setPendingCommitments(commitmentsRes.data || []);
    setPendingTermSheets(termSheetsRes.data || []);
    setLoading(false);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-900 flex items-center justify-center">
        <div className="text-slate-400">Loading approvals...</div>
      </div>
    );
  }

  const totalPending = pendingCommitments.length + pendingTermSheets.length;

  return (
    <div className="min-h-screen bg-slate-900 py-8 px-4">
      <div className="max-w-7xl mx-auto space-y-8">
        <div>
          <h1 className="text-3xl font-bold text-white flex items-center gap-3">
            <CheckSquare className="w-8 h-8 text-yellow-400" />
            Sponsorship Approvals
          </h1>
          <p className="text-slate-400 mt-2">
            Review and approve pending sponsorship commitments and term sheets
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="bg-slate-800 rounded-lg border border-slate-700 p-6">
            <h3 className="text-lg font-semibold text-white mb-2">Total Pending</h3>
            <p className="text-3xl font-bold text-yellow-400">{totalPending}</p>
          </div>

          <div className="bg-slate-800 rounded-lg border border-slate-700 p-6">
            <h3 className="text-lg font-semibold text-white mb-2">Pending Commitments</h3>
            <p className="text-3xl font-bold text-white">{pendingCommitments.length}</p>
          </div>

          <div className="bg-slate-800 rounded-lg border border-slate-700 p-6">
            <h3 className="text-lg font-semibold text-white mb-2">Pending Term Sheets</h3>
            <p className="text-3xl font-bold text-white">{pendingTermSheets.length}</p>
          </div>
        </div>

        <div className="bg-slate-800 rounded-lg border border-slate-700 p-6">
          <div className="flex items-center gap-3 mb-6">
            <DollarSign className="w-6 h-6 text-blue-400" />
            <h2 className="text-xl font-semibold text-white">Pending Commitments</h2>
          </div>

          {pendingCommitments.length === 0 ? (
            <div className="text-center py-12">
              <CheckSquare className="w-16 h-16 text-slate-600 mx-auto mb-4" />
              <p className="text-slate-400">No pending commitments</p>
            </div>
          ) : (
            <div className="space-y-6">
              {pendingCommitments.map((commitment) => {
                const participation = commitment.sponsorship_participation?.[0];
                return (
                  <div key={commitment.id} className="space-y-4">
                    <SponsorshipCommitmentCard
                      commitment={{
                        ...commitment,
                        program_name: commitment.sponsorship_programs?.program_name,
                        sponsor_name: commitment.sponsorship_programs?.sponsors?.sponsor_name,
                      }}
                      onClick={() => window.location.href = '/admin/sponsorships'}
                    />
                    {participation && (
                      <ParticipationSummaryBadge
                        activationFee={participation.activation_fee}
                        successFeePercent={participation.success_fee_percent}
                        equityPercent={participation.equity_percent}
                        revenueSharePercent={participation.revenue_share_percent}
                        revenueShareCapMultiple={participation.revenue_share_cap_multiple}
                      />
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="bg-slate-800 rounded-lg border border-slate-700 p-6">
          <div className="flex items-center gap-3 mb-6">
            <FileText className="w-6 h-6 text-purple-400" />
            <h2 className="text-xl font-semibold text-white">Pending Term Sheets</h2>
          </div>

          {pendingTermSheets.length === 0 ? (
            <div className="text-center py-12">
              <FileText className="w-16 h-16 text-slate-600 mx-auto mb-4" />
              <p className="text-slate-400">No pending term sheets</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {pendingTermSheets.map((sheet) => (
                <TermSheetSummaryCard
                  key={sheet.id}
                  termSheet={sheet}
                  onClick={() => window.location.href = `/admin/term-sheets/${sheet.id}`}
                />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
