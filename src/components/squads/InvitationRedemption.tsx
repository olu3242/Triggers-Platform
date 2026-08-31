import { useState } from 'react';
import { Mail } from 'lucide-react';
import { redeemGrowthInvitation } from '../../services/growthEngines';

export function InvitationRedemption({ token, onDone }: { token: string; onDone: () => void }) {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  async function accept() {
    setBusy(true);
    try {
      await redeemGrowthInvitation(token);
      setMessage('Invitation accepted. Your squad membership is active.');
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Invitation is invalid or unavailable.');
    } finally { setBusy(false); }
  }
  return (
    <main className="min-h-screen bg-ink flex items-center justify-center p-6"><section className="max-w-lg w-full bg-charcoal border border-steel p-8" aria-labelledby="invitation-title">
      <Mail className="w-8 h-8 text-fire mb-4" /><h1 id="invitation-title" className="text-2xl text-bone font-bold">Squad invitation</h1>
      <p className="text-mist mt-3">Accept only if you recognize the sender. This invitation is account-bound and cannot grant an administrative role.</p>
      {message ? <p role="status" className="mt-4 text-bone">{message}</p> : null}
      <div className="flex gap-3 mt-6"><button type="button" onClick={accept} disabled={busy || Boolean(message)} className="px-5 py-3 bg-fire text-ink font-bold disabled:opacity-50">{busy ? 'Accepting…' : 'Accept invitation'}</button><button type="button" onClick={onDone} className="px-5 py-3 border border-steel text-bone">Go to dashboard</button></div>
    </section></main>
  );
}
