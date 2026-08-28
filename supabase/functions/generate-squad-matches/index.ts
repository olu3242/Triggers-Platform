import { createClient } from 'npm:@supabase/supabase-js@2.57.4';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-Client-Info, Apikey',
};

interface UserRow {
  id: string;
  name?: string;
  skills?: string[] | null;
  languages?: string[] | null;
  reputation?: number | null;
  role?: string | null;
  availability_status?: string | null;
  region_id?: string | null;
  country_id?: string | null;
  state_id?: string | null;
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, {
      status: 200,
      headers: corsHeaders,
    });
  }

  try {
    const { trigger_id, triggered_by } = await req.json();

    if (!trigger_id) {
      return new Response(
        JSON.stringify({ ok: false, error: 'trigger_id is required' }),
        {
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    const { data: criteria, error: criteriaError } = await supabase
      .from('squad_criteria')
      .select('*')
      .eq('trigger_id', trigger_id)
      .maybeSingle();

    if (criteriaError) throw criteriaError;

    if (!criteria) {
      return new Response(
        JSON.stringify({ ok: false, error: 'No squad criteria found for this trigger' }),
        {
          status: 404,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    const [rolesResult, skillsResult, langsResult, usersResult, existingSquadResult] = await Promise.all([
      supabase.from('squad_required_roles').select('*').eq('trigger_id', trigger_id),
      supabase.from('squad_required_skills').select('*').eq('trigger_id', trigger_id),
      supabase.from('squad_preferred_languages').select('*').eq('trigger_id', trigger_id),
      supabase.from('users').select('*'),
      supabase.from('squads').select('user_id').eq('trigger_id', trigger_id),
    ]);

    const roles = rolesResult.data || [];
    const skills = skillsResult.data || [];
    const langs = langsResult.data || [];
    const users = usersResult.data || [];
    const existingSquad = existingSquadResult.data || [];

    const existingMemberIds = new Set(existingSquad.map((m: any) => m.user_id));
    const requiredRoles = roles;
    const requiredSkills = skills;
    const preferredLangs = langs.map((l: any) => l.language_code);

    const matches: {
      trigger_id: string;
      user_id: string;
      match_score: number;
      match_reason: string;
      status: string;
    }[] = [];

    for (const user of users as UserRow[]) {
      if (existingMemberIds.has(user.id)) continue;

      let score = 0;
      const reasons: string[] = [];

      const rep = user.reputation ?? 0;
      if (rep >= (criteria.min_reputation ?? 0)) {
        score += 10;
        reasons.push('meets reputation threshold');
      }

      if ((user.availability_status || 'open') === 'open') {
        score += 5;
        reasons.push('available');
      }

      if (criteria.preferred_region_id && user.region_id === criteria.preferred_region_id) {
        score += 10;
        reasons.push('region match');
      }
      if (criteria.preferred_country_id && user.country_id === criteria.preferred_country_id) {
        score += 10;
        reasons.push('country match');
      }
      if (criteria.preferred_state_id && user.state_id === criteria.preferred_state_id) {
        score += 10;
        reasons.push('state match');
      }

      const userLangs = user.languages || [];
      const hasLangMatch = preferredLangs.some((lang) => userLangs.includes(lang));
      if (hasLangMatch && preferredLangs.length > 0) {
        score += 10;
        reasons.push('language match');
      }

      const userRole = (user.role || '').toLowerCase();
      const roleHit = requiredRoles.some((r: any) =>
        userRole.includes((r.role_name || '').toLowerCase())
      );
      if (roleHit) {
        score += 30;
        reasons.push('role match');
      }

      const userSkills = (user.skills || []).map((s) => s.toLowerCase());
      for (const s of requiredSkills) {
        const skillName = (s.skill_name || '').toLowerCase();
        const matched = userSkills.some((us) => us.includes(skillName));
        if (matched && s.required) {
          score += 25;
          reasons.push(`required skill: ${s.skill_name}`);
        } else if (matched && !s.required) {
          score += 10;
          reasons.push(`optional skill: ${s.skill_name}`);
        }
      }

      if (score > 0) {
        matches.push({
          trigger_id,
          user_id: user.id,
          match_score: score,
          match_reason: reasons.join(', '),
          status: 'suggested',
        });
      }
    }

    matches.sort((a, b) => b.match_score - a.match_score);
    const topMatches = matches.slice(0, 20);

    await supabase.from('squad_candidate_matches').delete().eq('trigger_id', trigger_id);

    if (topMatches.length > 0) {
      const { error: insertError } = await supabase.from('squad_candidate_matches').insert(topMatches);
      if (insertError) throw insertError;
    }

    await supabase
      .from('innovation_triggers')
      .update({ squad_status: 'matching' })
      .eq('id', trigger_id);

    await supabase.from('automation_runs').insert([
      {
        job_key: 'generate-squad-matches',
        category: 'squad',
        status: 'success',
        records_affected: topMatches.length,
        result_message: `Generated ${topMatches.length} squad candidate matches.`,
        completed_at: new Date().toISOString(),
        triggered_by,
      },
    ]);

    return new Response(
      JSON.stringify({
        ok: true,
        trigger_id,
        matches_generated: topMatches.length,
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (error) {
    console.error('Squad matching error:', error);
    return new Response(
      JSON.stringify({
        ok: false,
        error: error instanceof Error ? error.message : 'Unknown error',
      }),
      {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );
  }
});
