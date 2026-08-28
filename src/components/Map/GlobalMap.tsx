import { useEffect, useState } from 'react';
import { supabase } from '../../lib/supabase';
import { MapPin, Filter, Globe, DollarSign, Users, Lightbulb } from 'lucide-react';
import { LoadingSpinner } from '../shared/LoadingSpinner';

interface MapIdea {
  id: string;
  title: string;
  latitude: number;
  longitude: number;
  impact_score: number | null;
  funding_raised: number;
  funding_goal: number;
  category: string;
  status: string;
  country_id: string;
  region_id: string;
}

interface Region {
  id: string;
  name: string;
  code: string;
}

interface MapStats {
  total_triggers: number;
  total_countries: number;
  total_builders: number;
  total_funding: number;
}

export function GlobalMap() {
  const [ideas, setIdeas] = useState<MapIdea[]>([]);
  const [regions, setRegions] = useState<Region[]>([]);
  const [selectedRegion, setSelectedRegion] = useState<string>('all');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [stats, setStats] = useState<MapStats>({
    total_triggers: 0,
    total_countries: 0,
    total_builders: 0,
    total_funding: 0,
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadRegions();
    loadMapData();
    loadStats();
  }, [selectedRegion, selectedCategory]);

  async function loadRegions() {
    try {
      const { data, error } = await supabase
        .from('regions')
        .select('*')
        .order('name');

      if (error) throw error;
      setRegions(data || []);
    } catch (error) {
      console.error('Error loading regions:', error);
    }
  }

  async function loadMapData() {
    try {
      let query = supabase
        .from('ideas')
        .select('id, title, latitude, longitude, impact_score, funding_raised, funding_goal, category, status, country_id, region_id')
        .not('latitude', 'is', null)
        .not('longitude', 'is', null);

      if (selectedRegion !== 'all') {
        query = query.eq('region_id', selectedRegion);
      }

      if (selectedCategory !== 'all') {
        query = query.eq('category', selectedCategory);
      }

      const { data, error } = await query;
      if (error) throw error;
      setIdeas(data || []);
    } catch (error) {
      console.error('Error loading map data:', error);
    } finally {
      setLoading(false);
    }
  }

  async function loadStats() {
    try {
      const { count: triggerCount } = await supabase
        .from('ideas')
        .select('*', { count: 'exact', head: true })
        .in('status', ['active', 'activated']);

      const { data: countryData } = await supabase
        .from('ideas')
        .select('country_id')
        .not('country_id', 'is', null);

      const uniqueCountries = new Set(countryData?.map(d => d.country_id)).size;

      const { count: builderCount } = await supabase
        .from('users')
        .select('*', { count: 'exact', head: true });

      const { data: fundingData } = await supabase
        .from('ideas')
        .select('funding_raised');

      const totalFunding = fundingData?.reduce((sum, item) => sum + (item.funding_raised || 0), 0) || 0;

      setStats({
        total_triggers: triggerCount || 0,
        total_countries: uniqueCountries,
        total_builders: builderCount || 0,
        total_funding: totalFunding,
      });
    } catch (error) {
      console.error('Error loading stats:', error);
    }
  }

  const categories = ['idea', 'mobilization', 'build', 'knowledge', 'civic', 'crisis'];

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <LoadingSpinner size="lg" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-barlow-condensed font-bold text-bone uppercase tracking-wider">
          Global Innovation Map
        </h1>
        <p className="text-dim mt-2 font-barlow">
          Explore innovation happening around the world
        </p>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-steel p-4 border border-graphite">
          <div className="flex items-center space-x-2 mb-2">
            <Lightbulb className="h-4 w-4 text-fire" />
            <span className="text-xs font-barlow-condensed uppercase tracking-wider text-dim">
              Active Triggers
            </span>
          </div>
          <p className="text-2xl font-barlow-condensed font-bold text-bone">
            {stats.total_triggers}
          </p>
        </div>

        <div className="bg-steel p-4 border border-graphite">
          <div className="flex items-center space-x-2 mb-2">
            <Globe className="h-4 w-4 text-fire" />
            <span className="text-xs font-barlow-condensed uppercase tracking-wider text-dim">
              Countries
            </span>
          </div>
          <p className="text-2xl font-barlow-condensed font-bold text-bone">
            {stats.total_countries}
          </p>
        </div>

        <div className="bg-steel p-4 border border-graphite">
          <div className="flex items-center space-x-2 mb-2">
            <Users className="h-4 w-4 text-fire" />
            <span className="text-xs font-barlow-condensed uppercase tracking-wider text-dim">
              Builders
            </span>
          </div>
          <p className="text-2xl font-barlow-condensed font-bold text-bone">
            {stats.total_builders}
          </p>
        </div>

        <div className="bg-steel p-4 border border-graphite">
          <div className="flex items-center space-x-2 mb-2">
            <DollarSign className="h-4 w-4 text-fire" />
            <span className="text-xs font-barlow-condensed uppercase tracking-wider text-dim">
              Funding Raised
            </span>
          </div>
          <p className="text-2xl font-barlow-condensed font-bold text-bone">
            ${(stats.total_funding / 1000).toFixed(1)}K
          </p>
        </div>
      </div>

      <div className="bg-steel p-6 border border-graphite">
        <div className="flex flex-col md:flex-row gap-4 mb-6">
          <div className="flex items-center space-x-2 flex-1">
            <Filter className="h-4 w-4 text-dim" />
            <select
              value={selectedRegion}
              onChange={(e) => setSelectedRegion(e.target.value)}
              className="flex-1 bg-charcoal border border-graphite text-bone px-3 py-2 focus:outline-none focus:border-fire font-barlow"
            >
              <option value="all">All Regions</option>
              {regions.map((region) => (
                <option key={region.id} value={region.id}>
                  {region.name}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center space-x-2 flex-1">
            <Filter className="h-4 w-4 text-dim" />
            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="flex-1 bg-charcoal border border-graphite text-bone px-3 py-2 focus:outline-none focus:border-fire font-barlow"
            >
              <option value="all">All Categories</option>
              {categories.map((cat) => (
                <option key={cat} value={cat}>
                  {cat.charAt(0).toUpperCase() + cat.slice(1)}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="bg-charcoal border border-graphite p-8 min-h-[400px] relative">
          <div className="absolute inset-0 flex items-center justify-center opacity-20">
            <Globe className="h-48 w-48 text-fire" />
          </div>

          {ideas.length === 0 ? (
            <div className="relative z-10 flex flex-col items-center justify-center h-[384px] text-center">
              <MapPin className="h-16 w-16 text-dim mb-4 opacity-50" />
              <p className="text-mist font-barlow">No triggers found with location data</p>
              <p className="text-sm text-dim mt-2">
                Triggers will appear here once they include geographic information
              </p>
            </div>
          ) : (
            <div className="relative z-10 space-y-3 max-h-[400px] overflow-y-auto">
              {ideas.map((idea) => (
                <div
                  key={idea.id}
                  className="bg-steel p-4 border border-graphite hover:border-fire transition-colors"
                >
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <div className="flex items-center space-x-2">
                        <MapPin className="h-4 w-4 text-fire" />
                        <h3 className="font-barlow-condensed font-bold text-bone">
                          {idea.title}
                        </h3>
                      </div>
                      <div className="flex items-center space-x-4 mt-2 text-xs text-dim">
                        <span className="font-mono">
                          {idea.latitude?.toFixed(4)}, {idea.longitude?.toFixed(4)}
                        </span>
                        {idea.impact_score && (
                          <span className="text-fire font-barlow">
                            Impact: {idea.impact_score}
                          </span>
                        )}
                        {idea.funding_goal > 0 && (
                          <span className="text-spark font-barlow">
                            ${idea.funding_raised.toFixed(0)} / ${idea.funding_goal.toFixed(0)}
                          </span>
                        )}
                      </div>
                    </div>
                    <span className="text-xs px-2 py-1 bg-charcoal text-mist font-mono uppercase">
                      {idea.category}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
