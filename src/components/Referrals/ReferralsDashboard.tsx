import { useState } from 'react';
import { useReferrals } from '../../hooks/useReferrals';
import { Users, Copy, Check, Award, Share2, Mail, X } from 'lucide-react';
import { LoadingSpinner } from '../shared/LoadingSpinner';
import { supabase } from '../../lib/supabase';

export function ReferralsDashboard() {
  const {
    referrals,
    loading,
    referralLink,
    totalReferrals,
    rewardedReferrals,
    tokensEarned,
  } = useReferrals();

  const [copied, setCopied] = useState(false);
  const [showEmailModal, setShowEmailModal] = useState(false);
  const [emailAddresses, setEmailAddresses] = useState('');
  const [personalMessage, setPersonalMessage] = useState('');
  const [sendingEmails, setSendingEmails] = useState(false);
  const [emailError, setEmailError] = useState('');
  const [emailSuccess, setEmailSuccess] = useState(false);

  async function copyReferralLink() {
    try {
      await navigator.clipboard.writeText(referralLink);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (error) {
      console.error('Failed to copy:', error);
    }
  }

  async function sendReferralEmails() {
    setEmailError('');
    setEmailSuccess(false);
    setSendingEmails(true);

    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('You must be logged in');

      const emails = emailAddresses
        .split(/[,\n]/)
        .map(email => email.trim())
        .filter(email => email.length > 0);

      if (emails.length === 0) {
        throw new Error('Please enter at least one email address');
      }

      const invalidEmails = emails.filter(email => !email.match(/^[^\s@]+@[^\s@]+\.[^\s@]+$/));
      if (invalidEmails.length > 0) {
        throw new Error(`Invalid email addresses: ${invalidEmails.join(', ')}`);
      }

      const { data: profile } = await supabase
        .from('profiles')
        .select('full_name, email')
        .eq('id', user.id)
        .single();

      const { error: sendError } = await supabase.functions.invoke('send-referral-invites', {
        body: {
          emails,
          referralLink,
          personalMessage: personalMessage.trim(),
          senderName: profile?.full_name || 'A TRIGGERS member'
        }
      });

      if (sendError) throw sendError;

      setEmailSuccess(true);
      setEmailAddresses('');
      setPersonalMessage('');

      setTimeout(() => {
        setShowEmailModal(false);
        setEmailSuccess(false);
      }, 2000);
    } catch (err: any) {
      setEmailError(err.message || 'Failed to send invitation emails');
    } finally {
      setSendingEmails(false);
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <LoadingSpinner size="lg" />
      </div>
    );
  }

  return (
    <>
      {showEmailModal && (
        <div className="fixed inset-0 bg-ink bg-opacity-90 flex items-center justify-center z-50 p-4">
          <div className="bg-charcoal border border-steel max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <div className="p-6">
              <div className="flex items-center justify-between mb-6">
                <div className="flex items-center space-x-2">
                  <Mail className="h-6 w-6 text-fire" />
                  <h2 className="text-2xl font-barlow-condensed font-bold text-bone uppercase">
                    Send Referral Invitations
                  </h2>
                </div>
                <button
                  onClick={() => setShowEmailModal(false)}
                  className="text-mist hover:text-bone transition-colors"
                >
                  <X className="h-6 w-6" />
                </button>
              </div>

              {emailError && (
                <div className="bg-fire bg-opacity-10 border border-fire text-ember px-4 py-3 mb-4">
                  {emailError}
                </div>
              )}

              {emailSuccess && (
                <div className="bg-spark bg-opacity-10 border border-spark text-spark px-4 py-3 mb-4">
                  Invitations sent successfully!
                </div>
              )}

              <div className="space-y-6">
                <div>
                  <label className="block text-sm font-barlow-condensed font-medium text-dim mb-2 uppercase tracking-wider">
                    Email Addresses
                  </label>
                  <p className="text-xs text-mist mb-2 font-barlow">
                    Enter email addresses separated by commas or new lines
                  </p>
                  <textarea
                    value={emailAddresses}
                    onChange={(e) => setEmailAddresses(e.target.value)}
                    rows={4}
                    placeholder="john@example.com, jane@example.com"
                    className="w-full px-4 py-3 bg-steel border border-graphite text-bone placeholder-ash focus:border-fire focus:outline-none transition-colors font-barlow"
                  />
                </div>

                <div>
                  <label className="block text-sm font-barlow-condensed font-medium text-dim mb-2 uppercase tracking-wider">
                    Personal Message (Optional)
                  </label>
                  <p className="text-xs text-mist mb-2 font-barlow">
                    Add a personal touch to your invitation
                  </p>
                  <textarea
                    value={personalMessage}
                    onChange={(e) => setPersonalMessage(e.target.value)}
                    rows={3}
                    placeholder="I think you'd be great for TRIGGERS..."
                    maxLength={500}
                    className="w-full px-4 py-3 bg-steel border border-graphite text-bone placeholder-ash focus:border-fire focus:outline-none transition-colors font-barlow"
                  />
                  <p className="text-xs text-ash mt-1 text-right font-barlow">
                    {personalMessage.length}/500
                  </p>
                </div>

                <div className="bg-steel p-4 rounded">
                  <h3 className="text-sm font-barlow-condensed font-bold text-bone uppercase mb-2">
                    Email Preview
                  </h3>
                  <div className="text-sm text-mist font-barlow space-y-2">
                    <p>Your recipients will receive an email with:</p>
                    <ul className="list-disc list-inside space-y-1 ml-2">
                      <li>Your personal message (if provided)</li>
                      <li>An introduction to TRIGGERS</li>
                      <li>Your unique referral link</li>
                      <li>Information about the platform</li>
                    </ul>
                  </div>
                </div>

                <div className="flex space-x-3">
                  <button
                    onClick={() => setShowEmailModal(false)}
                    className="flex-1 px-6 py-3 bg-steel text-bone border border-graphite font-barlow-condensed font-bold uppercase tracking-wider hover:bg-graphite transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={sendReferralEmails}
                    disabled={sendingEmails || emailSuccess}
                    className="flex-1 px-6 py-3 bg-fire text-ink font-barlow-condensed font-bold uppercase tracking-wider hover:bg-ember transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center space-x-2"
                  >
                    {sendingEmails ? (
                      <>
                        <div className="h-4 w-4 animate-spin border-2 border-ink border-t-transparent rounded-full"></div>
                        <span>Sending...</span>
                      </>
                    ) : emailSuccess ? (
                      <>
                        <Check className="h-4 w-4" />
                        <span>Sent!</span>
                      </>
                    ) : (
                      <>
                        <Mail className="h-4 w-4" />
                        <span>Send Invitations</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-barlow-condensed font-bold text-bone uppercase tracking-wider">
            Referral Program
          </h1>
          <p className="text-dim mt-2 font-barlow">
            Invite builders and earn 50 tokens for each successful referral
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-steel p-6 rounded-lg">
          <div className="flex items-center space-x-3 mb-2">
            <Users className="h-5 w-5 text-fire" />
            <h3 className="text-sm font-barlow-condensed uppercase tracking-wider text-dim">
              Total Referrals
            </h3>
          </div>
          <p className="text-3xl font-barlow-condensed font-bold text-bone">
            {totalReferrals}
          </p>
        </div>

        <div className="bg-steel p-6 rounded-lg">
          <div className="flex items-center space-x-3 mb-2">
            <Award className="h-5 w-5 text-fire" />
            <h3 className="text-sm font-barlow-condensed uppercase tracking-wider text-dim">
              Rewarded Referrals
            </h3>
          </div>
          <p className="text-3xl font-barlow-condensed font-bold text-bone">
            {rewardedReferrals}
          </p>
        </div>

        <div className="bg-steel p-6 rounded-lg">
          <div className="flex items-center space-x-3 mb-2">
            <Share2 className="h-5 w-5 text-fire" />
            <h3 className="text-sm font-barlow-condensed uppercase tracking-wider text-dim">
              Tokens Earned
            </h3>
          </div>
          <p className="text-3xl font-barlow-condensed font-bold text-bone">
            {tokensEarned}
          </p>
        </div>
      </div>

      <div className="bg-steel p-6 rounded-lg">
        <div className="flex items-center space-x-2 mb-4">
          <Share2 className="h-5 w-5 text-fire" />
          <h2 className="text-xl font-barlow-condensed font-bold text-bone uppercase">
            Your Referral Link
          </h2>
        </div>

        <div className="bg-charcoal p-4 rounded">
          <p className="text-sm text-dim font-barlow mb-3">
            Share this link with builders you want to invite to TRIGGERS
          </p>

          <div className="flex space-x-2">
            <input
              type="text"
              value={referralLink}
              readOnly
              className="flex-1 px-4 py-3 bg-ink border border-steel text-bone font-mono text-sm focus:outline-none focus:border-fire"
            />
            <button
              onClick={copyReferralLink}
              className="px-6 py-3 bg-fire text-ink font-barlow-condensed font-bold uppercase tracking-wider hover:bg-fire/90 transition-colors flex items-center space-x-2"
            >
              {copied ? (
                <>
                  <Check className="h-4 w-4" />
                  <span>Copied!</span>
                </>
              ) : (
                <>
                  <Copy className="h-4 w-4" />
                  <span>Copy Link</span>
                </>
              )}
            </button>
          </div>

          <div className="mt-4">
            <button
              onClick={() => setShowEmailModal(true)}
              className="w-full px-6 py-3 bg-steel text-bone border border-graphite font-barlow-condensed font-bold uppercase tracking-wider hover:bg-graphite transition-colors flex items-center justify-center space-x-2"
            >
              <Mail className="h-4 w-4" />
              <span>Send Email Invitations</span>
            </button>
          </div>
        </div>
      </div>

      <div className="bg-steel p-6 rounded-lg">
        <div className="flex items-center space-x-2 mb-4">
          <Users className="h-5 w-5 text-fire" />
          <h2 className="text-xl font-barlow-condensed font-bold text-bone uppercase">
            Referral History
          </h2>
        </div>

        {referrals.length > 0 ? (
          <div className="space-y-3">
            {referrals.map((referral) => (
              <div
                key={referral.id}
                className="bg-charcoal p-4 rounded flex items-center justify-between"
              >
                <div>
                  <p className="text-sm text-bone font-mono">
                    Referral ID: {referral.id.slice(0, 8)}...
                  </p>
                  <p className="text-xs text-dim mt-1 font-barlow">
                    {new Date(referral.created_at).toLocaleDateString()}
                  </p>
                </div>

                <div className="flex items-center space-x-3">
                  {referral.referred_user && (
                    <span className="text-xs px-3 py-1 bg-steel text-mist rounded font-barlow">
                      Joined
                    </span>
                  )}
                  {referral.rewarded ? (
                    <span className="text-xs px-3 py-1 bg-fire text-ink rounded font-barlow-condensed uppercase">
                      +50 Tokens
                    </span>
                  ) : (
                    <span className="text-xs px-3 py-1 bg-steel text-dim rounded font-barlow">
                      Pending
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="text-center py-12 text-dim">
            <Users className="h-12 w-12 mx-auto mb-4 opacity-50" />
            <p className="font-barlow">No referrals yet</p>
            <p className="text-sm mt-2">
              Share your referral link to start earning tokens
            </p>
          </div>
        )}
      </div>

      <div className="bg-charcoal border-l-4 border-fire p-6">
        <h3 className="text-lg font-barlow-condensed font-bold text-bone uppercase mb-3">
          How It Works
        </h3>
        <div className="space-y-2 text-sm text-mist font-barlow">
          <p>1. Share your unique referral link with builders</p>
          <p>2. When they sign up using your link, they become your referral</p>
          <p>3. Once they verify their account, you earn 50 tokens</p>
          <p>4. Your tokens are automatically added to your balance</p>
        </div>
      </div>
    </div>
    </>
  );
}
