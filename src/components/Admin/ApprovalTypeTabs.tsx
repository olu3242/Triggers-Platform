const tabs = [
  { key: 'all', label: 'All' },
  { key: 'trigger_activation', label: 'Trigger Activation' },
  { key: 'stage_transition', label: 'Stage Transition' },
  { key: 'funding_readiness', label: 'Funding Readiness' },
  { key: 'governance_readiness', label: 'Governance Readiness' },
  { key: 'squad_completion', label: 'Squad Completion' },
  { key: 'partner_routing', label: 'Partner Routing' },
  { key: 'admin_fix', label: 'Admin Fixes' },
];

interface ApprovalTypeTabsProps {
  active: string;
  onChange: (value: string) => void;
}

export default function ApprovalTypeTabs({ active, onChange }: ApprovalTypeTabsProps) {
  return (
    <div className="flex flex-wrap gap-2">
      {tabs.map((tab) => (
        <button
          key={tab.key}
          type="button"
          onClick={() => onChange(tab.key)}
          className={`rounded-lg px-4 py-2 text-sm font-medium transition-colors ${
            active === tab.key
              ? 'bg-blue-600 text-white'
              : 'bg-slate-800/50 text-slate-300 hover:bg-slate-700/50 border border-slate-700/50'
          }`}
        >
          {tab.label}
        </button>
      ))}
    </div>
  );
}
