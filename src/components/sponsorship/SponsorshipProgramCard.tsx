import { Award, DollarSign, CheckCircle } from 'lucide-react';

interface SponsorshipProgram {
  id: string;
  program_name: string;
  description: string | null;
  sponsorship_class: string;
  total_commitment: number;
  currency: string;
  status: string;
  sponsor_name?: string;
}

interface Props {
  program: SponsorshipProgram;
  onClick?: () => void;
}

const classLabels: Record<string, string> = {
  funding: 'Funding',
  strategic: 'Strategic',
  enablement: 'Enablement',
  venture_build: 'Venture Build',
};

const classColors: Record<string, string> = {
  funding: 'bg-green-500/20 text-green-300',
  strategic: 'bg-blue-500/20 text-blue-300',
  enablement: 'bg-purple-500/20 text-purple-300',
  venture_build: 'bg-orange-500/20 text-orange-300',
};

export function SponsorshipProgramCard({ program, onClick }: Props) {
  return (
    <div
      onClick={onClick}
      className={`bg-slate-800 rounded-lg border border-slate-700 p-6 ${onClick ? 'cursor-pointer hover:border-blue-500 transition-colors' : ''}`}
    >
      <div className="flex items-start justify-between mb-4">
        <div className="flex-1">
          <div className="flex items-center gap-3 mb-2">
            <Award className="w-6 h-6 text-blue-400" />
            <h3 className="text-lg font-semibold text-white">{program.program_name}</h3>
          </div>
          {program.sponsor_name && (
            <p className="text-sm text-slate-400 mb-2">by {program.sponsor_name}</p>
          )}
        </div>
        <span className={`px-3 py-1 rounded text-xs font-medium ${classColors[program.sponsorship_class] || 'bg-slate-600 text-slate-300'}`}>
          {classLabels[program.sponsorship_class] || program.sponsorship_class}
        </span>
      </div>

      {program.description && (
        <p className="text-slate-300 text-sm mb-4">{program.description}</p>
      )}

      <div className="flex items-center justify-between pt-4 border-t border-slate-700">
        <div className="flex items-center gap-2">
          <DollarSign className="w-5 h-5 text-green-400" />
          <span className="text-white font-semibold">
            {program.total_commitment.toLocaleString()} {program.currency}
          </span>
        </div>
        {program.status === 'active' && (
          <div className="flex items-center gap-2 text-green-400">
            <CheckCircle className="w-4 h-4" />
            <span className="text-sm font-medium">Active</span>
          </div>
        )}
      </div>
    </div>
  );
}
