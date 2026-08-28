import { useState, useEffect } from 'react';
import { useGovernance } from '../../hooks/useGovernance';
import { Vote, CheckCircle, XCircle, MinusCircle, Clock, Plus, X, MessageSquare } from 'lucide-react';
import { LoadingSpinner } from '../shared/LoadingSpinner';
import { format } from 'date-fns';

export function GovernanceDashboard() {
  const { proposals, loading, createProposal, castVote, updateVote, getVoteCounts, hasVoted, getMyVote } = useGovernance();
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [selectedProposal, setSelectedProposal] = useState<string | null>(null);
  const [voteCounts, setVoteCounts] = useState<{ [key: string]: any }>({});

  const [newProposal, setNewProposal] = useState({
    title: '',
    description: '',
    proposalType: 'platform',
    votingDuration: 7,
  });

  const [voteData, setVoteData] = useState({
    vote: 'approve',
    comment: '',
  });

  useEffect(() => {
    loadAllVoteCounts();
  }, [proposals]);

  async function loadAllVoteCounts() {
    const counts: { [key: string]: any } = {};
    for (const proposal of proposals) {
      counts[proposal.id] = await getVoteCounts(proposal.id);
    }
    setVoteCounts(counts);
  }

  async function handleCreateProposal() {
    try {
      await createProposal(
        newProposal.title,
        newProposal.description,
        newProposal.proposalType,
        null,
        newProposal.votingDuration
      );
      setShowCreateModal(false);
      setNewProposal({
        title: '',
        description: '',
        proposalType: 'platform',
        votingDuration: 7,
      });
    } catch (error) {
      console.error('Error creating proposal:', error);
    }
  }

  async function handleVote(proposalId: string) {
    try {
      if (hasVoted(proposalId)) {
        await updateVote(proposalId, voteData.vote, voteData.comment);
      } else {
        await castVote(proposalId, voteData.vote, voteData.comment);
      }
      setSelectedProposal(null);
      setVoteData({ vote: 'approve', comment: '' });
      await loadAllVoteCounts();
    } catch (error) {
      console.error('Error voting:', error);
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <LoadingSpinner size="lg" />
      </div>
    );
  }

  const openProposals = proposals.filter(p => p.status === 'open');
  const closedProposals = proposals.filter(p => p.status !== 'open');

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-barlow-condensed font-bold text-bone uppercase tracking-wider">
            Governance
          </h1>
          <p className="text-dim mt-2 font-barlow">
            Participate in community decision-making
          </p>
        </div>
        <button
          onClick={() => setShowCreateModal(true)}
          className="flex items-center space-x-2 px-6 py-3 bg-fire text-ink hover:bg-ember transition-colors font-barlow-condensed font-bold uppercase tracking-wider"
        >
          <Plus className="h-5 w-5" />
          <span>New Proposal</span>
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-steel p-4 border border-graphite">
          <p className="text-xs text-dim font-barlow-condensed uppercase tracking-wider mb-1">
            Active Proposals
          </p>
          <p className="text-2xl font-barlow-condensed font-bold text-bone">
            {openProposals.length}
          </p>
        </div>
        <div className="bg-steel p-4 border border-graphite">
          <p className="text-xs text-dim font-barlow-condensed uppercase tracking-wider mb-1">
            Completed
          </p>
          <p className="text-2xl font-barlow-condensed font-bold text-bone">
            {closedProposals.length}
          </p>
        </div>
        <div className="bg-steel p-4 border border-graphite">
          <p className="text-xs text-dim font-barlow-condensed uppercase tracking-wider mb-1">
            Your Votes
          </p>
          <p className="text-2xl font-barlow-condensed font-bold text-bone">
            {proposals.filter(p => hasVoted(p.id)).length}
          </p>
        </div>
      </div>

      {openProposals.length > 0 && (
        <div>
          <h2 className="text-xl font-barlow-condensed font-bold text-bone uppercase mb-4">
            Active Proposals
          </h2>
          <div className="space-y-4">
            {openProposals.map((proposal) => {
              const counts = voteCounts[proposal.id] || { approve: 0, reject: 0, abstain: 0, total: 0 };
              const myVote = getMyVote(proposal.id);
              const daysLeft = Math.max(0, Math.ceil((new Date(proposal.voting_ends_at).getTime() - Date.now()) / (1000 * 60 * 60 * 24)));

              return (
                <div key={proposal.id} className="bg-steel border border-graphite p-6">
                  <div className="flex items-start justify-between mb-4">
                    <div className="flex-1">
                      <div className="flex items-center space-x-3 mb-2">
                        <h3 className="font-barlow-condensed font-bold text-bone text-lg">
                          {proposal.title}
                        </h3>
                        <span className="text-xs px-2 py-1 bg-charcoal text-mist font-mono uppercase">
                          {proposal.proposal_type}
                        </span>
                      </div>
                      <p className="text-mist font-barlow text-sm mb-3">
                        {proposal.description}
                      </p>
                      <div className="flex items-center space-x-2 text-xs text-dim">
                        <Clock className="h-3 w-3" />
                        <span className="font-barlow">
                          {daysLeft > 0 ? `${daysLeft} days left` : 'Voting ended'}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-3 mb-4">
                    <div className="bg-charcoal p-3">
                      <div className="flex items-center space-x-2 mb-1">
                        <CheckCircle className="h-4 w-4 text-fire" />
                        <span className="text-xs text-dim font-barlow-condensed uppercase">Approve</span>
                      </div>
                      <p className="text-xl font-barlow-condensed font-bold text-bone">{counts.approve}</p>
                    </div>
                    <div className="bg-charcoal p-3">
                      <div className="flex items-center space-x-2 mb-1">
                        <XCircle className="h-4 w-4 text-ember" />
                        <span className="text-xs text-dim font-barlow-condensed uppercase">Reject</span>
                      </div>
                      <p className="text-xl font-barlow-condensed font-bold text-bone">{counts.reject}</p>
                    </div>
                    <div className="bg-charcoal p-3">
                      <div className="flex items-center space-x-2 mb-1">
                        <MinusCircle className="h-4 w-4 text-mist" />
                        <span className="text-xs text-dim font-barlow-condensed uppercase">Abstain</span>
                      </div>
                      <p className="text-xl font-barlow-condensed font-bold text-bone">{counts.abstain}</p>
                    </div>
                  </div>

                  {myVote ? (
                    <div className="flex items-center justify-between p-3 bg-charcoal border border-graphite">
                      <div className="flex items-center space-x-2">
                        <Vote className="h-4 w-4 text-fire" />
                        <span className="text-sm text-mist font-barlow">
                          You voted: <span className="text-bone font-bold capitalize">{myVote.vote}</span>
                        </span>
                      </div>
                      <button
                        onClick={() => setSelectedProposal(proposal.id)}
                        className="text-xs text-fire hover:text-ember font-barlow uppercase tracking-wider"
                      >
                        Change Vote
                      </button>
                    </div>
                  ) : (
                    <button
                      onClick={() => setSelectedProposal(proposal.id)}
                      className="w-full bg-fire text-ink py-3 px-4 font-barlow-condensed font-bold uppercase tracking-wider hover:bg-ember transition-colors"
                    >
                      Cast Your Vote
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {closedProposals.length > 0 && (
        <div>
          <h2 className="text-xl font-barlow-condensed font-bold text-bone uppercase mb-4">
            Completed Proposals
          </h2>
          <div className="space-y-4">
            {closedProposals.map((proposal) => {
              const counts = voteCounts[proposal.id] || { approve: 0, reject: 0, abstain: 0, total: 0 };

              return (
                <div key={proposal.id} className="bg-steel border border-graphite p-6 opacity-75">
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <div className="flex items-center space-x-3 mb-2">
                        <h3 className="font-barlow-condensed font-bold text-bone">
                          {proposal.title}
                        </h3>
                        <span className={`text-xs px-2 py-1 font-mono uppercase ${
                          proposal.status === 'approved' ? 'bg-fire text-ink' : 'bg-ember text-ink'
                        }`}>
                          {proposal.status}
                        </span>
                      </div>
                      <p className="text-sm text-mist font-barlow">
                        Final votes: {counts.approve} approve, {counts.reject} reject, {counts.abstain} abstain
                      </p>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {showCreateModal && (
        <div className="fixed inset-0 bg-black bg-opacity-75 flex items-center justify-center p-4 z-50">
          <div className="bg-charcoal border border-steel max-w-2xl w-full p-8">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-2xl font-barlow-condensed font-bold text-bone uppercase tracking-wide">
                Create Proposal
              </h2>
              <button
                onClick={() => setShowCreateModal(false)}
                className="text-mist hover:text-bone transition-colors"
              >
                <X className="h-6 w-6" />
              </button>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-barlow-condensed font-medium text-dim mb-2 uppercase tracking-wider">
                  Title
                </label>
                <input
                  type="text"
                  value={newProposal.title}
                  onChange={(e) => setNewProposal({ ...newProposal, title: e.target.value })}
                  className="w-full px-4 py-3 bg-steel border border-graphite text-bone focus:border-fire focus:outline-none font-barlow"
                  placeholder="Proposal title"
                />
              </div>

              <div>
                <label className="block text-sm font-barlow-condensed font-medium text-dim mb-2 uppercase tracking-wider">
                  Description
                </label>
                <textarea
                  value={newProposal.description}
                  onChange={(e) => setNewProposal({ ...newProposal, description: e.target.value })}
                  rows={4}
                  className="w-full px-4 py-3 bg-steel border border-graphite text-bone focus:border-fire focus:outline-none font-barlow resize-none"
                  placeholder="Describe your proposal"
                />
              </div>

              <div>
                <label className="block text-sm font-barlow-condensed font-medium text-dim mb-2 uppercase tracking-wider">
                  Type
                </label>
                <select
                  value={newProposal.proposalType}
                  onChange={(e) => setNewProposal({ ...newProposal, proposalType: e.target.value })}
                  className="w-full px-4 py-3 bg-steel border border-graphite text-bone focus:border-fire focus:outline-none font-barlow"
                >
                  <option value="platform">Platform Feature</option>
                  <option value="funding">Funding Allocation</option>
                  <option value="direction">Project Direction</option>
                  <option value="challenge">Challenge Winner</option>
                  <option value="rules">Community Rules</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-barlow-condensed font-medium text-dim mb-2 uppercase tracking-wider">
                  Voting Duration (days)
                </label>
                <input
                  type="number"
                  value={newProposal.votingDuration}
                  onChange={(e) => setNewProposal({ ...newProposal, votingDuration: parseInt(e.target.value) })}
                  min="1"
                  max="30"
                  className="w-full px-4 py-3 bg-steel border border-graphite text-bone focus:border-fire focus:outline-none font-mono"
                />
              </div>

              <div className="flex space-x-3 pt-4">
                <button
                  onClick={() => setShowCreateModal(false)}
                  className="flex-1 px-4 py-3 border border-steel text-mist hover:bg-steel transition-colors font-barlow"
                >
                  Cancel
                </button>
                <button
                  onClick={handleCreateProposal}
                  disabled={!newProposal.title || !newProposal.description}
                  className="flex-1 px-4 py-3 bg-fire text-ink hover:bg-ember disabled:opacity-50 disabled:cursor-not-allowed transition-all font-barlow-condensed font-bold uppercase tracking-wider"
                >
                  Create Proposal
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {selectedProposal && (
        <div className="fixed inset-0 bg-black bg-opacity-75 flex items-center justify-center p-4 z-50">
          <div className="bg-charcoal border border-steel max-w-md w-full p-8">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-2xl font-barlow-condensed font-bold text-bone uppercase tracking-wide">
                Cast Vote
              </h2>
              <button
                onClick={() => setSelectedProposal(null)}
                className="text-mist hover:text-bone transition-colors"
              >
                <X className="h-6 w-6" />
              </button>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-barlow-condensed font-medium text-dim mb-3 uppercase tracking-wider">
                  Your Vote
                </label>
                <div className="space-y-2">
                  {['approve', 'reject', 'abstain'].map((option) => (
                    <label key={option} className="flex items-center space-x-3 p-3 bg-steel border border-graphite cursor-pointer hover:border-fire transition-colors">
                      <input
                        type="radio"
                        name="vote"
                        value={option}
                        checked={voteData.vote === option}
                        onChange={(e) => setVoteData({ ...voteData, vote: e.target.value })}
                        className="text-fire focus:ring-fire"
                      />
                      <span className="font-barlow text-bone capitalize">{option}</span>
                    </label>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-sm font-barlow-condensed font-medium text-dim mb-2 uppercase tracking-wider">
                  Comment (Optional)
                </label>
                <textarea
                  value={voteData.comment}
                  onChange={(e) => setVoteData({ ...voteData, comment: e.target.value })}
                  rows={3}
                  className="w-full px-4 py-3 bg-steel border border-graphite text-bone focus:border-fire focus:outline-none font-barlow resize-none"
                  placeholder="Explain your vote"
                />
              </div>

              <div className="flex space-x-3">
                <button
                  onClick={() => setSelectedProposal(null)}
                  className="flex-1 px-4 py-3 border border-steel text-mist hover:bg-steel transition-colors font-barlow"
                >
                  Cancel
                </button>
                <button
                  onClick={() => handleVote(selectedProposal)}
                  className="flex-1 px-4 py-3 bg-fire text-ink hover:bg-ember transition-all font-barlow-condensed font-bold uppercase tracking-wider"
                >
                  Submit Vote
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
