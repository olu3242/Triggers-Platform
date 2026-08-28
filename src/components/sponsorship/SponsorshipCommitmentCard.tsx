import { FileText, DollarSign, Calendar, AlertCircle } from 'lucide-react';

interface SponsorshipCommitment {
  id: string;
  title: string;
  commitment_type: string;
  commitment_value: number;
  currency: string;
  status: string;
  start_date: string | null;
  end_date: string | null;
  program_name?: string;
  sponsor_name?: string;
}

interface Props {
  commitment: SponsorshipCommitment;
  onClick?: () => void;
}

const statusColors: Record<string, string> = {
  pending: 'bg-yellow-500/20 text-yellow-300',
  approved: 'bg-blue-500/20 text-blue-300',
  active: 'bg-green-500/20 text-green-300',
  paused: 'bg-orange-500/20 text-orange-300',
  completed: 'bg-slate-600 text-slate-300',
  terminated: 'bg-red-500/20 text-red-300',
};

const typeLabels: Record<string, string> = {
  cash: 'Cash',
  grant: 'Grant',
  pilot_support: 'Pilot Support',
  cloud_credits: 'Cloud Credits',
  distribution_support: 'Distribution Support',
  advisory_support: 'Advisory Support',
  venture_build_support: 'Venture Build Support',
};

export function SponsorshipCommitmentCard({ commitment, onClick }: Props) {
  return (
    <div
      onClick={onClick}
      className={`bg-slate-800 rounded-lg border border-slate-700 p-6 ${onClick ? 'cursor-pointer hover:border-blue-500 transition-colors' : ''}`}
    >
      <div className="flex items-start justify-between mb-4">
        <div className="flex-1">
          <div className="flex items-center gap-3 mb-2">
            <FileText className="w-5 h-5 text-blue-400" />
            <h3 className="text-lg font-semibold text-white">{commitment.title}</h3>
          </div>
          {commitment.program_name && (
            <p className="text-sm text-slate-400">
              {commitment.program_name}
              {commitment.sponsor_name && ` · ${commitment.sponsor_name}`}
            </p>
          )}
        </div>
        <span className={`px-3 py-1 rounded text-xs font-medium ${statusColors[commitment.status] || 'bg-slate-600 text-slate-300'}`}>
          {commitment.status}
        </span>
      </div>

      <div className="space-y-3">
        <div className="flex items-center gap-2 text-slate-300">
          <AlertCircle className="w-4 h-4 text-slate-500" />
          <span className="text-sm">
            {typeLabels[commitment.commitment_type] || commitment.commitment_type}
          </span>
        </div>

        <div className="flex items-center gap-2">
          <DollarSign className="w-5 h-5 text-green-400" />
          <span className="text-white font-semibold">
            {commitment.commitment_value.toLocaleString()} {commitment.currency}
          </span>
        </div>

        {(commitment.start_date || commitment.end_date) && (
          <div className="flex items-center gap-2 text-sm text-slate-400">
            <Calendar className="w-4 h-4" />
            <span>
              {commitment.start_date && new Date(commitment.start_date).toLocaleDateString()}
              {commitment.start_date && commitment.end_date && ' - '}
              {commitment.end_date && new Date(commitment.end_date).toLocaleDateString()}
            </span>
          </div>
        )}
      </div>
    </div>
  );
}
