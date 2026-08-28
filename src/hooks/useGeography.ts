import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';

interface Region {
  id: string;
  name: string;
  code: string;
}

interface Country {
  id: string;
  region_id: string;
  name: string;
  code: string;
}

interface State {
  id: string;
  country_id: string;
  name: string;
  code: string;
}

interface City {
  id: string;
  state_id: string;
  name: string;
  latitude: number | null;
  longitude: number | null;
}

export function useGeography() {
  const [regions, setRegions] = useState<Region[]>([]);
  const [countries, setCountries] = useState<Country[]>([]);
  const [states, setStates] = useState<State[]>([]);
  const [cities, setCities] = useState<City[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadRegions();
  }, []);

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
    } finally {
      setLoading(false);
    }
  }

  async function loadCountries(regionId?: string) {
    try {
      let query = supabase.from('countries').select('*').order('name');

      if (regionId) {
        query = query.eq('region_id', regionId);
      }

      const { data, error } = await query;
      if (error) throw error;
      setCountries(data || []);
    } catch (error) {
      console.error('Error loading countries:', error);
    }
  }

  async function loadStates(countryId?: string) {
    try {
      let query = supabase.from('states').select('*').order('name');

      if (countryId) {
        query = query.eq('country_id', countryId);
      }

      const { data, error } = await query;
      if (error) throw error;
      setStates(data || []);
    } catch (error) {
      console.error('Error loading states:', error);
    }
  }

  async function loadCities(stateId?: string) {
    try {
      let query = supabase.from('cities').select('*').order('name');

      if (stateId) {
        query = query.eq('state_id', stateId);
      }

      const { data, error } = await query;
      if (error) throw error;
      setCities(data || []);
    } catch (error) {
      console.error('Error loading cities:', error);
    }
  }

  return {
    regions,
    countries,
    states,
    cities,
    loading,
    loadCountries,
    loadStates,
    loadCities,
  };
}
