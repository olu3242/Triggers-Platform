import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';

interface SquadCriteria {
  id: string;
  trigger_id: string;
  min_reputation: number;
  max_members: number;
  preferred_region_id: string | null;
  preferred_country_id: string | null;
  preferred_state_id: string | null;
  created_at: string;
}

interface RequiredRole {
  id: string;
  trigger_id: string;
  role_name: string;
  required: boolean;
  priority: number;
}

interface RequiredSkill {
  id: string;
  trigger_id: string;
  skill_name: string;
  required: boolean;
  priority: number;
}

interface PreferredLanguage {
  id: string;
  trigger_id: string;
  language_code: string;
}

interface CandidateMatch {
  id: string;
  trigger_id: string;
  user_id: string;
  match_score: number;
  match_reason: string;
  status: string;
  created_at: string;
  users?: {
    id: string;
    name: string;
    email: string;
    role: string;
    reputation: number;
  };
}

export function useSquadCriteria(triggerId: string | null) {
  const [criteria, setCriteria] = useState<SquadCriteria | null>(null);
  const [roles, setRoles] = useState<RequiredRole[]>([]);
  const [skills, setSkills] = useState<RequiredSkill[]>([]);
  const [languages, setLanguages] = useState<PreferredLanguage[]>([]);
  const [candidates, setCandidates] = useState<CandidateMatch[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadSquadData = async () => {
    if (!triggerId) {
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      setError(null);

      const [criteriaRes, rolesRes, skillsRes, langsRes, candidatesRes] = await Promise.all([
        supabase.from('squad_criteria').select('*').eq('trigger_id', triggerId).maybeSingle(),
        supabase.from('squad_required_roles').select('*').eq('trigger_id', triggerId).order('priority'),
        supabase.from('squad_required_skills').select('*').eq('trigger_id', triggerId).order('priority'),
        supabase.from('squad_preferred_languages').select('*').eq('trigger_id', triggerId),
        supabase.from('squad_candidate_matches').select('*, users(id, name, email, role, reputation)').eq('trigger_id', triggerId).order('match_score', { ascending: false }),
      ]);

      if (criteriaRes.error) throw criteriaRes.error;
      if (rolesRes.error) throw rolesRes.error;
      if (skillsRes.error) throw skillsRes.error;
      if (langsRes.error) throw langsRes.error;
      if (candidatesRes.error) throw candidatesRes.error;

      setCriteria(criteriaRes.data);
      setRoles(rolesRes.data || []);
      setSkills(skillsRes.data || []);
      setLanguages(langsRes.data || []);
      setCandidates(candidatesRes.data || []);
    } catch (err) {
      console.error('Error loading squad data:', err);
      setError(err instanceof Error ? err.message : 'Failed to load squad data');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadSquadData();
  }, [triggerId]);

  const saveCriteria = async (data: Partial<SquadCriteria>) => {
    if (!triggerId) throw new Error('No trigger ID provided');

    const { error: saveError } = await supabase
      .from('squad_criteria')
      .upsert({
        trigger_id: triggerId,
        ...data,
      });

    if (saveError) throw saveError;
    await loadSquadData();
  };

  const addRole = async (roleName: string, required: boolean = true, priority: number = 1) => {
    if (!triggerId) throw new Error('No trigger ID provided');

    const { error: addError } = await supabase.from('squad_required_roles').insert({
      trigger_id: triggerId,
      role_name: roleName,
      required,
      priority,
    });

    if (addError) throw addError;
    await loadSquadData();
  };

  const removeRole = async (roleId: string) => {
    const { error: removeError } = await supabase
      .from('squad_required_roles')
      .delete()
      .eq('id', roleId);

    if (removeError) throw removeError;
    await loadSquadData();
  };

  const addSkill = async (skillName: string, required: boolean = true, priority: number = 1) => {
    if (!triggerId) throw new Error('No trigger ID provided');

    const { error: addError } = await supabase.from('squad_required_skills').insert({
      trigger_id: triggerId,
      skill_name: skillName,
      required,
      priority,
    });

    if (addError) throw addError;
    await loadSquadData();
  };

  const removeSkill = async (skillId: string) => {
    const { error: removeError } = await supabase
      .from('squad_required_skills')
      .delete()
      .eq('id', skillId);

    if (removeError) throw removeError;
    await loadSquadData();
  };

  const addLanguage = async (languageCode: string) => {
    if (!triggerId) throw new Error('No trigger ID provided');

    const { error: addError } = await supabase.from('squad_preferred_languages').insert({
      trigger_id: triggerId,
      language_code: languageCode,
    });

    if (addError) throw addError;
    await loadSquadData();
  };

  const removeLanguage = async (languageId: string) => {
    const { error: removeError } = await supabase
      .from('squad_preferred_languages')
      .delete()
      .eq('id', languageId);

    if (removeError) throw removeError;
    await loadSquadData();
  };

  const refreshMatches = async (userId: string) => {
    if (!triggerId) throw new Error('No trigger ID provided');

    const response = await fetch(
      `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/refresh-squad-matches`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${import.meta.env.VITE_SUPABASE_ANON_KEY}`,
        },
        body: JSON.stringify({
          trigger_id: triggerId,
          triggered_by: userId,
        }),
      }
    );

    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.error || 'Failed to refresh matches');
    }

    await loadSquadData();
    return response.json();
  };

  const sendInvites = async (userId: string, limit: number = 5) => {
    if (!triggerId) throw new Error('No trigger ID provided');

    const response = await fetch(
      `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/send-squad-invites`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${import.meta.env.VITE_SUPABASE_ANON_KEY}`,
        },
        body: JSON.stringify({
          trigger_id: triggerId,
          invited_by: userId,
          limit,
        }),
      }
    );

    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.error || 'Failed to send invites');
    }

    await loadSquadData();
    return response.json();
  };

  return {
    criteria,
    roles,
    skills,
    languages,
    candidates,
    loading,
    error,
    saveCriteria,
    addRole,
    removeRole,
    addSkill,
    removeSkill,
    addLanguage,
    removeLanguage,
    refreshMatches,
    sendInvites,
    refresh: loadSquadData,
  };
}
