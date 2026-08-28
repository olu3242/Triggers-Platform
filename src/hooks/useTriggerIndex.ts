import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';

export interface SectorIndex {
  id: string;
  sector_id: string;
  index_score: number;
  rank: number | null;
  change_percentage: number;
  last_updated: string;
  sector?: {
    id: string;
    name: string;
    description: string;
    icon: string;
  };
  metrics?: {
    total_conviction: number;
    credits_spent: number;
    double_triggers: number;
    builder_interest: number;
    idea_count: number;
  };
}

export function useTriggerIndex() {
  const [sectors, setSectors] = useState<SectorIndex[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchIndex = async () => {
    try {
      const { data, error } = await supabase
        .from('sector_index')
        .select(`
          *,
          sector:innovation_sectors (
            id,
            name,
            description,
            icon
          ),
          metrics:sector_metrics (
            total_conviction,
            credits_spent,
            double_triggers,
            builder_interest,
            idea_count
          )
        `)
        .order('index_score', { ascending: false });

      if (error) throw error;

      const indexedData = data?.map((item: any, index: number) => ({
        ...item,
        rank: index + 1,
        sector: item.sector,
        metrics: item.metrics?.[0]
      })) || [];

      setSectors(indexedData);
    } catch (error) {
      console.error('Error fetching Trigger Index:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchIndex();

    const channel = supabase
      .channel('trigger_index_changes')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'sector_index'
        },
        () => {
          fetchIndex();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  return {
    sectors,
    loading,
    refetch: fetchIndex
  };
}

export function useSectorMetrics(sectorId?: string) {
  const [metrics, setMetrics] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchMetrics = async () => {
      if (!sectorId) {
        setLoading(false);
        return;
      }

      try {
        const { data, error } = await supabase
          .from('sector_metrics')
          .select('*')
          .eq('sector_id', sectorId)
          .maybeSingle();

        if (error) throw error;
        setMetrics(data);
      } catch (error) {
        console.error('Error fetching sector metrics:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchMetrics();
  }, [sectorId]);

  return {
    metrics,
    loading
  };
}
