import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  IdeaSubmissionError,
  submitIdea,
  type Idea,
  type IdeaSubmissionDependencies,
} from './ideaSubmission';

const persistedIdea: Idea = {
  id: 'idea-1',
  title: 'Safer neighborhood crossings',
  description: 'Create safer pedestrian crossings near schools.',
  category: 'civic',
  submitted_by: 'user-1',
  votes: 0,
  impact_score: 0,
  impact_summary: null,
  status: 'submitted',
  created_at: '2026-08-28T00:00:00Z',
  upward_triggers: 0,
  try_again_triggers: 0,
  momentum_score: 0,
  refinement_status: 'none',
  last_refined_at: null,
  problem_statement: null,
  solution_approach: null,
      expected_outcomes: null,
      agentic_validation_state: 'pending',
      agentic_validation_confidence: null,
      agentic_last_evaluated_at: null,
      agentic_validation_summary: {},
};

function dependencies(overrides: Partial<IdeaSubmissionDependencies> = {}): IdeaSubmissionDependencies {
  return {
    configurationReady: vi.fn(() => true),
    getAuthenticatedUser: vi.fn(async () => ({ data: { id: 'user-1' }, error: null })),
    getProfile: vi.fn(async () => ({ data: { id: 'user-1' }, error: null })),
    ensureProfile: vi.fn(async () => ({ data: { success: true }, error: null })),
    insertIdea: vi.fn(async () => ({ data: persistedIdea, error: null, status: 201 })),
    scoreIdea: vi.fn(async () => ({ impact_score: 82, impact_summary: 'High potential' })),
    updateScore: vi.fn(async () => ({ data: { id: 'idea-1' }, error: null })),
    logActivity: vi.fn(async () => undefined),
    development: false,
    ...overrides,
  };
}

const validInput = {
  title: 'Safer neighborhood crossings',
  description: 'Create safer pedestrian crossings near schools.',
  triggerType: 'civic',
};

describe('submitIdea', () => {
  beforeEach(() => vi.restoreAllMocks());

  it('persists and returns a Trigger for an authenticated valid user', async () => {
    const deps = dependencies();
    const result = await submitIdea(validInput, deps);

    expect(result).toEqual(persistedIdea);
    expect(deps.insertIdea).toHaveBeenCalledWith(expect.objectContaining({
      submitted_by: 'user-1',
      category: 'civic',
      status: 'submitted',
    }));
  });

  it('returns an actionable auth error without inserting when unauthenticated', async () => {
    const deps = dependencies({
      getAuthenticatedUser: vi.fn(async () => ({ data: null, error: null })),
    });

    await expect(submitIdea(validInput, deps)).rejects.toMatchObject({ code: 'AUTH_REQUIRED' });
    expect(deps.insertIdea).not.toHaveBeenCalled();
  });

  it('maps RLS denial to a permission error', async () => {
    const deps = dependencies({
      insertIdea: vi.fn(async () => ({
        data: null,
        error: { code: '42501', message: 'row-level security policy denied insert' },
        status: 403,
      })),
    });

    await expect(submitIdea(validInput, deps)).rejects.toMatchObject({ code: 'PERMISSION_DENIED' });
  });

  it('maps database constraints to validation errors', async () => {
    const deps = dependencies({
      insertIdea: vi.fn(async () => ({
        data: null,
        error: { code: '23514', message: 'check constraint failed' },
        status: 400,
      })),
    });

    await expect(submitIdea(validInput, deps)).rejects.toMatchObject({ code: 'VALIDATION_FAILED' });
  });

  it('rejects missing configuration before authentication or insert', async () => {
    const deps = dependencies({ configurationReady: () => false });
    await expect(submitIdea(validInput, deps)).rejects.toMatchObject({ code: 'CONFIGURATION_ERROR' });
    expect(deps.getAuthenticatedUser).not.toHaveBeenCalled();
  });

  it('maps network failures to a safe generic network error', async () => {
    const deps = dependencies({ insertIdea: vi.fn(async () => { throw new TypeError('fetch failed'); }) });
    await expect(submitIdea(validInput, deps)).rejects.toMatchObject({ code: 'NETWORK_ERROR' });
  });

  it('repairs a missing profile before inserting', async () => {
    const getProfile = vi.fn()
      .mockResolvedValueOnce({ data: null, error: null })
      .mockResolvedValueOnce({ data: { id: 'user-1' }, error: null });
    const deps = dependencies({ getProfile });

    await expect(submitIdea(validInput, deps)).resolves.toEqual(persistedIdea);
    expect(deps.ensureProfile).toHaveBeenCalledOnce();
    expect(getProfile).toHaveBeenCalledTimes(2);
  });

  it('reports profile readiness when profile repair does not materialize', async () => {
    const deps = dependencies({
      getProfile: vi.fn(async () => ({ data: null, error: null })),
    });
    await expect(submitIdea(validInput, deps)).rejects.toMatchObject({ code: 'PROFILE_NOT_READY' });
    expect(deps.insertIdea).not.toHaveBeenCalled();
  });

  it('maps the submitted_by foreign key failure to profile readiness', async () => {
    const deps = dependencies({
      insertIdea: vi.fn(async () => ({
        data: null,
        error: {
          code: '23503',
          message: 'insert or update on table ideas violates foreign key constraint',
          details: 'Key (submitted_by) is not present in table users',
        },
      })),
    });
    await expect(submitIdea(validInput, deps)).rejects.toMatchObject({ code: 'PROFILE_NOT_READY' });
  });

  it('does not convert secondary scoring or activity failures into submission failure', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const deps = dependencies({
      scoreIdea: vi.fn(async () => { throw new Error('provider unavailable'); }),
      logActivity: vi.fn(async () => { throw new Error('activity unavailable'); }),
    });

    await expect(submitIdea(validInput, deps)).resolves.toEqual(persistedIdea);
    expect(console.warn).toHaveBeenCalledTimes(2);
  });

  it('rejects an insert response that contains no persisted record', async () => {
    const deps = dependencies({ insertIdea: vi.fn(async () => ({ data: null, error: null, status: 201 })) });
    await expect(submitIdea(validInput, deps)).rejects.toMatchObject({ code: 'DATABASE_ERROR' });
  });

  it('validates title, description, and Trigger type before insert', async () => {
    const deps = dependencies();
    await expect(submitIdea({ title: 'x', description: 'short', triggerType: 'invalid' }, deps))
      .rejects.toMatchObject({ code: 'VALIDATION_FAILED' });
    expect(deps.insertIdea).not.toHaveBeenCalled();
  });

  it('emits structured diagnostics without credentials in development', async () => {
    const diagnostic = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const deps = dependencies({
      development: true,
      insertIdea: vi.fn(async () => ({ data: null, error: { code: '42501', message: 'denied' } })),
    });
    await expect(submitIdea(validInput, deps)).rejects.toBeInstanceOf(IdeaSubmissionError);
    expect(diagnostic).toHaveBeenCalledWith('[TRIGGER_SUBMISSION_FAILED]', expect.objectContaining({
      code: 'PERMISSION_DENIED',
      supabaseCode: '42501',
      userId: 'user-1',
      operation: 'ideas.insert',
    }));
    expect(JSON.stringify(diagnostic.mock.calls)).not.toMatch(/token|password|apikey/i);
  });
});
