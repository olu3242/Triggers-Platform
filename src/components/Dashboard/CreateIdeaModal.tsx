import React, { useState } from 'react';
import { X } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useLegalConsent } from '../../hooks/useLegalConsent';
import { LegalAcceptanceModal } from '../legal/LegalAcceptanceModal';
import { TriggerMeaningNotice } from '../legal/TriggerMeaningNotice';
import {
  IdeaSubmissionError,
  submitIdea,
  TRIGGER_DESCRIPTION_MAX_LENGTH,
  TRIGGER_DESCRIPTION_MIN_LENGTH,
  TRIGGER_TITLE_MAX_LENGTH,
  TRIGGER_TITLE_MIN_LENGTH,
  type SubmitIdeaInput,
} from '../../services/ideaSubmission';

interface CreateIdeaModalProps {
  onClose: () => void;
  onCreated: (ideaId: string) => void;
  submitIdeaAction?: (input: SubmitIdeaInput) => ReturnType<typeof submitIdea>;
}

const TRIGGER_TYPES = [
  { value: 'idea', label: 'Idea Trigger', desc: 'A bold concept for reimagining systems' },
  { value: 'mobilization', label: 'Mobilization Trigger', desc: 'Rally people around a cause' },
  { value: 'build', label: 'Build Trigger', desc: 'An open-source execution project' },
  { value: 'knowledge', label: 'Knowledge Trigger', desc: 'Share research and frameworks' },
  { value: 'civic', label: 'Civic Trigger', desc: 'Direct engagement with governance' },
  { value: 'crisis', label: 'Crisis Trigger', desc: 'Emergency mobilization for urgent situations' },
];

export function CreateIdeaModal({ onClose, onCreated, submitIdeaAction = submitIdea }: CreateIdeaModalProps) {
  const { user } = useAuth();
  const { hasAccepted, loading: consentLoading, refreshConsent } = useLegalConsent(user?.id);
  const [showLegalModal, setShowLegalModal] = useState(false);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [triggerType, setTriggerType] = useState('idea');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<IdeaSubmissionError | null>(null);
  const [success, setSuccess] = useState(false);

  const runSubmission = async () => {
    if (loading) return;

    if (!hasAccepted) {
      setShowLegalModal(true);
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const persisted = await submitIdeaAction({ title, description, triggerType });
      setSuccess(true);
      onCreated(persisted.id);
    } catch (err: unknown) {
      setError(err instanceof IdeaSubmissionError
        ? err
        : new IdeaSubmissionError(
            'DATABASE_ERROR',
            "We couldn't submit your Trigger. Please try again. If this continues, contact support.",
            true,
          ));
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    void runSubmission();
  };

  const handleLegalAccept = () => {
    setShowLegalModal(false);
    refreshConsent();
  };

  return (
    <>
      <LegalAcceptanceModal
        isOpen={showLegalModal}
        onClose={() => setShowLegalModal(false)}
        onAccept={handleLegalAccept}
        context="create_idea"
      />
      <div className="fixed inset-0 bg-black bg-opacity-75 flex items-center justify-center p-4 z-50">
      <div className="bg-charcoal border border-steel max-w-2xl w-full p-8">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-2xl font-barlow-condensed font-bold text-bone uppercase tracking-wide">
            Ignite a Trigger
          </h2>
          <button
            onClick={onClose}
            className="text-mist hover:text-bone transition-colors"
          >
            <X className="h-6 w-6" />
          </button>
        </div>

        <div className="mb-6">
          <TriggerMeaningNotice />
        </div>

        {success ? (
          <div role="status" className="bg-green-950 border border-green-600 text-green-200 px-4 py-4 mb-4">
            <h3 className="font-barlow-condensed font-bold uppercase">Trigger submitted successfully.</h3>
            <p className="mt-1 text-sm">Your Trigger is saved and is now visible in My Ideas.</p>
            <button type="button" onClick={onClose} className="mt-4 px-4 py-2 bg-green-600 text-white font-bold uppercase">
              Done
            </button>
          </div>
        ) : error && (
          <div role="alert" className="bg-fire bg-opacity-10 border border-fire text-ember px-4 py-3 mb-4">
            <h3 className="font-barlow-condensed font-bold uppercase">Trigger not submitted</h3>
            <p className="mt-1">{error.userMessage}</p>
            {error.retryable && (
              <button type="button" onClick={() => void runSubmission()} disabled={loading} className="mt-3 underline font-semibold disabled:opacity-50">
                Retry
              </button>
            )}
          </div>
        )}

        {!success && <form onSubmit={handleSubmit} className="space-y-6">
          <div>
            <label htmlFor="title" className="block text-sm font-barlow-condensed font-medium text-dim mb-2 uppercase tracking-wider">
              Trigger Title
            </label>
            <input
              id="title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
              minLength={TRIGGER_TITLE_MIN_LENGTH}
              maxLength={TRIGGER_TITLE_MAX_LENGTH}
              className="w-full px-4 py-3 bg-steel border border-graphite text-bone placeholder-ash focus:border-fire focus:outline-none font-barlow"
              placeholder="e.g., Universal Digital ID for Youth Workforce Entry"
            />
          </div>

          <div>
            <label htmlFor="triggerType" className="block text-sm font-barlow-condensed font-medium text-dim mb-2 uppercase tracking-wider">
              Trigger Type
            </label>
            <select
              id="triggerType"
              value={triggerType}
              onChange={(e) => setTriggerType(e.target.value)}
              className="w-full px-4 py-3 bg-steel border border-graphite text-bone focus:border-fire focus:outline-none font-barlow"
            >
              {TRIGGER_TYPES.map(type => (
                <option key={type.value} value={type.value}>
                  {type.label} - {type.desc}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="description" className="block text-sm font-barlow-condensed font-medium text-dim mb-2 uppercase tracking-wider">
              Description
            </label>
            <textarea
              id="description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              required
              minLength={TRIGGER_DESCRIPTION_MIN_LENGTH}
              maxLength={TRIGGER_DESCRIPTION_MAX_LENGTH}
              rows={6}
              className="w-full px-4 py-3 bg-steel border border-graphite text-bone placeholder-ash focus:border-fire focus:outline-none resize-none font-barlow"
              placeholder="Describe your idea, the problem it solves, and the change you want to see..."
            />
          </div>

          <div className="flex space-x-3 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 px-4 py-3 border border-steel text-mist hover:bg-steel transition-colors font-barlow"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading || consentLoading}
              className="flex-1 px-4 py-3 bg-fire text-ink hover:bg-ember disabled:opacity-50 disabled:cursor-not-allowed transition-all font-barlow-condensed font-bold uppercase tracking-wider"
            >
              {loading ? 'Submitting...' : consentLoading ? 'Checking policies...' : 'Submit Trigger'}
            </button>
          </div>
        </form>}
      </div>
    </div>
    </>
  );
}
