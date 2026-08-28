import { useEffect, useState } from 'react';
import { Plus } from 'lucide-react';
import { supabase, Database } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';
import { useLanguage } from '../../contexts/LanguageContext';
import { useRealtimeNotifications } from '../../hooks/useRealtimeNotifications';
import { useRealtimeActivity } from '../../hooks/useRealtimeActivity';
import { useCelebrations } from '../../hooks/useCelebrations';
import { logActivity } from '../../lib/activityLogger';
import { Navbar } from './Navbar';
import { Footer } from './Footer';
import { IdeaCard } from './IdeaCard';
import { CreateIdeaModal } from './CreateIdeaModal';
import { ActivityFeed } from '../Activity/ActivityFeed';
import { KnowledgeLibrary } from '../Knowledge/KnowledgeLibrary';
import { NetworkGraph } from '../Network/NetworkGraph';
import { ReferralsDashboard } from '../Referrals/ReferralsDashboard';
import { GlobalMap } from '../Map/GlobalMap';
import { FundingMarketplace } from '../Funding/FundingMarketplace';
import { GovernanceDashboard } from '../Governance/GovernanceDashboard';
import { IdeaDetailsModal } from './IdeaDetailsModal';
import { LoadingSpinner } from '../shared/LoadingSpinner';
import CelebrationToast from '../shared/CelebrationToast';
import { AdminDashboard } from '../Admin/AdminDashboard';
import MyInvitesView from '../squads/MyInvitesView';
import { GlobalInnovationFeed } from '../intelligence/GlobalInnovationFeed';

type Idea = Database['public']['Tables']['ideas']['Row'];

export function Dashboard() {
  const { user } = useAuth();
  const { t } = useLanguage();
  const [ideas, setIdeas] = useState<Idea[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [selectedIdea, setSelectedIdea] = useState<Idea | null>(null);
  const [currentView, setCurrentView] = useState<string>('dashboard');

  useRealtimeNotifications(user?.id);
  useRealtimeActivity(user?.id);
  const { celebrations, removeCelebration } = useCelebrations();

  useEffect(() => {
    if (user) {
      loadIdeas();
    }
  }, [user]);

  const loadIdeas = async () => {
    try {
      const { data, error } = await supabase
        .from('ideas')
        .select('*')
        .eq('submitted_by', user?.id)
        .order('created_at', { ascending: false });

      if (error) throw error;
      setIdeas(data || []);
    } catch (error) {
      console.error('Error loading ideas:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleVoteIdea = async (ideaId: string) => {
    try {
      const { data: existingVote } = await supabase
        .from('votes')
        .select('*')
        .eq('idea_id', ideaId)
        .eq('user_id', user?.id)
        .maybeSingle();

      if (existingVote) {
        await supabase
          .from('votes')
          .delete()
          .eq('id', existingVote.id);
      } else {
        await supabase
          .from('votes')
          .insert({
            idea_id: ideaId,
            user_id: user?.id,
          });
      }

      await loadIdeas();
    } catch (error) {
      console.error('Error voting on idea:', error);
    }
  };

  const handleDeleteIdea = async (id: string) => {
    if (!confirm('Are you sure you want to delete this idea?')) return;

    try {
      const idea = ideas.find(i => i.id === id);

      const { error } = await supabase
        .from('ideas')
        .delete()
        .eq('id', id);

      if (error) throw error;

      if (idea) {
        await logActivity({
          type: 'idea_deleted',
          message: `Deleted idea "${idea.title}"`,
          entity_id: id,
          user_id: user?.id,
          metadata: { idea_title: idea.title }
        });
      }

      await loadIdeas();
    } catch (error) {
      console.error('Error deleting idea:', error);
    }
  };

  function renderContent() {
    switch (currentView) {
      case 'admin':
        return <AdminDashboard onBackToDashboard={() => setCurrentView('dashboard')} />;
      case 'invites':
        return <MyInvitesView />;
      case 'community':
        return <GlobalInnovationFeed />;
      case 'knowledge':
        return <KnowledgeLibrary />;
      case 'network':
        return <NetworkGraph />;
      case 'referrals':
        return <ReferralsDashboard />;
      case 'map':
        return <GlobalMap />;
      case 'funding':
        return <FundingMarketplace />;
      case 'governance':
        return <GovernanceDashboard />;
      case 'dashboard':
      default:
        return (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2">
              <div className="flex items-center justify-between mb-8">
                <div>
                  <h1 className="text-3xl font-barlow-condensed font-bold text-bone uppercase tracking-wide">
                    {t('my_ideas') || 'My Ideas'}
                  </h1>
                  <p className="text-mist mt-1 font-barlow">
                    {t('submit_ideas_description') || 'Submit ideas and turn them into active triggers'}
                  </p>
                </div>
                <button
                  onClick={() => setShowCreateModal(true)}
                  className="flex items-center space-x-2 px-6 py-3 bg-fire text-ink hover:bg-ember transition-all font-barlow-condensed font-bold uppercase tracking-wider"
                >
                  <Plus className="h-5 w-5" />
                  <span>{t('new_idea') || 'New Idea'}</span>
                </button>
              </div>

              {loading ? (
                <div className="flex items-center justify-center h-64">
                  <LoadingSpinner size="lg" />
                </div>
              ) : ideas.length === 0 ? (
                <div className="bg-charcoal border border-steel p-12 text-center">
                  <div className="max-w-md mx-auto">
                    <h3 className="text-xl font-barlow-condensed font-semibold text-bone mb-2 uppercase">
                      No ideas yet
                    </h3>
                    <p className="text-mist mb-6 font-barlow">
                      Start by submitting your first idea to the platform
                    </p>
                    <button
                      onClick={() => setShowCreateModal(true)}
                      className="inline-flex items-center space-x-2 px-6 py-3 bg-fire text-ink hover:bg-ember transition-all font-barlow-condensed font-bold uppercase tracking-wider"
                    >
                      <Plus className="h-5 w-5" />
                      <span>Submit Idea</span>
                    </button>
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {ideas.map((idea) => (
                    <IdeaCard
                      key={idea.id}
                      idea={idea}
                      onVote={handleVoteIdea}
                      onEdit={(id) => console.log('Edit idea:', id)}
                      onDelete={handleDeleteIdea}
                      onViewDetails={(id) => {
                        const idea = ideas.find(i => i.id === id);
                        if (idea) setSelectedIdea(idea);
                      }}
                    />
                  ))}
                </div>
              )}
            </div>

            <div className="lg:col-span-1">
              <ActivityFeed />
            </div>
          </div>
        );
    }
  }

  return (
    <div className="min-h-screen bg-ink flex flex-col">
      <Navbar currentView={currentView} onNavigate={setCurrentView} />

      <div className="flex-1 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {renderContent()}
      </div>

      <Footer />

      {showCreateModal && (
        <CreateIdeaModal
          onClose={() => setShowCreateModal(false)}
          onCreated={() => {
            setShowCreateModal(false);
            loadIdeas();
          }}
        />
      )}

      {selectedIdea && (
        <IdeaDetailsModal
          idea={selectedIdea}
          onClose={() => setSelectedIdea(null)}
        />
      )}

      {celebrations.map((celebration) => (
        <CelebrationToast
          key={celebration.id}
          type={celebration.type}
          title={celebration.title}
          message={celebration.message}
          reputation={celebration.reputation}
          onClose={() => removeCelebration(celebration.id)}
        />
      ))}
    </div>
  );
}
