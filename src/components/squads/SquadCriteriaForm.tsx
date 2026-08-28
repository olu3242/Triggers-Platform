import { useState } from 'react';
import { Users, Award, Globe, X, Plus } from 'lucide-react';
import { useGeography } from '../../hooks/useGeography';

interface SquadCriteriaFormProps {
  criteria: {
    min_reputation: number;
    max_members: number;
    preferred_region_id: string | null;
    preferred_country_id: string | null;
    preferred_state_id: string | null;
  } | null;
  roles: Array<{ id: string; role_name: string; required: boolean }>;
  skills: Array<{ id: string; skill_name: string; required: boolean }>;
  languages: Array<{ id: string; language_code: string }>;
  onSaveCriteria: (data: any) => Promise<void>;
  onAddRole: (name: string, required: boolean) => Promise<void>;
  onRemoveRole: (id: string) => Promise<void>;
  onAddSkill: (name: string, required: boolean) => Promise<void>;
  onRemoveSkill: (id: string) => Promise<void>;
  onAddLanguage: (code: string) => Promise<void>;
  onRemoveLanguage: (id: string) => Promise<void>;
}

export default function SquadCriteriaForm({
  criteria,
  roles,
  skills,
  languages,
  onSaveCriteria,
  onAddRole,
  onRemoveRole,
  onAddSkill,
  onRemoveSkill,
  onAddLanguage,
  onRemoveLanguage,
}: SquadCriteriaFormProps) {
  const { regions, countries, states } = useGeography();

  const [minReputation, setMinReputation] = useState(criteria?.min_reputation || 0);
  const [maxMembers, setMaxMembers] = useState(criteria?.max_members || 8);
  const [selectedRegion, setSelectedRegion] = useState(criteria?.preferred_region_id || '');
  const [selectedCountry, setSelectedCountry] = useState(criteria?.preferred_country_id || '');
  const [selectedState, setSelectedState] = useState(criteria?.preferred_state_id || '');

  const [newRole, setNewRole] = useState('');
  const [roleRequired, setRoleRequired] = useState(true);
  const [newSkill, setNewSkill] = useState('');
  const [skillRequired, setSkillRequired] = useState(true);
  const [newLanguage, setNewLanguage] = useState('');

  const [saving, setSaving] = useState(false);

  const handleSaveBasics = async () => {
    setSaving(true);
    try {
      await onSaveCriteria({
        min_reputation: minReputation,
        max_members: maxMembers,
        preferred_region_id: selectedRegion || null,
        preferred_country_id: selectedCountry || null,
        preferred_state_id: selectedState || null,
      });
    } finally {
      setSaving(false);
    }
  };

  const handleAddRole = async () => {
    if (!newRole.trim()) return;
    await onAddRole(newRole.trim(), roleRequired);
    setNewRole('');
    setRoleRequired(true);
  };

  const handleAddSkill = async () => {
    if (!newSkill.trim()) return;
    await onAddSkill(newSkill.trim(), skillRequired);
    setNewSkill('');
    setSkillRequired(true);
  };

  const handleAddLanguage = async () => {
    if (!newLanguage.trim()) return;
    await onAddLanguage(newLanguage.trim());
    setNewLanguage('');
  };

  return (
    <div className="bg-slate-900/50 rounded-xl border border-slate-700/50 p-6 space-y-6">
      <div>
        <h3 className="text-lg font-semibold text-white mb-1">Squad Criteria</h3>
        <p className="text-sm text-slate-400">Define the ideal team composition for this trigger</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div>
          <label className="block text-sm font-medium text-slate-300 mb-2">
            <Award className="w-4 h-4 inline mr-1.5" />
            Minimum Reputation
          </label>
          <input
            type="number"
            value={minReputation}
            onChange={(e) => setMinReputation(parseInt(e.target.value) || 0)}
            className="w-full px-4 py-2 bg-slate-800 border border-slate-700 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
            min="0"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-slate-300 mb-2">
            <Users className="w-4 h-4 inline mr-1.5" />
            Maximum Members
          </label>
          <input
            type="number"
            value={maxMembers}
            onChange={(e) => setMaxMembers(parseInt(e.target.value) || 8)}
            className="w-full px-4 py-2 bg-slate-800 border border-slate-700 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
            min="1"
            max="20"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div>
          <label className="block text-sm font-medium text-slate-300 mb-2">
            <Globe className="w-4 h-4 inline mr-1.5" />
            Preferred Region
          </label>
          <select
            value={selectedRegion}
            onChange={(e) => setSelectedRegion(e.target.value)}
            className="w-full px-4 py-2 bg-slate-800 border border-slate-700 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="">Any Region</option>
            {regions.map((region) => (
              <option key={region.id} value={region.id}>
                {region.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-sm font-medium text-slate-300 mb-2">Preferred Country</label>
          <select
            value={selectedCountry}
            onChange={(e) => setSelectedCountry(e.target.value)}
            className="w-full px-4 py-2 bg-slate-800 border border-slate-700 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
            disabled={!selectedRegion}
          >
            <option value="">Any Country</option>
            {countries
              .filter((c) => c.region_id === selectedRegion)
              .map((country) => (
                <option key={country.id} value={country.id}>
                  {country.name}
                </option>
              ))}
          </select>
        </div>

        <div>
          <label className="block text-sm font-medium text-slate-300 mb-2">Preferred State</label>
          <select
            value={selectedState}
            onChange={(e) => setSelectedState(e.target.value)}
            className="w-full px-4 py-2 bg-slate-800 border border-slate-700 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
            disabled={!selectedCountry}
          >
            <option value="">Any State</option>
            {states
              .filter((s) => s.country_id === selectedCountry)
              .map((state) => (
                <option key={state.id} value={state.id}>
                  {state.name}
                </option>
              ))}
          </select>
        </div>
      </div>

      <button
        onClick={handleSaveBasics}
        disabled={saving}
        className="px-4 py-2 bg-blue-600 hover:bg-blue-700 disabled:bg-blue-600/50 text-white rounded-lg transition-colors"
      >
        {saving ? 'Saving...' : 'Save Basic Criteria'}
      </button>

      <div className="border-t border-slate-700/50 pt-6">
        <h4 className="text-md font-semibold text-white mb-4">Required Roles</h4>
        <div className="space-y-3">
          {roles.map((role) => (
            <div key={role.id} className="flex items-center justify-between p-3 bg-slate-800/50 rounded-lg">
              <div>
                <span className="text-white font-medium">{role.role_name}</span>
                {role.required && (
                  <span className="ml-2 text-xs px-2 py-0.5 bg-rose-500/20 text-rose-300 rounded">Required</span>
                )}
              </div>
              <button
                onClick={() => onRemoveRole(role.id)}
                className="p-1.5 hover:bg-slate-700 rounded transition-colors"
              >
                <X className="w-4 h-4 text-slate-400" />
              </button>
            </div>
          ))}

          <div className="flex gap-2">
            <input
              type="text"
              value={newRole}
              onChange={(e) => setNewRole(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleAddRole()}
              placeholder="Add role (e.g., AI Engineer)"
              className="flex-1 px-4 py-2 bg-slate-800 border border-slate-700 rounded-lg text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            <label className="flex items-center gap-2 px-3 bg-slate-800 border border-slate-700 rounded-lg">
              <input
                type="checkbox"
                checked={roleRequired}
                onChange={(e) => setRoleRequired(e.target.checked)}
                className="rounded"
              />
              <span className="text-sm text-slate-300">Required</span>
            </label>
            <button
              onClick={handleAddRole}
              className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors"
            >
              <Plus className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      <div className="border-t border-slate-700/50 pt-6">
        <h4 className="text-md font-semibold text-white mb-4">Required Skills</h4>
        <div className="space-y-3">
          {skills.map((skill) => (
            <div key={skill.id} className="flex items-center justify-between p-3 bg-slate-800/50 rounded-lg">
              <div>
                <span className="text-white font-medium">{skill.skill_name}</span>
                {skill.required && (
                  <span className="ml-2 text-xs px-2 py-0.5 bg-rose-500/20 text-rose-300 rounded">Required</span>
                )}
              </div>
              <button
                onClick={() => onRemoveSkill(skill.id)}
                className="p-1.5 hover:bg-slate-700 rounded transition-colors"
              >
                <X className="w-4 h-4 text-slate-400" />
              </button>
            </div>
          ))}

          <div className="flex gap-2">
            <input
              type="text"
              value={newSkill}
              onChange={(e) => setNewSkill(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleAddSkill()}
              placeholder="Add skill (e.g., Machine Learning)"
              className="flex-1 px-4 py-2 bg-slate-800 border border-slate-700 rounded-lg text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            <label className="flex items-center gap-2 px-3 bg-slate-800 border border-slate-700 rounded-lg">
              <input
                type="checkbox"
                checked={skillRequired}
                onChange={(e) => setSkillRequired(e.target.checked)}
                className="rounded"
              />
              <span className="text-sm text-slate-300">Required</span>
            </label>
            <button
              onClick={handleAddSkill}
              className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors"
            >
              <Plus className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      <div className="border-t border-slate-700/50 pt-6">
        <h4 className="text-md font-semibold text-white mb-4">Preferred Languages</h4>
        <div className="space-y-3">
          <div className="flex flex-wrap gap-2">
            {languages.map((lang) => (
              <div
                key={lang.id}
                className="flex items-center gap-2 px-3 py-1.5 bg-slate-800 rounded-lg"
              >
                <span className="text-white text-sm">{lang.language_code}</span>
                <button
                  onClick={() => onRemoveLanguage(lang.id)}
                  className="p-0.5 hover:bg-slate-700 rounded transition-colors"
                >
                  <X className="w-3 h-3 text-slate-400" />
                </button>
              </div>
            ))}
          </div>

          <div className="flex gap-2">
            <input
              type="text"
              value={newLanguage}
              onChange={(e) => setNewLanguage(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleAddLanguage()}
              placeholder="Add language code (e.g., en, es, fr)"
              className="flex-1 px-4 py-2 bg-slate-800 border border-slate-700 rounded-lg text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            <button
              onClick={handleAddLanguage}
              className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors"
            >
              <Plus className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
