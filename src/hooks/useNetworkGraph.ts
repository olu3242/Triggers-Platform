import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import type { Database } from '../lib/supabase';

type GraphEdge = Database['public']['Tables']['graph_edges']['Row'];

interface GraphNode {
  id: string;
  type: string;
  label?: string;
}

interface GraphData {
  nodes: GraphNode[];
  links: Array<{
    source: string;
    target: string;
    relation: string;
  }>;
}

export function useNetworkGraph() {
  const [graphData, setGraphData] = useState<GraphData>({ nodes: [], links: [] });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    loadGraphData();

    const channel = supabase
      .channel('graph-realtime')
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'graph_edges',
        },
        () => {
          loadGraphData();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  async function loadGraphData() {
    try {
      setLoading(true);

      const { data: edges, error: edgesError } = await supabase
        .from('graph_edges')
        .select('*')
        .limit(500);

      if (edgesError) throw edgesError;

      const [usersResult, ideasResult, triggersResult] = await Promise.all([
        supabase.from('users').select('id, name').limit(100),
        supabase.from('ideas').select('id, title').limit(100),
        supabase.from('innovation_triggers').select('id, title').limit(100),
      ]);

      const nodes: GraphNode[] = [];
      const nodeIds = new Set<string>();

      if (usersResult.data) {
        usersResult.data.forEach((user) => {
          nodes.push({
            id: user.id,
            type: 'user',
            label: user.name || 'User',
          });
          nodeIds.add(user.id);
        });
      }

      if (ideasResult.data) {
        ideasResult.data.forEach((idea) => {
          nodes.push({
            id: idea.id,
            type: 'idea',
            label: idea.title,
          });
          nodeIds.add(idea.id);
        });
      }

      if (triggersResult.data) {
        triggersResult.data.forEach((trigger) => {
          nodes.push({
            id: trigger.id,
            type: 'trigger',
            label: trigger.title,
          });
          nodeIds.add(trigger.id);
        });
      }

      const links = edges
        .filter((edge) => nodeIds.has(edge.source_id) && nodeIds.has(edge.target_id))
        .map((edge) => ({
          source: edge.source_id,
          target: edge.target_id,
          relation: edge.relation,
        }));

      setGraphData({ nodes, links });
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load graph data');
    } finally {
      setLoading(false);
    }
  }

  return {
    graphData,
    loading,
    error,
    refresh: loadGraphData,
  };
}
