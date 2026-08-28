import { useState } from 'react';
import { X } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';
import { logActivity } from '../../lib/activityLogger';
import { useLegalConsent } from '../../hooks/useLegalConsent';
import { LegalAcceptanceModal } from '../legal/LegalAcceptanceModal';
import { TriggerMeaningNotice } from '../legal/TriggerMeaningNotice';
import { invokeEdgeFunction } from '../../lib/edgeFunctions';

interface CreateIdeaModalProps {
  onClose: () => void;
  onCreated: (ideaId: string) => void;
}

const TRIGGER_TYPES = [
  { value: 'idea', label: 'Idea Trigger', desc: 'A bold concept for reimagining systems' },
  { value: 'mobilization', label: 'Mobilization Trigger', desc: 'Rally people around a cause' },
  { value: 'build', label: 'Build Trigger', desc: 'An open-source execution project' },
  { value: 'knowledge', label: 'Knowledge Trigger', desc: 'Share research and frameworks' },
  { value: 'civic', label: 'Civic Trigger', desc: 'Direct engagement with governance' },
  { value: 'crisis', label: 'Crisis Trigger', desc: 'Emergency mobilization for urgent situations' },
];

export function CreateIdeaModal({ onClose, onCreated }: CreateIdeaModalProps) {
  const { user } = useAuth();
  const { hasAccepted, loading: consentLoading, refreshConsent } = useLegalConsent(user?.id);
  const [showLegalModal, setShowLegalModal] = useState(false);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [triggerType, setTriggerType] = useState('idea');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;

    if (!hasAccepted) {
      setShowLegalModal(true);
      return;
    }

    setLoading(true);
    setError('');

    try {
      const { data, error } = await supabase
        .from('ideas')
        .insert({
          submitted_by: user.id,
          title,
          description,
          category: triggerType,
          status: 'submitted',
        })
        .select()
        .single();

      if (error) throw error;

      try {
        const score = await invokeEdgeFunction<{ impact_score: number; impact_summary: string }>('score-idea', {
          body: { title, description, category: triggerType },
        });

        const { error: scoreUpdateError } = await supabase
          .from('ideas')
          .update({
            impact_score: score.impact_score,
            impact_summary: score.impact_summary,
          })
          .eq('id', data.id)
          .eq('submitted_by', user.id);

        if (scoreUpdateError) throw scoreUpdateError;
      } catch (scoreError) {
        console.warn('Idea was saved, but AI scoring is unavailable:', scoreError);
      }

      await logActivity({
        type: 'idea_created',
        message: `Submitted new idea: "${title}"`,
        entity_id: data.id,
        user_id: user.id,
        metadata: { idea_title: title, trigger_type: triggerType }
      });

      onCreated(data.id);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to submit idea');
    } finally {
      setLoading(false);
    }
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

        {error && (
          <div className="bg-fire bg-opacity-10 border border-fire text-ember px-4 py-3 mb-4">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-6">
          <div>
            <label htmlFor="title" className="block text-sm font-barlow-condensed font-medium text-dim mb-2 uppercase tracking-wider">
              Idea Title
            </label>
            <input
              id="title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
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
              {loading ? 'Submitting...' : consentLoading ? 'Checking policies...' : 'Submit Idea'}
            </button>
          </div>
        </form>
      </div>
    </div>
    </>
  );
}
