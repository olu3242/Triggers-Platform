import { CheckCircle, Clock, XCircle, AlertCircle } from 'lucide-react';

interface Milestone {
  id: string;
  milestone_title: string;
  milestone_description: string | null;
  milestone_value: number;
  currency: string;
  due_date: string | null;
  status: string;
}

interface Props {
  milestones: Milestone[];
}

const statusIcons: Record<string, any> = {
  open: Clock,
  in_review: AlertCircle,
  approved: CheckCircle,
  funded: CheckCircle,
  rejected: XCircle,
  completed: CheckCircle,
};

const statusColors: Record<string, string> = {
  open: 'text-slate-400',
  in_review: 'text-yellow-400',
  approved: 'text-blue-400',
  funded: 'text-green-400',
  rejected: 'text-red-400',
  completed: 'text-green-400',
};

export function SponsorshipMilestoneTable({ milestones }: Props) {
  if (milestones.length === 0) {
    return (
      <div className="bg-slate-900 rounded-lg border border-slate-700 p-8 text-center">
        <Clock className="w-12 h-12 text-slate-600 mx-auto mb-4" />
        <p className="text-slate-400">No milestones defined yet</p>
      </div>
    );
  }

  return (
    <div className="bg-slate-900 rounded-lg border border-slate-700 overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full">
          <thead className="bg-slate-800">
            <tr>
              <th className="text-left px-6 py-3 text-sm font-semibold text-slate-300">Milestone</th>
              <th className="text-left px-6 py-3 text-sm font-semibold text-slate-300">Value</th>
              <th className="text-left px-6 py-3 text-sm font-semibold text-slate-300">Due Date</th>
              <th className="text-left px-6 py-3 text-sm font-semibold text-slate-300">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-700">
            {milestones.map((milestone) => {
              const StatusIcon = statusIcons[milestone.status] || Clock;
              return (
                <tr key={milestone.id} className="hover:bg-slate-800/50">
                  <td className="px-6 py-4">
                    <p className="text-white font-medium">{milestone.milestone_title}</p>
                    {milestone.milestone_description && (
                      <p className="text-sm text-slate-400 mt-1">{milestone.milestone_description}</p>
                    )}
                  </td>
                  <td className="px-6 py-4 text-white">
                    ${milestone.milestone_value.toLocaleString()} {milestone.currency}
                  </td>
                  <td className="px-6 py-4 text-slate-400">
                    {milestone.due_date ? new Date(milestone.due_date).toLocaleDateString() : 'Not set'}
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-2">
                      <StatusIcon className={`w-4 h-4 ${statusColors[milestone.status] || 'text-slate-400'}`} />
                      <span className={`text-sm font-medium ${statusColors[milestone.status] || 'text-slate-400'}`}>
                        {milestone.status}
                      </span>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
