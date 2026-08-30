import { generateText, jsonSchema, Output } from 'npm:ai@7.0.84';
import {
  type ActiveAgentKey,
  type AtlasArtifact,
  boundedConfidence,
  deterministicValidationDecision,
  type EvidenceArtifact,
  isRecord,
  type PulseArtifact,
  requireCapability,
  type SentinelArtifact,
  type ValidationArtifact,
} from './agenticContracts.ts';

type Service = any;

interface RuntimeContext {
  service: Service;
  execution: { id: string; event_id: string; correlation_id: string; dry_run: boolean };
  event: { id: string; entity_id: string; event_type: string; payload: Record<string, unknown>; actor_id?: string | null };
}

const SCHEMAS = {
  atlas: jsonSchema<AtlasArtifact>({ type: 'object', additionalProperties: false, required: ['summary', 'problem', 'stakeholders', 'assumptions', 'proposedEnrichment'], properties: { summary: { type: 'string' }, problem: { type: 'string' }, stakeholders: { type: 'array', items: { type: 'string' } }, assumptions: { type: 'array', items: { type: 'string' } }, proposedEnrichment: { type: 'array', items: { type: 'string' } } } }),
  evidence: jsonSchema<EvidenceArtifact>({ type: 'object', additionalProperties: false, required: ['claims', 'evidenceStrength', 'missingEvidence'], properties: { claims: { type: 'array', items: { type: 'object', additionalProperties: false, required: ['claim', 'sourceUrl', 'sourceTitle', 'support'], properties: { claim: { type: 'string' }, sourceUrl: { type: ['string', 'null'] }, sourceTitle: { type: ['string', 'null'] }, support: { type: 'string', enum: ['supported', 'unverified', 'contradicted'] } } } }, evidenceStrength: { type: 'number', minimum: 0, maximum: 1 }, missingEvidence: { type: 'array', items: { type: 'string' } } } }),
  pulse: jsonSchema<PulseArtifact>({ type: 'object', additionalProperties: false, required: ['signals', 'sentiment', 'confidence'], properties: { signals: { type: 'array', items: { type: 'string' } }, sentiment: { type: 'string', enum: ['positive', 'mixed', 'negative', 'unknown'] }, confidence: { type: 'number', minimum: 0, maximum: 1 } } }),
  validation: jsonSchema<ValidationArtifact>({ type: 'object', additionalProperties: false, required: ['decision', 'confidence', 'reasons', 'missingEvidence'], properties: { decision: { type: 'string', enum: ['validated', 'needs_evidence', 'rejected'] }, confidence: { type: 'number', minimum: 0, maximum: 1 }, reasons: { type: 'array', items: { type: 'string' } }, missingEvidence: { type: 'array', items: { type: 'string' } } } }),
  sentinel: jsonSchema<SentinelArtifact>({ type: 'object', additionalProperties: false, required: ['blocked', 'riskLevel', 'flags', 'rationale'], properties: { blocked: { type: 'boolean' }, riskLevel: { type: 'string', enum: ['low', 'medium', 'high', 'critical'] }, flags: { type: 'array', items: { type: 'string' } }, rationale: { type: 'array', items: { type: 'string' } } } }),
};

export async function runAgenticValidationSlice(context: RuntimeContext): Promise<Record<string, unknown>> {
  const { service, execution, event } = context;
  if (!event.entity_id) throw new Error('Agentic validation requires an idea entity');
  if (execution.dry_run) return { dry_run: true, agents: 5, final_state: 'needs_evidence' };

  const { data: idea, error: ideaError } = await service.from('ideas').select('*').eq('id', event.entity_id).single();
  if (ideaError) throw ideaError;
  const baseInput = { idea: { id: idea.id, title: idea.title, description: idea.description, category: idea.category, problem_statement: idea.problem_statement, solution_approach: idea.solution_approach, expected_outcomes: idea.expected_outcomes } };

  const atlas = await runAgent<AtlasArtifact>(context, 'atlas-intake', 'TriggerAssessment.v1', 'write:artifact:intake', baseInput, SCHEMAS.atlas, fallbackAtlas(idea));
  const [evidence, pulse] = await Promise.all([
    runAgent<EvidenceArtifact>(context, 'evidence-research', 'EvidencePack.v1', 'write:artifact:evidence', { ...baseInput, atlas }, SCHEMAS.evidence, fallbackEvidence()),
    runAgent<PulseArtifact>(context, 'pulse-signal', 'CommunitySignalSnapshot.v1', 'write:artifact:pulse', { ...baseInput, atlas }, SCHEMAS.pulse, fallbackPulse()),
  ]);
  const validation = await runAgent<ValidationArtifact>(context, 'validation-judge', 'ValidationAssessment.v1', 'write:artifact:validation', { ...baseInput, atlas, evidence, pulse }, SCHEMAS.validation, fallbackValidation(evidence));
  const sentinel = await runAgent<SentinelArtifact>(context, 'sentinel-risk', 'RiskAssessment.v1', 'write:artifact:risk', { ...baseInput, atlas, evidence, pulse, validation }, SCHEMAS.sentinel, fallbackSentinel());
  const decision = deterministicValidationDecision(evidence, validation, sentinel);
  await persistArtifactEdges(context);

  const { data, error } = await service.rpc('finalize_agentic_validation', {
    p_execution_id: execution.id,
    p_idea_id: event.entity_id,
    p_state: decision.state,
    p_confidence: decision.confidence,
    p_decision: decision,
  });
  if (error) throw error;
  return { ...(isRecord(data) ? data : {}), final_state: decision.state, confidence: decision.confidence };
}

async function runAgent<T>(
  context: RuntimeContext,
  agentKey: ActiveAgentKey,
  artifactType: string,
  capability: string,
  input: Record<string, unknown>,
  schema: ReturnType<typeof jsonSchema<T>>,
  fallback: T,
): Promise<T> {
  requireCapability(agentKey, capability);
  await assertExecutionActive(context);
  const idempotencyKey = `execution:${context.execution.id}:agent:${agentKey}`;
  const { data: existing } = await context.service.from('agent_runs').select('id,output_payload,status').eq('idempotency_key', idempotencyKey).eq('status', 'succeeded').maybeSingle();
  if (existing?.output_payload) return existing.output_payload as T;

  const { data: prompt } = await context.service.from('agent_prompt_versions').select('*').eq('agent_key', agentKey).eq('active', true).order('version', { ascending: false }).limit(1).single();
  const startedAt = Date.now();
  const { data: run, error: runError } = await context.service.from('agent_runs').upsert({
    agent_key: agentKey, entity_type: 'idea', entity_id: context.event.entity_id,
    trigger_event: context.event.event_type, status: 'running', input_payload: input,
    workflow_execution_id: context.execution.id, correlation_id: context.execution.correlation_id,
    causation_id: context.event.id, idempotency_key: idempotencyKey,
    requested_capability: capability, prompt_version: prompt?.version || 1,
    started_at: new Date().toISOString(), completed_at: null,
  }, { onConflict: 'idempotency_key' }).select('id').single();
  if (runError) throw runError;

  let output = fallback;
  let provider = 'deterministic-policy';
  let model: string | null = null;
  let usage: Record<string, unknown> = {};
  const configuredModel = Deno.env.get('AGENT_AI_MODEL');
  const gatewayConfigured = Boolean(Deno.env.get('AI_GATEWAY_API_KEY') || Deno.env.get('VERCEL_OIDC_TOKEN'));
  if (configuredModel && gatewayConfigured) {
    const result = await generateText({
      model: configuredModel,
      system: `${prompt?.system_prompt || ''}\nReturn only evidence-grounded conclusions. Never invent sources.`,
      prompt: `${prompt?.instruction_prompt || ''}\nINPUT:\n${JSON.stringify(input)}`,
      output: Output.object({ schema }),
    });
    output = result.output;
    provider = 'vercel-ai-gateway';
    model = configuredModel;
    usage = isRecord(result.usage) ? result.usage : {};
  }

  const completedAt = new Date().toISOString();
  const { data: artifact, error: artifactError } = await context.service.from('agent_artifacts').upsert({
    agent_run_id: run.id, workflow_execution_id: context.execution.id, entity_type: 'idea', entity_id: context.event.entity_id,
    artifact_type: artifactType, version: 1, content: output, source_refs: artifactType === 'EvidencePack.v1' ? evidenceSources(output) : [],
    lineage: { correlation_id: context.execution.correlation_id, causation_id: context.event.id, input_agents: inputAgentKeys(input) },
    finalized: true, finalized_at: completedAt, idempotency_key: `${idempotencyKey}:artifact:${artifactType}`,
  }, { onConflict: 'idempotency_key' }).select('id').single();
  if (artifactError) throw artifactError;

  await context.service.from('agent_runs').update({ status: 'succeeded', output_payload: output, result_summary: `${artifactType} finalized`, provider, model, duration_ms: Date.now() - startedAt, completed_at: completedAt }).eq('id', run.id);
  await context.service.from('agent_model_usage').insert({ agent_run_id: run.id, provider, model: model || 'none', usage, estimated_cost_usd: 0 });
  await context.service.from('agent_audit_events').insert({
    agent_run_id: run.id,
    workflow_execution_id: context.execution.id,
    event_type: 'agent.run_completed',
    actor_type: 'agent',
    details: { artifact_id: artifact.id, artifact_type: artifactType, provider, capability },
  });
  return output;
}

async function assertExecutionActive(context: RuntimeContext): Promise<void> {
  const { data, error } = await context.service.from('workflow_executions').select('status').eq('id', context.execution.id).single();
  if (error) throw error;
  if (data.status !== 'running') throw new Error(`Workflow execution is ${data.status}; downstream agents cancelled`);
}

async function persistArtifactEdges(context: RuntimeContext): Promise<void> {
  const { data, error } = await context.service.from('agent_artifacts').select('id,artifact_type').eq('workflow_execution_id', context.execution.id).eq('finalized', true);
  if (error) throw error;
  const ids = new Map((data || []).map((artifact: { id: string; artifact_type: string }) => [artifact.artifact_type, artifact.id]));
  const pairs = [
    ['TriggerAssessment.v1', 'EvidencePack.v1'],
    ['TriggerAssessment.v1', 'CommunitySignalSnapshot.v1'],
    ['EvidencePack.v1', 'ValidationAssessment.v1'],
    ['CommunitySignalSnapshot.v1', 'ValidationAssessment.v1'],
    ['ValidationAssessment.v1', 'RiskAssessment.v1'],
  ];
  const edges = pairs.flatMap(([source, target]) => ids.get(source) && ids.get(target)
    ? [{ source_artifact_id: ids.get(source), target_artifact_id: ids.get(target), relationship: 'derived_from' }]
    : []);
  if (edges.length) {
    const { error: edgeError } = await context.service.from('artifact_edges').upsert(edges, { onConflict: 'source_artifact_id,target_artifact_id,relationship' });
    if (edgeError) throw edgeError;
  }
}

function fallbackAtlas(idea: Record<string, unknown>): AtlasArtifact { return { summary: String(idea.description || idea.title || ''), problem: String(idea.problem_statement || idea.description || ''), stakeholders: [], assumptions: ['Submission claims have not yet been independently verified.'], proposedEnrichment: ['Identify measurable outcomes and affected stakeholders.'] }; }
function fallbackEvidence(): EvidenceArtifact { return { claims: [], evidenceStrength: 0, missingEvidence: ['Independent sources are required before validation.'], }; }
function fallbackPulse(): PulseArtifact { return { signals: [], sentiment: 'unknown', confidence: 0 }; }
function fallbackValidation(evidence: EvidenceArtifact): ValidationArtifact { return { decision: 'needs_evidence', confidence: boundedConfidence(evidence.evidenceStrength), reasons: ['The evidence threshold has not been met.'], missingEvidence: evidence.missingEvidence }; }
function fallbackSentinel(): SentinelArtifact { return { blocked: false, riskLevel: 'medium', flags: ['unverified_submission'], rationale: ['No automated high-risk transition is allowed without verified evidence.'] }; }
function evidenceSources(value: unknown): unknown[] { return isRecord(value) && Array.isArray(value.claims) ? value.claims.filter((claim) => isRecord(claim) && typeof claim.sourceUrl === 'string').map((claim) => ({ url: claim.sourceUrl, title: claim.sourceTitle || null })) : []; }
function inputAgentKeys(input: Record<string, unknown>): string[] { return ['atlas', 'evidence', 'pulse', 'validation'].filter((key) => key in input); }
