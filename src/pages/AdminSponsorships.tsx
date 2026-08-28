import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { SponsorProfileCard } from '../components/sponsorship/SponsorProfileCard';
import { SponsorshipProgramCard } from '../components/sponsorship/SponsorshipProgramCard';
import { SponsorshipCommitmentCard } from '../components/sponsorship/SponsorshipCommitmentCard';
import { TriggersParticipationCard } from '../components/sponsorship/TriggersParticipationCard';
import { ConditionsAndWarrantiesPanel } from '../components/sponsorship/ConditionsAndWarrantiesPanel';
import { SponsorshipMilestoneTable } from '../components/sponsorship/SponsorshipMilestoneTable';
import { SponsorshipApprovalCard } from '../components/sponsorship/SponsorshipApprovalCard';
import { DealRoomSummary } from '../components/sponsorship/DealRoomSummary';
import { Building2, Award, FileText, X } from 'lucide-react';

export function AdminSponsorships() {
  const [sponsors, setSponsors] = useState<any[]>([]);
  const [programs, setPrograms] = useState<any[]>([]);
  const [commitments, setCommitments] = useState<any[]>([]);
  const [selectedCommitment, setSelectedCommitment] = useState<any>(null);
  const [commitmentDetails, setCommitmentDetails] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    const [sponsorsRes, programsRes, commitmentsRes] = await Promise.all([
      supabase.from('sponsors').select('*').order('sponsor_name'),
      supabase.from('sponsorship_programs').select('*, sponsors(sponsor_name)').order('program_name'),
      supabase.from('sponsorship_commitments').select('*, sponsorship_programs(program_name, sponsors(sponsor_name))').order('created_at', { ascending: false }),
    ]);

    setSponsors(sponsorsRes.data || []);
    setPrograms(programsRes.data || []);
    setCommitments(commitmentsRes.data || []);
    setLoading(false);
  };

  const fetchCommitmentDetails = async (commitmentId: string) => {
    const [commitment, terms, participation, warranties, conditions, milestones, approval, dealRoom] = await Promise.all([
      supabase.from('sponsorship_commitments').select('*, sponsorship_programs(*, sponsors(*))').eq('id', commitmentId).single(),
      supabase.from('sponsorship_terms').select('*').eq('commitment_id', commitmentId).maybeSingle(),
      supabase.from('sponsorship_participation').select('*').eq('commitment_id', commitmentId).maybeSingle(),
      supabase.from('sponsorship_warranties').select('*').eq('commitment_id', commitmentId),
      supabase.from('sponsorship_conditions').select('*').eq('commitment_id', commitmentId),
      supabase.from('sponsorship_milestones').select('*').eq('commitment_id', commitmentId).order('due_date'),
      supabase.from('sponsorship_approvals').select('*').eq('commitment_id', commitmentId).maybeSingle(),
      supabase.from('sponsorship_deal_rooms').select('*').eq('commitment_id', commitmentId).maybeSingle(),
    ]);

    setCommitmentDetails({
      commitment: commitment.data,
      terms: terms.data,
      participation: participation.data,
      warranties: warranties.data || [],
      conditions: conditions.data || [],
      milestones: milestones.data || [],
      approval: approval.data,
      dealRoom: dealRoom.data,
    });
  };

  const handleSelectCommitment = async (commitment: any) => {
    setSelectedCommitment(commitment);
    await fetchCommitmentDetails(commitment.id);
  };

  const handleApprove = async (notes: string) => {
    const apiUrl = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/approve-sponsorship-commitment`;

    const response = await fetch(apiUrl, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${import.meta.env.VITE_SUPABASE_ANON_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        commitment_id: selectedCommitment.id,
        approve: true,
        approval_notes: notes,
      }),
    });

    const result = await response.json();
    if (result.ok) {
      fetchData();
      fetchCommitmentDetails(selectedCommitment.id);
    }
  };

  const handleReject = async (notes: string) => {
    const apiUrl = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/approve-sponsorship-commitment`;

    const response = await fetch(apiUrl, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${import.meta.env.VITE_SUPABASE_ANON_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        commitment_id: selectedCommitment.id,
        approve: false,
        approval_notes: notes,
      }),
    });

    const result = await response.json();
    if (result.ok) {
      fetchData();
      fetchCommitmentDetails(selectedCommitment.id);
    }
  };

  const handleCreateDealRoom = async () => {
    const apiUrl = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/create-sponsorship-deal-room`;

    const response = await fetch(apiUrl, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${import.meta.env.VITE_SUPABASE_ANON_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        commitment_id: selectedCommitment.id,
      }),
    });

    const result = await response.json();
    if (result.ok) {
      fetchCommitmentDetails(selectedCommitment.id);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-900 flex items-center justify-center">
        <div className="text-slate-400">Loading sponsorships...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-900 py-8 px-4">
      <div className="max-w-7xl mx-auto space-y-8">
        <div>
          <h1 className="text-3xl font-bold text-white flex items-center gap-3">
            <Award className="w-8 h-8 text-blue-400" />
            Sponsorship Management
          </h1>
          <p className="text-slate-400 mt-2">
            Manage sponsors, programs, commitments, and deal rooms
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="bg-slate-800 rounded-lg border border-slate-700 p-6">
            <div className="flex items-center gap-3 mb-4">
              <Building2 className="w-5 h-5 text-blue-400" />
              <h3 className="text-lg font-semibold text-white">Sponsors</h3>
            </div>
            <p className="text-3xl font-bold text-white">{sponsors.length}</p>
          </div>

          <div className="bg-slate-800 rounded-lg border border-slate-700 p-6">
            <div className="flex items-center gap-3 mb-4">
              <Award className="w-5 h-5 text-purple-400" />
              <h3 className="text-lg font-semibold text-white">Programs</h3>
            </div>
            <p className="text-3xl font-bold text-white">{programs.length}</p>
          </div>

          <div className="bg-slate-800 rounded-lg border border-slate-700 p-6">
            <div className="flex items-center gap-3 mb-4">
              <FileText className="w-5 h-5 text-green-400" />
              <h3 className="text-lg font-semibold text-white">Commitments</h3>
            </div>
            <p className="text-3xl font-bold text-white">{commitments.length}</p>
          </div>
        </div>

        <div className="bg-slate-800 rounded-lg border border-slate-700 p-6">
          <h2 className="text-xl font-semibold text-white mb-6">Active Sponsors</h2>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {sponsors.map((sponsor) => (
              <SponsorProfileCard key={sponsor.id} sponsor={sponsor} />
            ))}
          </div>
        </div>

        <div className="bg-slate-800 rounded-lg border border-slate-700 p-6">
          <h2 className="text-xl font-semibold text-white mb-6">Active Programs</h2>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {programs.map((program) => (
              <SponsorshipProgramCard
                key={program.id}
                program={{
                  ...program,
                  sponsor_name: program.sponsors?.sponsor_name,
                }}
              />
            ))}
          </div>
        </div>

        <div className="bg-slate-800 rounded-lg border border-slate-700 p-6">
          <h2 className="text-xl font-semibold text-white mb-6">Sponsorship Commitments</h2>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {commitments.map((commitment) => (
              <SponsorshipCommitmentCard
                key={commitment.id}
                commitment={{
                  ...commitment,
                  program_name: commitment.sponsorship_programs?.program_name,
                  sponsor_name: commitment.sponsorship_programs?.sponsors?.sponsor_name,
                }}
                onClick={() => handleSelectCommitment(commitment)}
              />
            ))}
          </div>
        </div>
      </div>

      {selectedCommitment && commitmentDetails && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-slate-800 rounded-lg border border-slate-700 max-w-6xl w-full max-h-[90vh] overflow-hidden flex flex-col">
            <div className="px-6 py-4 border-b border-slate-700 flex items-center justify-between">
              <h3 className="text-lg font-semibold text-white">Commitment Details</h3>
              <button
                onClick={() => setSelectedCommitment(null)}
                className="text-slate-400 hover:text-white transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-6 space-y-6">
              <SponsorshipCommitmentCard commitment={selectedCommitment} />

              {commitmentDetails.participation && (
                <TriggersParticipationCard participation={commitmentDetails.participation} />
              )}

              {commitmentDetails.milestones && (
                <div>
                  <h4 className="text-lg font-semibold text-white mb-4">Milestones</h4>
                  <SponsorshipMilestoneTable milestones={commitmentDetails.milestones} />
                </div>
              )}

              <ConditionsAndWarrantiesPanel
                warranties={commitmentDetails.warranties}
                conditions={commitmentDetails.conditions}
              />

              {commitmentDetails.approval && (
                <SponsorshipApprovalCard
                  approval={commitmentDetails.approval}
                  commitmentId={selectedCommitment.id}
                  onApprove={handleApprove}
                  onReject={handleReject}
                  canApprove={true}
                />
              )}

              {commitmentDetails.dealRoom ? (
                <DealRoomSummary dealRoom={commitmentDetails.dealRoom} />
              ) : (
                <button
                  onClick={handleCreateDealRoom}
                  className="w-full px-4 py-3 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-colors font-medium"
                >
                  Generate Deal Room Summary
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
