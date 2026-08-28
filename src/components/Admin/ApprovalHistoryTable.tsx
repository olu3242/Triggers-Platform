import StatusBadge from './StatusBadge';

interface ApprovalHistoryTableProps {
  rows: any[];
}

export default function ApprovalHistoryTable({ rows }: ApprovalHistoryTableProps) {
  if (rows.length === 0) {
    return null;
  }

  return (
    <div className="overflow-hidden rounded-xl border border-slate-700/50 bg-slate-900/50">
      <div className="p-6">
        <h3 className="text-lg font-semibold text-white mb-4">Approval History</h3>

        <div className="overflow-x-auto">
          <table className="min-w-full text-left text-sm">
            <thead className="border-b border-slate-700/50">
              <tr>
                <th className="pb-3 pr-4 font-medium text-slate-400">Type</th>
                <th className="pb-3 pr-4 font-medium text-slate-400">Entity</th>
                <th className="pb-3 pr-4 font-medium text-slate-400">Status</th>
                <th className="pb-3 pr-4 font-medium text-slate-400">Requested</th>
                <th className="pb-3 font-medium text-slate-400">Reviewed</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/50">
              {rows.map((row) => (
                <tr key={row.id} className="group hover:bg-slate-800/20">
                  <td className="py-3 pr-4 text-slate-200 capitalize">
                    {row.approval_type.replace(/_/g, ' ')}
                  </td>
                  <td className="py-3 pr-4 text-slate-200 capitalize">{row.entity_type}</td>
                  <td className="py-3 pr-4">
                    <StatusBadge status={row.status} />
                  </td>
                  <td className="py-3 pr-4 text-slate-400">
                    {row.created_at ? new Date(row.created_at).toLocaleDateString() : '—'}
                  </td>
                  <td className="py-3 text-slate-400">
                    {row.reviewed_at ? new Date(row.reviewed_at).toLocaleDateString() : '—'}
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
