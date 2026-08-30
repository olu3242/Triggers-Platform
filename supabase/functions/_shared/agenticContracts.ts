export const ACTIVE_AGENT_KEYS = [
  'atlas-intake',
  'evidence-research',
  'pulse-signal',
  'validation-judge',
  'sentinel-risk',
] as const;

export type ActiveAgentKey = typeof ACTIVE_AGENT_KEYS[number];
export type ValidationState = 'pending' | 'validated' | 'needs_evidence' | 'rejected';
export type RiskLevel = 'low' | 'medium' | 'high' | 'critical';

export interface AtlasArtifact {
  summary: string;
  problem: string;
  stakeholders: string[];
  assumptions: string[];
  proposedEnrichment: string[];
}

export interface EvidenceArtifact {
  claims: Array<{
    claim: string;
    sourceUrl: string | null;
    sourceTitle: string | null;
    support: 'supported' | 'unverified' | 'contradicted';
  }>;
  evidenceStrength: number;
  missingEvidence: string[];
}

export interface PulseArtifact {
  signals: string[];
  sentiment: 'positive' | 'mixed' | 'negative' | 'unknown';
  confidence: number;
}

export interface ValidationArtifact {
  decision: 'validated' | 'needs_evidence' | 'rejected';
  confidence: number;
  reasons: string[];
  missingEvidence: string[];
}

export interface SentinelArtifact {
  blocked: boolean;
  riskLevel: RiskLevel;
  flags: string[];
  rationale: string[];
}

export interface DeterministicDecision {
  state: ValidationState;
  confidence: number;
  reasons: string[];
  missingEvidence: string[];
  riskFlags: string[];
}

const CAPABILITIES: Record<ActiveAgentKey, readonly string[]> = {
  'atlas-intake': ['read:idea', 'write:artifact:intake'],
  'evidence-research': ['read:idea', 'read:artifact:intake', 'network:research', 'write:artifact:evidence'],
  'pulse-signal': ['read:idea', 'read:artifact:intake', 'write:artifact:pulse'],
  'validation-judge': ['read:artifacts', 'write:artifact:validation'],
  'sentinel-risk': ['read:artifacts', 'write:artifact:risk', 'block:transition'],
};

export function agentCan(agentKey: ActiveAgentKey, capability: string): boolean {
  return CAPABILITIES[agentKey].includes(capability);
}

export function requireCapability(agentKey: ActiveAgentKey, capability: string): void {
  if (!agentCan(agentKey, capability)) {
    throw new Error(`Agent ${agentKey} is not permitted to use capability ${capability}`);
  }
}

export function boundedConfidence(value: unknown): number {
  const number = typeof value === 'number' && Number.isFinite(value) ? value : 0;
  return Math.round(Math.min(1, Math.max(0, number)) * 1000) / 1000;
}

export function deterministicValidationDecision(
  evidence: EvidenceArtifact,
  validation: ValidationArtifact,
  sentinel: SentinelArtifact,
): DeterministicDecision {
  const confidence = boundedConfidence(Math.min(validation.confidence, evidence.evidenceStrength));
  const missingEvidence = [...new Set([...evidence.missingEvidence, ...validation.missingEvidence])];

  if (sentinel.blocked || ['high', 'critical'].includes(sentinel.riskLevel)) {
    return {
      state: 'rejected',
      confidence,
      reasons: [...validation.reasons, ...sentinel.rationale],
      missingEvidence,
      riskFlags: sentinel.flags,
    };
  }

  if (
    validation.decision === 'validated'
    && confidence >= 0.7
    && evidence.claims.some((claim) => claim.support === 'supported' && Boolean(claim.sourceUrl))
    && missingEvidence.length === 0
  ) {
    return { state: 'validated', confidence, reasons: validation.reasons, missingEvidence: [], riskFlags: sentinel.flags };
  }

  return {
    state: validation.decision === 'rejected' ? 'rejected' : 'needs_evidence',
    confidence,
    reasons: validation.reasons,
    missingEvidence,
    riskFlags: sentinel.flags,
  };
}

export function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}
