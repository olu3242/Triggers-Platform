import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import type { Database } from '../lib/supabase';
import { invokeEdgeFunction } from '../lib/edgeFunctions';

type KnowledgeEntry = Database['public']['Tables']['knowledge_entries']['Row'];
type Playbook = Database['public']['Tables']['playbooks']['Row'];

export interface SearchResults {
  knowledge: KnowledgeEntry[];
  playbooks: Playbook[];
  ai_suggestion?: string;
}

export function useKnowledge() {
  const [knowledgeEntries, setKnowledgeEntries] = useState<KnowledgeEntry[]>([]);
  const [playbooks, setPlaybooks] = useState<Playbook[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    loadKnowledge();
  }, []);

  async function loadKnowledge() {
    try {
      setLoading(true);

      const [knowledgeResult, playbooksResult] = await Promise.all([
        supabase
          .from('knowledge_entries')
          .select('*')
          .order('created_at', { ascending: false })
          .limit(50),
        supabase
          .from('playbooks')
          .select('*')
          .order('created_at', { ascending: false })
          .limit(50),
      ]);

      if (knowledgeResult.error) throw knowledgeResult.error;
      if (playbooksResult.error) throw playbooksResult.error;

      setKnowledgeEntries(knowledgeResult.data || []);
      setPlaybooks(playbooksResult.data || []);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load knowledge');
    } finally {
      setLoading(false);
    }
  }

  async function extractKnowledge(
    triggerId: string,
    triggerTitle: string,
    triggerDescription: string
  ) {
    const result = await invokeEdgeFunction<{ knowledge: KnowledgeEntry }>('extract-knowledge', {
      body: {
        trigger_id: triggerId,
        trigger_title: triggerTitle,
        trigger_description: triggerDescription,
      },
    });
    loadKnowledge();
    return result.knowledge;
  }

  async function searchKnowledge(query: string, limit = 10): Promise<SearchResults> {
    const result = await invokeEdgeFunction<{
      results: Pick<SearchResults, 'knowledge' | 'playbooks'>;
      ai_suggestion?: string;
    }>('search-knowledge', {
      body: {
        query,
        limit,
      },
    });
    return {
      knowledge: result.results.knowledge,
      playbooks: result.results.playbooks,
      ai_suggestion: result.ai_suggestion,
    };
  }

  async function createPlaybook(
    title: string,
    description: string,
    steps: Array<{ step: number; title: string; description: string }>,
    category: string
  ) {
    const { error: insertError } = await supabase
      .from('playbooks')
      .insert([
        {
          title,
          description,
          steps: JSON.stringify(steps),
          category,
        },
      ]);

    if (insertError) throw insertError;

    loadKnowledge();
  }

  return {
    knowledgeEntries,
    playbooks,
    loading,
    error,
    extractKnowledge,
    searchKnowledge,
    createPlaybook,
    refresh: loadKnowledge,
  };
}
