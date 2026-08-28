import StatusBadge from './StatusBadge';

interface RoutingMatchesTableProps {
  matches: any[];
  partners: any[];
}

export default function RoutingMatchesTable({ matches, partners }: RoutingMatchesTableProps) {
  const getPartnerName = (partnerId: string) => {
    const partner = partners.find((p) => p.id === partnerId);
    return partner?.name || 'Unknown Partner';
  };

  if (matches.length === 0) {
    return (
      <div className="rounded-xl border border-slate-700/50 bg-slate-900/50 p-8 text-center">
        <p className="text-slate-400">No routing matches found</p>
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-xl border border-slate-700/50 bg-slate-900/50">
      <div className="p-6">
        <h3 className="text-lg font-semibold text-white mb-4">Routing Matches</h3>

        <div className="overflow-x-auto">
          <table className="min-w-full text-left text-sm">
            <thead className="border-b border-slate-700/50">
              <tr>
                <th className="pb-3 pr-4 font-medium text-slate-400">Partner</th>
                <th className="pb-3 pr-4 font-medium text-slate-400">Score</th>
                <th className="pb-3 pr-4 font-medium text-slate-400">Reason</th>
                <th className="pb-3 pr-4 font-medium text-slate-400">Response</th>
                <th className="pb-3 font-medium text-slate-400">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/50">
              {matches.map((match) => (
                <tr key={match.id} className="group hover:bg-slate-800/20">
                  <td className="py-3 pr-4 text-slate-200">{getPartnerName(match.partner_id)}</td>
                  <td className="py-3 pr-4">
                    <span className="rounded bg-blue-500/10 px-2 py-1 text-xs font-medium text-blue-300">
                      {match.match_score}
                    </span>
                  </td>
                  <td className="py-3 pr-4 text-slate-400 max-w-xs truncate">
                    {match.match_reason || '—'}
                  </td>
                  <td className="py-3 pr-4">
                    <StatusBadge status={match.partner_response || 'waiting'} />
                  </td>
                  <td className="py-3">
                    <StatusBadge status={match.outcome_status || match.status || 'pending'} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
