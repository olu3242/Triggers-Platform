import { Inbox } from 'lucide-react';
import OpportunityResponseButtons from './OpportunityResponseButtons';

interface OpportunityInboxListProps {
  opportunities: any[];
  userId: string;
  onRefresh?: () => void;
}

export default function OpportunityInboxList({
  opportunities,
  userId,
  onRefresh,
}: OpportunityInboxListProps) {
  return (
    <div className="rounded-xl border border-slate-700/50 bg-slate-900/50 p-6">
      <div className="flex items-center gap-3 mb-4">
        <Inbox className="w-6 h-6 text-blue-400" />
        <h3 className="text-lg font-semibold text-white">Opportunity Inbox</h3>
      </div>

      <div className="space-y-4">
        {opportunities.length === 0 ? (
          <div className="rounded-lg bg-slate-950/50 border border-slate-800/50 p-8 text-center">
            <Inbox className="w-12 h-12 text-slate-600 mx-auto mb-3" />
            <p className="text-sm text-slate-400">No matched opportunities yet</p>
          </div>
        ) : (
          opportunities.map((item) => (
            <div
              key={item.id}
              className="rounded-lg border border-slate-800/50 bg-slate-950/50 p-4"
            >
              <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                <div className="flex-1">
                  <h4 className="font-medium text-white mb-2">
                    Trigger Opportunity
                  </h4>
                  <div className="space-y-1 text-sm">
                    <p className="text-slate-400">
                      <span className="text-slate-500">Routing Type:</span>{' '}
                      <span className="capitalize">
                        {item.routing_request?.routing_type || '—'}
                      </span>
                    </p>
                    <p className="text-slate-400">
                      <span className="text-slate-500">Match Score:</span>{' '}
                      <span className="rounded bg-blue-500/10 px-2 py-0.5 text-xs font-medium text-blue-300">
                        {item.match_score || 0}
                      </span>
                    </p>
                    {item.match_reason && (
                      <p className="text-slate-300 mt-2">{item.match_reason}</p>
                    )}
                  </div>
                </div>

                {item.partner_response === 'waiting' && (
                  <div className="lg:ml-4">
                    <OpportunityResponseButtons
                      routingMatchId={item.id}
                      userId={userId}
                      onDone={onRefresh}
                    />
                  </div>
                )}

                {item.partner_response !== 'waiting' && (
                  <div className="lg:ml-4">
                    <span className="rounded-full bg-slate-800/50 px-3 py-1.5 text-xs text-slate-300 border border-slate-700/30">
                      Response: {item.partner_response}
                    </span>
                  </div>
                )}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
