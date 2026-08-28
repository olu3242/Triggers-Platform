import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import {
  conditionsMatch,
  exponentialBackoffSeconds,
  safeRuntimeError,
  withTimeout,
} from '../../supabase/functions/_shared/workflowRuntime';

describe('Workflow OS runtime policy', () => {
  const input = {
    event: { event_type: 'idea.momentum_changed' },
    payload: { current: 12, category: 'civic', visible: true },
  };

  it('evaluates declarative all/any conditions deterministically', () => {
    expect(conditionsMatch(input, {
      all: [
        { path: 'payload.current', operator: 'gte', value: 10 },
        { path: 'payload.visible', value: true },
      ],
      any: [
        { path: 'payload.category', value: 'health' },
        { path: 'payload.category', value: 'civic' },
      ],
    })).toBe(true);
    expect(conditionsMatch(input, {
      all: [{ path: 'payload.current', operator: 'lt', value: 10 }],
    })).toBe(false);
  });

  it('uses bounded exponential retry backoff', () => {
    expect(exponentialBackoffSeconds(1, 5, 60)).toBe(5);
    expect(exponentialBackoffSeconds(4, 5, 60)).toBe(40);
    expect(exponentialBackoffSeconds(20, 5, 60)).toBe(60);
  });

  it('turns timeouts and unknown failures into safe structured errors', async () => {
    await expect(withTimeout(new Promise(() => undefined), 5)).rejects.toThrow('timed out');
    expect(safeRuntimeError({ code: 'RATE_LIMITED', message: 'Try later' })).toEqual({
      code: 'RATE_LIMITED',
      message: 'Try later',
    });
    expect(safeRuntimeError('secret internal value')).toEqual({
      code: 'WORKFLOW_ACTION_FAILED',
      message: 'Workflow action failed',
    });
  });
});

describe('Workflow OS migration contract', () => {
  const migration = readFileSync(
    resolve(process.cwd(), 'supabase/migrations/20260828000300_create_workflow_os_runtime.sql'),
    'utf8',
  );

  it('persists the event, execution, effect, dead-letter, metric, and recommendation planes', () => {
    for (const table of [
      'domain_events', 'workflow_definitions', 'workflow_actions', 'workflow_executions',
      'workflow_action_runs', 'workflow_dead_letters', 'workflow_effects', 'growth_events',
      'next_best_actions', 'workflow_rate_limits',
    ]) expect(migration).toContain(`CREATE TABLE IF NOT EXISTS public.${table}`);
    for (const status of ['queued', 'running', 'succeeded', 'retrying', 'failed', 'dead_letter', 'cancelled']) {
      expect(migration).toContain(`'${status}'`);
    }
  });

  it('wires the lifecycle through learning, sharing, and referral activation', () => {
    for (const event of [
      'idea.submitted', 'vote.upward_cast', 'conviction.changed', 'idea.double_triggered',
      'prime_time.completed', 'squad.member_joined', 'milestone.completed',
      'knowledge.published', 'success_story.approved', 'share.recorded', 'referral.activated',
    ]) expect(migration).toContain(event);
  });

  it('keeps privileged runtime mutation off normal client roles', () => {
    expect(migration).toContain('Service-role access required');
    expect(migration).toContain('Admin access required');
    expect(migration).toContain('FROM PUBLIC, anon, authenticated');
    expect(migration).toContain('set_entity_owner_next_action_if_zero_engagement');
    expect(migration).toContain('workflow_rate_limits');
  });
});
