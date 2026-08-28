import { useState } from 'react';
import { Check, X, Clock } from 'lucide-react';

interface OpportunityResponseButtonsProps {
  routingMatchId: string;
  userId: string;
  onDone?: () => void;
}

export default function OpportunityResponseButtons({
  routingMatchId,
  userId,
  onDone,
}: OpportunityResponseButtonsProps) {
  const [loading, setLoading] = useState<string | null>(null);

  async function respond(partnerResponse: string) {
    try {
      setLoading(partnerResponse);

      const res = await fetch(
        `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/partner-respond-opportunity`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${import.meta.env.VITE_SUPABASE_ANON_KEY}`,
          },
          body: JSON.stringify({
            routing_match_id: routingMatchId,
            partner_response: partnerResponse,
            user_id: userId,
            partner_response_notes: '',
          }),
        }
      );

      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || 'Response failed');

      onDone?.();
    } catch (error) {
      alert(error instanceof Error ? error.message : 'Response failed.');
    } finally {
      setLoading(null);
    }
  }

  return (
    <div className="flex flex-wrap gap-2">
      <button
        onClick={() => respond('interested')}
        disabled={loading !== null}
        className="flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-700 disabled:opacity-60 transition-colors"
      >
        <Check className="w-4 h-4" />
        {loading === 'interested' ? 'Saving...' : 'Interested'}
      </button>

      <button
        onClick={() => respond('declined')}
        disabled={loading !== null}
        className="flex items-center gap-2 rounded-lg border border-rose-500/30 bg-rose-500/10 px-4 py-2 text-sm font-medium text-rose-300 hover:bg-rose-500/20 disabled:opacity-60 transition-colors"
      >
        <X className="w-4 h-4" />
        {loading === 'declined' ? 'Saving...' : 'Decline'}
      </button>

      <button
        onClick={() => respond('request_follow_up')}
        disabled={loading !== null}
        className="flex items-center gap-2 rounded-lg border border-amber-500/30 bg-amber-500/10 px-4 py-2 text-sm font-medium text-amber-300 hover:bg-amber-500/20 disabled:opacity-60 transition-colors"
      >
        <Clock className="w-4 h-4" />
        {loading === 'request_follow_up' ? 'Saving...' : 'Request Follow-up'}
      </button>
    </div>
  );
}
