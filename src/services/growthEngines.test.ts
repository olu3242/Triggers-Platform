import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

describe('Growth Engine migration contract', () => {
  const migration = readFileSync(resolve(process.cwd(),'supabase/migrations/20260830000100_harden_growth_engines.sql'),'utf8');

  it('derives actors from auth and serializes same-user commands', () => {
    expect(migration).toContain('v_actor uuid := auth.uid()');
    expect(migration).toContain('pg_advisory_xact_lock');
    expect(migration).not.toMatch(/p_user_id\s+uuid/i);
  });

  it('owns counters in the database and never promotes validation from votes', () => {
    expect(migration).toContain('reconcile_community_signal_counts');
    expect(migration).not.toMatch(/agentic_validation_state\s*=/i);
    expect(migration).not.toMatch(/status\s*=\s*['"]validated['"]/i);
  });

  it('uses opaque referral codes, hashed invite tokens, and idempotent rewards', () => {
    expect(migration).toContain("'^TRG-[A-F0-9]{16}$'");
    expect(migration).toContain("extensions.digest(v_token,'sha256')");
    expect(migration).toContain('referral_reward_entitlements');
    expect(migration).toContain('ON CONFLICT(referral_id) DO NOTHING');
  });

  it('registers growth events with the existing Workflow OS', () => {
    for (const event of ['vote.changed','vote.retracted','referral.attributed','referral.qualified','invitation.created','invitation.accepted']) {
      expect(migration).toContain(event);
    }
    expect(migration).toContain('public.enqueue_domain_event');
  });
});
