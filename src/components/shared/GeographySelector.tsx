import { useState, useEffect } from 'react';
import { useGeography } from '../../hooks/useGeography';

interface GeographySelectorProps {
  onSelect: (data: {
    regionId: string;
    countryId: string;
    stateId: string;
    cityId: string;
  }) => void;
  initialValues?: {
    regionId?: string;
    countryId?: string;
    stateId?: string;
    cityId?: string;
  };
}

export function GeographySelector({ onSelect, initialValues }: GeographySelectorProps) {
  const { regions, countries, states, cities, loading, loadCountries, loadStates, loadCities } = useGeography();
  const [selectedRegion, setSelectedRegion] = useState(initialValues?.regionId || '');
  const [selectedCountry, setSelectedCountry] = useState(initialValues?.countryId || '');
  const [selectedState, setSelectedState] = useState(initialValues?.stateId || '');
  const [selectedCity, setSelectedCity] = useState(initialValues?.cityId || '');

  useEffect(() => {
    if (selectedRegion) {
      loadCountries(selectedRegion);
    }
  }, [selectedRegion]);

  useEffect(() => {
    if (selectedCountry) {
      loadStates(selectedCountry);
    }
  }, [selectedCountry]);

  useEffect(() => {
    if (selectedState) {
      loadCities(selectedState);
    }
  }, [selectedState]);

  useEffect(() => {
    onSelect({
      regionId: selectedRegion,
      countryId: selectedCountry,
      stateId: selectedState,
      cityId: selectedCity,
    });
  }, [selectedRegion, selectedCountry, selectedState, selectedCity]);

  if (loading) {
    return <div className="text-sm text-dim font-barlow">Loading geography data...</div>;
  }

  return (
    <div className="space-y-4">
      <div>
        <label className="block text-sm font-barlow-condensed font-medium text-dim mb-2 uppercase tracking-wider">
          Region
        </label>
        <select
          value={selectedRegion}
          onChange={(e) => {
            setSelectedRegion(e.target.value);
            setSelectedCountry('');
            setSelectedState('');
            setSelectedCity('');
          }}
          className="w-full px-4 py-3 bg-steel border border-graphite text-bone focus:border-fire focus:outline-none font-barlow"
        >
          <option value="">Select a region</option>
          {regions.map((region) => (
            <option key={region.id} value={region.id}>
              {region.name}
            </option>
          ))}
        </select>
      </div>

      {selectedRegion && countries.length > 0 && (
        <div>
          <label className="block text-sm font-barlow-condensed font-medium text-dim mb-2 uppercase tracking-wider">
            Country
          </label>
          <select
            value={selectedCountry}
            onChange={(e) => {
              setSelectedCountry(e.target.value);
              setSelectedState('');
              setSelectedCity('');
            }}
            className="w-full px-4 py-3 bg-steel border border-graphite text-bone focus:border-fire focus:outline-none font-barlow"
          >
            <option value="">Select a country</option>
            {countries.map((country) => (
              <option key={country.id} value={country.id}>
                {country.name}
              </option>
            ))}
          </select>
        </div>
      )}

      {selectedCountry && states.length > 0 && (
        <div>
          <label className="block text-sm font-barlow-condensed font-medium text-dim mb-2 uppercase tracking-wider">
            State / Province
          </label>
          <select
            value={selectedState}
            onChange={(e) => {
              setSelectedState(e.target.value);
              setSelectedCity('');
            }}
            className="w-full px-4 py-3 bg-steel border border-graphite text-bone focus:border-fire focus:outline-none font-barlow"
          >
            <option value="">Select a state</option>
            {states.map((state) => (
              <option key={state.id} value={state.id}>
                {state.name}
              </option>
            ))}
          </select>
        </div>
      )}

      {selectedState && cities.length > 0 && (
        <div>
          <label className="block text-sm font-barlow-condensed font-medium text-dim mb-2 uppercase tracking-wider">
            City
          </label>
          <select
            value={selectedCity}
            onChange={(e) => setSelectedCity(e.target.value)}
            className="w-full px-4 py-3 bg-steel border border-graphite text-bone focus:border-fire focus:outline-none font-barlow"
          >
            <option value="">Select a city</option>
            {cities.map((city) => (
              <option key={city.id} value={city.id}>
                {city.name}
              </option>
            ))}
          </select>
        </div>
      )}
    </div>
  );
}
