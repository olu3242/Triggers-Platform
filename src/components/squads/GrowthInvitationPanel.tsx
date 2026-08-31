import { useState } from 'react';
import { Check, Copy, Mail } from 'lucide-react';
import { appUrl } from '../../lib/domains';
import { createGrowthInvitation } from '../../services/growthEngines';

export function GrowthInvitationPanel({ triggerId }: { triggerId: string }) {
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<'member' | 'contributor'>('member');
  const [link, setLink] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');

  async function createInvitation() {
    setBusy(true);
    setMessage('');
    try {
      const result = await createGrowthInvitation({ triggerId, recipientEmail: email, role });
      if (!result.token) throw new Error('This request was already processed. Create a new invitation if the original link is unavailable.');
      setLink(appUrl(`/signup?invite=${encodeURIComponent(result.token)}`));
      setMessage('Secure invitation created. The token is shown only in this link.');
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Unable to create invitation.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="bg-slate-900/50 rounded-xl border border-slate-700/50 p-6" aria-labelledby="secure-invite-title">
      <div className="flex items-center gap-3 mb-4"><Mail className="w-5 h-5 text-fire" /><h2 id="secure-invite-title" className="text-lg font-semibold text-white">Secure squad invitation</h2></div>
      <div className="grid gap-3 md:grid-cols-[1fr_12rem_auto]">
        <label className="sr-only" htmlFor="growth-invite-email">Recipient email</label>
        <input id="growth-invite-email" type="email" required value={email} onChange={(event) => setEmail(event.target.value)} placeholder="builder@example.com" className="px-4 py-3 bg-ink border border-steel text-bone" />
        <label className="sr-only" htmlFor="growth-invite-role">Invitation role</label>
        <select id="growth-invite-role" value={role} onChange={(event) => setRole(event.target.value as typeof role)} className="px-4 py-3 bg-ink border border-steel text-bone"><option value="member">Member</option><option value="contributor">Contributor</option></select>
        <button type="button" disabled={busy || !email} onClick={createInvitation} className="px-5 py-3 bg-fire text-ink font-bold disabled:opacity-50">{busy ? 'Creating…' : 'Create link'}</button>
      </div>
      {link ? <div className="mt-4 flex gap-2"><input aria-label="Secure invitation link" readOnly value={link} className="min-w-0 flex-1 px-4 py-3 bg-ink border border-steel text-bone font-mono text-sm" /><button type="button" aria-label="Copy secure invitation link" onClick={() => void navigator.clipboard.writeText(link)} className="px-4 border border-steel text-bone"><Copy className="w-4 h-4" /></button></div> : null}
      {message ? <p role="status" className="mt-3 text-sm text-mist flex items-center gap-2">{link ? <Check className="w-4 h-4" /> : null}{message}</p> : null}
    </section>
  );
}
