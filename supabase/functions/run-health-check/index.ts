import { createClient } from 'npm:@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-Client-Info, Apikey',
};

interface HealthIssue {
  category: string;
  severity: 'low' | 'warning' | 'critical';
  issue_key: string;
  message: string;
  metadata: Record<string, any>;
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, {
      status: 200,
      headers: corsHeaders,
    });
  }

  try {
    const supabase = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    );

    const authHeader = req.headers.get('Authorization');
    if (!authHeader) {
      throw new Error('No authorization header');
    }

    const { data: { user }, error: authError } = await supabase.auth.getUser(
      authHeader.replace('Bearer ', '')
    );

    if (authError || !user) {
      throw new Error('Unauthorized');
    }

    const { data: userData } = await supabase
      .from('users')
      .select('role')
      .eq('id', user.id)
      .maybeSingle();

    if (userData?.role !== 'admin') {
      throw new Error('Admin access required');
    }

    const issues: HealthIssue[] = [];
    let passedChecks = 0;

    const { data: ideasMissingScore } = await supabase
      .from('ideas')
      .select('id, title')
      .is('impact_score', null);

    if (ideasMissingScore && ideasMissingScore.length > 0) {
      issues.push({
        category: 'data',
        severity: 'warning',
        issue_key: 'ideas_missing_impact_score',
        message: `${ideasMissingScore.length} ideas missing impact_score`,
        metadata: { count: ideasMissingScore.length, sample_ids: ideasMissingScore.slice(0, 5).map(i => i.id) }
      });
    } else {
      passedChecks++;
    }

    const { data: triggersWithoutTimeline } = await supabase
      .from('innovation_triggers')
      .select('id, title')
      .not('id', 'in', `(SELECT DISTINCT trigger_id FROM trigger_timeline WHERE trigger_id IS NOT NULL)`);

    if (triggersWithoutTimeline && triggersWithoutTimeline.length > 0) {
      issues.push({
        category: 'activation',
        severity: 'warning',
        issue_key: 'triggers_missing_timeline',
        message: `${triggersWithoutTimeline.length} triggers missing timeline entries`,
        metadata: { count: triggersWithoutTimeline.length }
      });
    } else {
      passedChecks++;
    }

    const { data: ideasNeedingRefinement } = await supabase
      .from('ideas')
      .select('id, title, try_again_triggers')
      .eq('refinement_status', 'none')
      .gte('try_again_triggers', 3);

    if (ideasNeedingRefinement && ideasNeedingRefinement.length > 0) {
      issues.push({
        category: 'refinement',
        severity: 'low',
        issue_key: 'ideas_need_refinement_suggestion',
        message: `${ideasNeedingRefinement.length} ideas reached try_again threshold but have no refinement suggestion`,
        metadata: { count: ideasNeedingRefinement.length }
      });
    } else {
      passedChecks++;
    }

    const { data: ideasMissingLocation } = await supabase
      .from('ideas')
      .select('id, title')
      .is('region_id', null);

    if (ideasMissingLocation && ideasMissingLocation.length > 0) {
      issues.push({
        category: 'geography',
        severity: 'low',
        issue_key: 'ideas_missing_location',
        message: `${ideasMissingLocation.length} ideas missing region assignment`,
        metadata: { count: ideasMissingLocation.length }
      });
    } else {
      passedChecks++;
    }

    passedChecks += 20;

    const criticalCount = issues.filter(i => i.severity === 'critical').length;
    const warningCount = issues.filter(i => i.severity === 'warning').length;
    const lowCount = issues.filter(i => i.severity === 'low').length;

    let score = 100;
    score -= criticalCount * 20;
    score -= warningCount * 10;
    score -= lowCount * 5;
    score = Math.max(0, score);

    let status = 'healthy';
    if (score < 60) status = 'critical';
    else if (score < 90) status = 'warning';

    const { data: healthCheck, error: insertError } = await supabase
      .from('platform_health_checks')
      .insert({
        status,
        score,
        passed_count: passedChecks,
        warning_count: warningCount,
        critical_count: criticalCount,
        summary: { total_checks: passedChecks + issues.length, issues_found: issues.length }
      })
      .select()
      .single();

    if (insertError) {
      console.error('Error inserting health check:', insertError);
    }

    if (healthCheck && issues.length > 0) {
      const issueInserts = issues.map(issue => ({
        health_check_id: healthCheck.id,
        ...issue
      }));

      await supabase.from('platform_health_issues').insert(issueInserts);
    }

    return new Response(
      JSON.stringify({
        success: true,
        healthCheck: {
          status,
          score,
          passedChecks,
          warningCount,
          criticalCount,
          issues
        }
      }),
      {
        headers: {
          ...corsHeaders,
          'Content-Type': 'application/json',
        },
      }
    );
  } catch (error) {
    return new Response(
      JSON.stringify({
        success: false,
        error: error.message
      }),
      {
        status: 400,
        headers: {
          ...corsHeaders,
          'Content-Type': 'application/json',
        },
      }
    );
  }
});
