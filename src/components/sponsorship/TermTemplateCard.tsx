import { FileText, Check } from 'lucide-react';

interface TermTemplate {
  id: string;
  template_key: string;
  template_name: string;
  sponsor_class: string;
  default_term_length_months: number;
  default_success_fee_percent: number;
  default_equity_percent: number;
  default_revenue_share_percent: number;
  default_revenue_share_cap_multiple: number;
  exclusivity_default: string;
  active: boolean;
}

interface Props {
  template: TermTemplate;
  selected?: boolean;
  onClick?: () => void;
}

const classColors: Record<string, string> = {
  funding: 'border-green-500',
  strategic: 'border-blue-500',
  enablement: 'border-purple-500',
  venture_build: 'border-orange-500',
};

export function TermTemplateCard({ template, selected, onClick }: Props) {
  return (
    <div
      onClick={onClick}
      className={`bg-slate-800 rounded-lg border-2 p-4 ${
        selected
          ? classColors[template.sponsor_class] || 'border-blue-500'
          : 'border-slate-700'
      } ${onClick ? 'cursor-pointer hover:border-blue-400 transition-colors' : ''} relative`}
    >
      {selected && (
        <div className="absolute top-2 right-2 w-6 h-6 bg-blue-500 rounded-full flex items-center justify-center">
          <Check className="w-4 h-4 text-white" />
        </div>
      )}

      <div className="flex items-center gap-3 mb-3">
        <FileText className="w-5 h-5 text-blue-400" />
        <h3 className="text-white font-semibold">{template.template_name}</h3>
      </div>

      <div className="space-y-2 text-sm">
        <div className="flex justify-between text-slate-400">
          <span>Term:</span>
          <span className="text-white">{template.default_term_length_months} months</span>
        </div>
        <div className="flex justify-between text-slate-400">
          <span>Success Fee:</span>
          <span className="text-white">{template.default_success_fee_percent}%</span>
        </div>
        {template.default_equity_percent > 0 && (
          <div className="flex justify-between text-slate-400">
            <span>Equity:</span>
            <span className="text-white">{template.default_equity_percent}%</span>
          </div>
        )}
        {template.default_revenue_share_percent > 0 && (
          <div className="flex justify-between text-slate-400">
            <span>Revenue Share:</span>
            <span className="text-white">
              {template.default_revenue_share_percent}%
              {template.default_revenue_share_cap_multiple > 0 &&
                ` (${template.default_revenue_share_cap_multiple}x cap)`
              }
            </span>
          </div>
        )}
        <div className="flex justify-between text-slate-400">
          <span>Exclusivity:</span>
          <span className="text-white capitalize">{template.exclusivity_default?.replace('_', ' ')}</span>
        </div>
      </div>
    </div>
  );
}
