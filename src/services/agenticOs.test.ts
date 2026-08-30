import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import {
  agentCan,
  boundedConfidence,
  deterministicValidationDecision,
  requireCapability,
} from '../../supabase/functions/_shared/agenticContracts';

describe('Agentic OS deterministic policy', () => {
  it('validates only evidence-backed, unblocked recommendations above threshold', () => {
    expect(deterministicValidationDecision(
      { claims: [{ claim: 'Demand exists', sourceUrl: 'https://example.test/study', sourceTitle: 'Study', support: 'supported' }], evidenceStrength: 0.86, missingEvidence: [] },
      { decision: 'validated', confidence: 0.82, reasons: ['Thresholds met'], missingEvidence: [] },
      { blocked: false, riskLevel: 'low', flags: [], rationale: [] },
    )).toMatchObject({ state: 'validated', confidence: 0.82 });
  });

  it('fails closed when evidence is missing or unsupported', () => {
    expect(deterministicValidationDecision(
      { claims: [{ claim: 'Demand exists', sourceUrl: null, sourceTitle: null, support: 'unverified' }], evidenceStrength: 0.9, missingEvidence: ['Independent demand study'] },
      { decision: 'validated', confidence: 0.9, reasons: [], missingEvidence: [] },
      { blocked: false, riskLevel: 'low', flags: [], rationale: [] },
    )).toMatchObject({ state: 'needs_evidence', missingEvidence: ['Independent demand study'] });
  });

  it('lets Sentinel block the transition deterministically', () => {
    expect(deterministicValidationDecision(
      { claims: [], evidenceStrength: 0.8, missingEvidence: [] },
      { decision: 'validated', confidence: 0.8, reasons: [], missingEvidence: [] },
      { blocked: true, riskLevel: 'high', flags: ['identity_risk'], rationale: ['Identity review required'] },
    )).toMatchObject({ state: 'rejected', riskFlags: ['identity_risk'] });
  });

  it('enforces least-privilege capabilities and bounded confidence', () => {
    expect(agentCan('pulse-signal', 'write:artifact:pulse')).toBe(true);
    expect(agentCan('pulse-signal', 'network:research')).toBe(false);
    expect(() => requireCapability('atlas-intake', 'block:transition')).toThrow('not permitted');
    expect(boundedConfidence(2)).toBe(1);
    expect(boundedConfidence(-1)).toBe(0);
  });
});
describe('Agentic OS migration contract', () => {
  const migration = readFileSync(resolve(process.cwd(), 'supabase/migrations/20260829000100_create_agentic_os_validation_slice.sql'), 'utf8');

  it('registers all active and reserved agents centrally', () => {
    for (const key of ['atlas-intake', 'evidence-research', 'pulse-signal', 'validation-judge', 'sentinel-risk', 'blueprint-solution', 'quinn-quality', 'bridge-ecosystem', 'piper-funding', 'orion-execution', 'aurora-impact', 'nova-knowledge', 'hermes-communications']) {
      expect(migration).toContain(`'${key}'`);
    }
  });

  it('persists prompts, immutable artifacts, lineage, policy, usage, and audit planes', () => {
    for (const table of ['agent_prompt_versions', 'agent_artifacts', 'artifact_edges', 'agent_policy_decisions', 'agent_model_usage', 'agent_audit_events']) {
      expect(migration).toContain(`public.${table}`);
    }
    expect(migration).toContain('Finalized agent artifacts are immutable');
    expect(migration).toContain('Service-role access required');
  });

  it('keeps the canonical idea status separate and seeds Workflow OS orchestration', () => {
    expect(migration).toContain('agentic_validation_state');
    expect(migration).toContain("'run_agentic_validation_slice'");
    expect(migration).toContain('finalize_agentic_validation');
    expect(migration).not.toContain("SET status=p_state");
  });
});
