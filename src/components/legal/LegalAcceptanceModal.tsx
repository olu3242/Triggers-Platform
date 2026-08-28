import { useState } from 'react';
import { X, AlertTriangle } from 'lucide-react';
import { PolicyChecklist } from './PolicyChecklist';
import { TriggerMeaningNotice } from './TriggerMeaningNotice';
import { supabase } from '../../lib/supabase';

interface LegalAcceptanceModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAccept: () => void;
  context: string;
}

const REQUIRED_POLICIES = [
  {
    key: 'terms_of_service',
    label: 'I agree to the Terms of Service and platform rules.',
  },
  {
    key: 'community_guidelines',
    label: 'I agree to the Community Guidelines, Responsible Innovation Policy, AI Safety Policy, and Global Compliance requirements.',
  },
  {
    key: 'non_violence_disclosure',
    label: 'I understand that "Trigger" on TRIGGERS does not mean violence or harmful action of any kind, and I will not use the platform for violence, terrorism, extremism, unlawful disruption, or any unlawful activity.',
  },
  {
    key: 'warranty_disclaimer',
    label: 'I understand that TRIGGERS provides infrastructure, workflows, and coordination tools, but does not guarantee funding, outcomes, sponsorship, approvals, adoption, or commercial success.',
  },
  {
    key: 'lawful_use_only',
    label: 'I understand that TRIGGERS may log actions, enforce policies, suspend access, or escalate misuse to protect users, partners, sponsors, communities, and platform integrity.',
  },
];

export function LegalAcceptanceModal({
  isOpen,
  onClose,
  onAccept,
  context,
}: LegalAcceptanceModalProps) {
  const [policies, setPolicies] = useState(
    REQUIRED_POLICIES.map((p) => ({ ...p, checked: false }))
  );
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const allChecked = policies.every((p) => p.checked);

  const handlePolicyChange = (key: string, checked: boolean) => {
    setPolicies((prev) =>
      prev.map((p) => (p.key === key ? { ...p, checked } : p))
    );
    setError(null);
  };

  const handleAccept = async () => {
    if (!allChecked) {
      setError('Please accept all required policies to continue.');
      return;
    }

    setIsSubmitting(true);
    setError(null);

    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        throw new Error('You must be logged in to accept policies');
      }

      const authProvider = user.app_metadata?.provider || 'email';

      const apiUrl = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/record-legal-acceptance`;

      const response = await fetch(apiUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${import.meta.env.VITE_SUPABASE_ANON_KEY}`,
        },
        body: JSON.stringify({
          user_id: user.id,
          policies: policies.map((p) => ({
            policy_key: p.key,
            policy_version: 'v1.0',
            label: p.label,
          })),
          acceptance_source: 'ui',
          acceptance_context: context,
          metadata: {
            auth_provider: authProvider,
            user_agent: navigator.userAgent,
          },
        }),
      });

      const result = await response.json();

      if (!result.ok) {
        throw new Error(result.error || 'Failed to record acceptance');
      }

      onAccept();
    } catch (err) {
      console.error('Error recording acceptance:', err);
      setError(err instanceof Error ? err.message : 'An error occurred');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-slate-900 rounded-lg max-w-2xl w-full max-h-[90vh] overflow-hidden flex flex-col border border-slate-700">
        <div className="p-6 border-b border-slate-700">
          <div className="flex items-start justify-between">
            <div>
              <h2 className="text-2xl font-bold text-white">Legal Acceptance Required</h2>
              <p className="text-sm text-slate-400 mt-1">
                Please review and accept the following policies to continue
              </p>
            </div>
            <button
              onClick={onClose}
              className="text-slate-400 hover:text-white transition-colors"
              disabled={isSubmitting}
            >
              <X className="w-6 h-6" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          <TriggerMeaningNotice />

          <div className="bg-slate-800/50 rounded-lg p-4 border border-slate-700">
            <p className="text-sm text-slate-300 leading-relaxed">
              By continuing, you acknowledge and agree that you have read, understood, and accepted
              the TRIGGERS Terms of Service, Community Guidelines, Responsible Innovation Policy,
              AI Safety Policy, Global Compliance Standards, warranty disclaimers, participation
              conditions, and all other applicable legal and operational requirements of the
              TRIGGERS platform.
            </p>
            <p className="text-sm text-slate-300 leading-relaxed mt-3">
              You further acknowledge that the term "Trigger" on this platform refers solely to a
              lawful, constructive, and validated initiative, opportunity, or coordinated action
              workflow. It does not connote or permit violence, terrorism, extremism, unlawful
              disruption, insurrection, sabotage, harassment, intimidation, or any attempt to
              undermine public safety, lawful institutions, or the rule of law.
            </p>
            <p className="text-sm text-slate-300 leading-relaxed mt-3">
              You agree to use TRIGGERS only for lawful, peaceful, ethical, and constructive
              purposes consistent with platform policies and applicable law.
            </p>
          </div>

          <div>
            <h3 className="text-lg font-semibold text-white mb-4">Required Acknowledgements</h3>
            <PolicyChecklist policies={policies} onChange={handlePolicyChange} />
          </div>

          {error && (
            <div className="bg-red-900/20 border border-red-700/30 rounded-lg p-4">
              <div className="flex gap-3">
                <AlertTriangle className="w-5 h-5 text-red-400 flex-shrink-0" />
                <p className="text-sm text-red-200">{error}</p>
              </div>
            </div>
          )}
        </div>

        <div className="p-6 border-t border-slate-700 flex gap-3">
          <button
            onClick={onClose}
            className="flex-1 px-4 py-2 border border-slate-600 text-slate-300 rounded-lg hover:bg-slate-800 transition-colors"
            disabled={isSubmitting}
          >
            Cancel
          </button>
          <button
            onClick={handleAccept}
            disabled={!allChecked || isSubmitting}
            className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isSubmitting ? 'Processing...' : 'Accept & Continue'}
          </button>
        </div>
      </div>
    </div>
  );
}