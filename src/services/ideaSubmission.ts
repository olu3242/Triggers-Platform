import type { Database } from '../lib/supabase';
import { supabase } from '../lib/supabase';
import { publicEnv } from '../lib/env';
import { invokeEdgeFunction } from '../lib/edgeFunctions';

export const TRIGGER_TYPES = ['idea', 'mobilization', 'build', 'knowledge', 'civic', 'crisis'] as const;
export type TriggerType = (typeof TRIGGER_TYPES)[number];

export const TRIGGER_TITLE_MIN_LENGTH = 3;
export const TRIGGER_TITLE_MAX_LENGTH = 120;
export const TRIGGER_DESCRIPTION_MIN_LENGTH = 10;
export const TRIGGER_DESCRIPTION_MAX_LENGTH = 5000;

export type IdeaSubmissionErrorCode =
  | 'AUTH_REQUIRED'
  | 'PROFILE_NOT_READY'
  | 'PERMISSION_DENIED'
  | 'VALIDATION_FAILED'
  | 'CONFIGURATION_ERROR'
  | 'NETWORK_ERROR'
  | 'DATABASE_ERROR';

export type Idea = Database['public']['Tables']['ideas']['Row'];

interface DatabaseFailure {
  code?: string;
  message?: string;
  details?: string | null;
  hint?: string | null;
  status?: number;
}

export class IdeaSubmissionError extends Error {
  constructor(
    public readonly code: IdeaSubmissionErrorCode,
    public readonly userMessage: string,
    public readonly retryable: boolean,
    public readonly diagnostic: DatabaseFailure = {},
  ) {
    super(userMessage);
    this.name = 'IdeaSubmissionError';
  }
}

export interface SubmitIdeaInput {
  title: string;
  description: string;
  triggerType: string;
}

interface OperationResult<T> {
  data: T | null;
  error: DatabaseFailure | null;
  status?: number;
}

export interface IdeaSubmissionDependencies {
  configurationReady: () => boolean;
  getAuthenticatedUser: () => Promise<OperationResult<{ id: string }>>;
  getProfile: (userId: string) => Promise<OperationResult<{ id: string }>>;
  ensureProfile: () => Promise<OperationResult<unknown>>;
  insertIdea: (input: {
    title: string;
    description: string;
    category: TriggerType;
    status: 'submitted';
    submitted_by: string;
  }) => Promise<OperationResult<Idea>>;
  scoreIdea: (input: SubmitIdeaInput) => Promise<{ impact_score: number; impact_summary: string }>;
  updateScore: (ideaId: string, userId: string, score: { impact_score: number; impact_summary: string }) => Promise<OperationResult<unknown>>;
  logActivity: (idea: Idea, userId: string) => Promise<void>;
  development: boolean;
}

const USER_MESSAGES: Record<IdeaSubmissionErrorCode, string> = {
  AUTH_REQUIRED: 'You need to sign in before submitting a Trigger.',
  PROFILE_NOT_READY: 'Your account setup is still completing. Please try again in a moment.',
  PERMISSION_DENIED: "We couldn't submit this Trigger because your account does not currently have permission.",
  VALIDATION_FAILED: 'Some Trigger information is invalid. Review the highlighted fields and try again.',
  CONFIGURATION_ERROR: 'Trigger submission is temporarily unavailable because the application is not fully configured.',
  NETWORK_ERROR: "We couldn't reach the platform. Check your connection and try again.",
  DATABASE_ERROR: "We couldn't submit your Trigger. Please try again. If this continues, contact support.",
};

function asDatabaseFailure(error: unknown): DatabaseFailure {
  if (!error || typeof error !== 'object') {
    return { message: error instanceof Error ? error.message : String(error) };
  }

  const candidate = error as Record<string, unknown>;
  return {
    code: typeof candidate.code === 'string' ? candidate.code : undefined,
    message: typeof candidate.message === 'string' ? candidate.message : undefined,
    details: typeof candidate.details === 'string' || candidate.details === null ? candidate.details : undefined,
    hint: typeof candidate.hint === 'string' || candidate.hint === null ? candidate.hint : undefined,
    status: typeof candidate.status === 'number' ? candidate.status : undefined,
  };
}

export function classifyIdeaSubmissionError(error: unknown): IdeaSubmissionError {
  if (error instanceof IdeaSubmissionError) return error;

  const diagnostic = asDatabaseFailure(error);
  const searchable = `${diagnostic.message ?? ''} ${diagnostic.details ?? ''}`.toLowerCase();
  let code: IdeaSubmissionErrorCode = 'DATABASE_ERROR';

  if (diagnostic.code === '42501' || diagnostic.status === 401 || diagnostic.status === 403) {
    code = 'PERMISSION_DENIED';
  } else if (diagnostic.code === '23503' && (searchable.includes('submitted_by') || searchable.includes('users'))) {
    code = 'PROFILE_NOT_READY';
  } else if (['23502', '23514', '22001', '22P02'].includes(diagnostic.code ?? '')) {
    code = 'VALIDATION_FAILED';
  } else if (['42703', '42P01', 'PGRST204'].includes(diagnostic.code ?? '')) {
    code = 'CONFIGURATION_ERROR';
  } else if (
    error instanceof TypeError ||
    searchable.includes('fetch') ||
    searchable.includes('network') ||
    searchable.includes('failed to connect')
  ) {
    code = 'NETWORK_ERROR';
  }

  return new IdeaSubmissionError(
    code,
    USER_MESSAGES[code],
    code !== 'VALIDATION_FAILED' && code !== 'CONFIGURATION_ERROR',
    diagnostic,
  );
}

export function validateIdeaInput(input: SubmitIdeaInput): {
  title: string;
  description: string;
  triggerType: TriggerType;
} {
  const title = input.title.trim();
  const description = input.description.trim();

  if (
    title.length < TRIGGER_TITLE_MIN_LENGTH ||
    title.length > TRIGGER_TITLE_MAX_LENGTH ||
    description.length < TRIGGER_DESCRIPTION_MIN_LENGTH ||
    description.length > TRIGGER_DESCRIPTION_MAX_LENGTH ||
    !TRIGGER_TYPES.includes(input.triggerType as TriggerType)
  ) {
    throw new IdeaSubmissionError('VALIDATION_FAILED', USER_MESSAGES.VALIDATION_FAILED, false);
  }

  return { title, description, triggerType: input.triggerType as TriggerType };
}

function logSubmissionFailure(error: IdeaSubmissionError, userId?: string, development = import.meta.env.DEV) {
  if (!development) return;
  console.error('[TRIGGER_SUBMISSION_FAILED]', {
    code: error.code,
    supabaseCode: error.diagnostic.code,
    message: error.diagnostic.message,
    details: error.diagnostic.details,
    hint: error.diagnostic.hint,
    userId,
    operation: 'ideas.insert',
  });
}

const defaultDependencies: IdeaSubmissionDependencies = {
  configurationReady: () => Boolean(publicEnv.supabaseUrl && publicEnv.supabaseAnonKey),
  getAuthenticatedUser: async () => {
    const { data: sessionData, error: sessionError } = await supabase.auth.getSession();
    if (sessionError || !sessionData.session) return { data: null, error: sessionError };
    const { data, error } = await supabase.auth.getUser();
    return { data: data.user ? { id: data.user.id } : null, error };
  },
  getProfile: async (userId) => {
    const { data, error, status } = await supabase.from('users').select('id').eq('id', userId).maybeSingle();
    return { data, error, status };
  },
  ensureProfile: async () => {
    const { data, error } = await supabase.rpc('ensure_current_user_profile');
    return { data, error };
  },
  insertIdea: async (input) => {
    const { data, error, status } = await supabase.from('ideas').insert(input).select().single();
    return { data, error, status };
  },
  scoreIdea: (input) => invokeEdgeFunction('score-idea', {
    body: { title: input.title, description: input.description, category: input.triggerType },
  }),
  updateScore: async (ideaId, userId, score) => {
    const { data, error, status } = await supabase
      .from('ideas')
      .update(score)
      .eq('id', ideaId)
      .eq('submitted_by', userId)
      .select('id')
      .maybeSingle();
    return { data, error, status };
  },
  logActivity: async (idea, userId) => {
    const { error } = await supabase.from('activity_feed').insert({
      type: 'idea_created',
      message: `Submitted new Trigger: "${idea.title}"`,
      entity_id: idea.id,
      user_id: userId,
      metadata: { idea_title: idea.title, trigger_type: idea.category },
    });
    if (error) throw error;
  },
  development: import.meta.env.DEV,
};

async function runSecondaryWork(
  idea: Idea,
  userId: string,
  input: SubmitIdeaInput,
  dependencies: IdeaSubmissionDependencies,
) {
  const outcomes = await Promise.allSettled([
    dependencies.scoreIdea(input).then(async (score) => {
      const update = await dependencies.updateScore(idea.id, userId, score);
      if (update.error) throw update.error;
    }),
    dependencies.logActivity(idea, userId),
  ]);

  outcomes.forEach((outcome, index) => {
    if (outcome.status === 'rejected') {
      const diagnostic = asDatabaseFailure(outcome.reason);
      console.warn('[TRIGGER_SECONDARY_FAILED]', {
        operation: index === 0 ? 'ideas.score' : 'activity_feed.insert',
        ideaId: idea.id,
        code: diagnostic.code,
        message: diagnostic.message,
      });
    }
  });
}

export async function submitIdea(
  rawInput: SubmitIdeaInput,
  dependencies: IdeaSubmissionDependencies = defaultDependencies,
): Promise<Idea> {
  let userId: string | undefined;
  try {
    if (!dependencies.configurationReady()) {
      throw new IdeaSubmissionError('CONFIGURATION_ERROR', USER_MESSAGES.CONFIGURATION_ERROR, false);
    }

    const auth = await dependencies.getAuthenticatedUser();
    if (auth.error || !auth.data) {
      throw new IdeaSubmissionError('AUTH_REQUIRED', USER_MESSAGES.AUTH_REQUIRED, true, auth.error ?? {});
    }
    userId = auth.data.id;

    const input = validateIdeaInput(rawInput);
    let profile = await dependencies.getProfile(userId);
    if (profile.error) throw profile.error;

    if (!profile.data) {
      const ensured = await dependencies.ensureProfile();
      if (ensured.error) throw ensured.error;
      profile = await dependencies.getProfile(userId);
      if (profile.error) throw profile.error;
      if (!profile.data) {
        throw new IdeaSubmissionError('PROFILE_NOT_READY', USER_MESSAGES.PROFILE_NOT_READY, true);
      }
    }

    const persisted = await dependencies.insertIdea({
      title: input.title,
      description: input.description,
      category: input.triggerType,
      status: 'submitted',
      submitted_by: userId,
    });
    if (persisted.error) throw persisted.error;
    if (!persisted.data?.id) {
      throw new IdeaSubmissionError('DATABASE_ERROR', USER_MESSAGES.DATABASE_ERROR, true, {
        message: 'Insert returned no persisted record',
        status: persisted.status,
      });
    }

    await runSecondaryWork(persisted.data, userId, input, dependencies);
    return persisted.data;
  } catch (error) {
    const classified = classifyIdeaSubmissionError(error);
    logSubmissionFailure(classified, userId, dependencies.development);
    throw classified;
  }
}
