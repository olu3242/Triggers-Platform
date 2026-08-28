import { useNetworkGraph } from '../../hooks/useNetworkGraph';
import { Network, Users, Lightbulb, Zap } from 'lucide-react';
import { LoadingSpinner } from '../shared/LoadingSpinner';

export function NetworkGraph() {
  const { graphData, loading } = useNetworkGraph();

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <LoadingSpinner size="lg" />
      </div>
    );
  }

  const nodesByType = {
    user: graphData.nodes.filter((n) => n.type === 'user').length,
    idea: graphData.nodes.filter((n) => n.type === 'idea').length,
    trigger: graphData.nodes.filter((n) => n.type === 'trigger').length,
  };

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-barlow-condensed font-bold text-bone uppercase tracking-wider">
            Innovation Network
          </h1>
          <p className="text-dim mt-2 font-barlow">
            Visualize how builders, ideas, and triggers connect across the platform
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-steel p-6 rounded-lg">
          <div className="flex items-center space-x-3 mb-2">
            <Users className="h-5 w-5 text-fire" />
            <h3 className="text-sm font-barlow-condensed uppercase tracking-wider text-dim">
              Builders
            </h3>
          </div>
          <p className="text-3xl font-barlow-condensed font-bold text-bone">
            {nodesByType.user}
          </p>
        </div>

        <div className="bg-steel p-6 rounded-lg">
          <div className="flex items-center space-x-3 mb-2">
            <Lightbulb className="h-5 w-5 text-fire" />
            <h3 className="text-sm font-barlow-condensed uppercase tracking-wider text-dim">
              Ideas
            </h3>
          </div>
          <p className="text-3xl font-barlow-condensed font-bold text-bone">
            {nodesByType.idea}
          </p>
        </div>

        <div className="bg-steel p-6 rounded-lg">
          <div className="flex items-center space-x-3 mb-2">
            <Zap className="h-5 w-5 text-fire" />
            <h3 className="text-sm font-barlow-condensed uppercase tracking-wider text-dim">
              Active Triggers
            </h3>
          </div>
          <p className="text-3xl font-barlow-condensed font-bold text-bone">
            {nodesByType.trigger}
          </p>
        </div>
      </div>

      <div className="bg-steel p-6 rounded-lg">
        <div className="flex items-center space-x-2 mb-4">
          <Network className="h-5 w-5 text-fire" />
          <h2 className="text-xl font-barlow-condensed font-bold text-bone uppercase">
            Network Connections
          </h2>
        </div>

        <div className="space-y-3">
          {graphData.links.slice(0, 20).map((link, idx) => {
            const sourceNode = graphData.nodes.find((n) => n.id === link.source);
            const targetNode = graphData.nodes.find((n) => n.id === link.target);

            return (
              <div
                key={idx}
                className="bg-charcoal p-4 rounded flex items-center space-x-4"
              >
                <div className="flex-1">
                  <span className="text-sm text-bone font-mono">
                    {sourceNode?.label || 'Unknown'}
                  </span>
                  <span className="text-xs px-2 py-1 bg-steel text-dim rounded ml-2 font-barlow-condensed uppercase">
                    {sourceNode?.type}
                  </span>
                </div>

                <div className="text-fire font-barlow-condensed text-sm uppercase">
                  {link.relation}
                </div>

                <div className="flex-1 text-right">
                  <span className="text-xs px-2 py-1 bg-steel text-dim rounded mr-2 font-barlow-condensed uppercase">
                    {targetNode?.type}
                  </span>
                  <span className="text-sm text-bone font-mono">
                    {targetNode?.label || 'Unknown'}
                  </span>
                </div>
              </div>
            );
          })}

          {graphData.links.length === 0 && (
            <div className="text-center py-12 text-dim">
              <Network className="h-12 w-12 mx-auto mb-4 opacity-50" />
              <p className="font-barlow">No network connections yet</p>
              <p className="text-sm mt-2">
                Connections will appear as users submit ideas and join triggers
              </p>
            </div>
          )}
        </div>

        {graphData.links.length > 20 && (
          <div className="mt-4 text-center text-sm text-dim font-barlow">
            Showing 20 of {graphData.links.length} connections
          </div>
        )}
      </div>

      <div className="bg-steel p-6 rounded-lg">
        <h3 className="text-lg font-barlow-condensed font-bold text-bone uppercase mb-4">
          Network Insights
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="bg-charcoal p-4 rounded">
            <p className="text-sm text-dim font-barlow-condensed uppercase mb-1">
              Total Connections
            </p>
            <p className="text-2xl font-barlow-condensed font-bold text-bone">
              {graphData.links.length}
            </p>
          </div>

          <div className="bg-charcoal p-4 rounded">
            <p className="text-sm text-dim font-barlow-condensed uppercase mb-1">
              Active Nodes
            </p>
            <p className="text-2xl font-barlow-condensed font-bold text-bone">
              {graphData.nodes.length}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
