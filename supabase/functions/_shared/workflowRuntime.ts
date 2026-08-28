export type ConditionOperator = 'eq' | 'neq' | 'gt' | 'gte' | 'lt' | 'lte' | 'in' | 'exists';

export interface WorkflowCondition {
  path: string;
  operator?: ConditionOperator;
  value?: unknown;
}

export interface WorkflowConditionSet {
  all?: WorkflowCondition[];
  any?: WorkflowCondition[];
}

function valueAtPath(input: unknown, path: string): unknown {
  return path.split('.').reduce<unknown>((value, key) => {
    if (!value || typeof value !== 'object') return undefined;
    return (value as Record<string, unknown>)[key];
  }, input);
}

function conditionMatches(input: unknown, condition: WorkflowCondition): boolean {
  const actual = valueAtPath(input, condition.path);
  const operator = condition.operator || 'eq';
  switch (operator) {
    case 'eq': return actual === condition.value;
    case 'neq': return actual !== condition.value;
    case 'gt': return Number(actual) > Number(condition.value);
    case 'gte': return Number(actual) >= Number(condition.value);
    case 'lt': return Number(actual) < Number(condition.value);
    case 'lte': return Number(actual) <= Number(condition.value);
    case 'in': return Array.isArray(condition.value) && condition.value.includes(actual);
    case 'exists': return condition.value === false ? actual === undefined : actual !== undefined;
  }
}

export function conditionsMatch(input: unknown, conditions: WorkflowConditionSet | null | undefined): boolean {
  if (!conditions || Object.keys(conditions).length === 0) return true;
  const allMatch = !conditions.all || conditions.all.every((condition) => conditionMatches(input, condition));
  const anyMatch = !conditions.any || conditions.any.length === 0 || conditions.any.some((condition) => conditionMatches(input, condition));
  return allMatch && anyMatch;
}

export function exponentialBackoffSeconds(
  attempt: number,
  baseDelaySeconds = 5,
  maxDelaySeconds = 300,
): number {
  const normalizedAttempt = Math.max(1, Math.floor(attempt));
  return Math.min(maxDelaySeconds, baseDelaySeconds * (2 ** (normalizedAttempt - 1)));
}

export function safeRuntimeError(error: unknown): { code: string; message: string } {
  if (error instanceof Error) return { code: error.name || 'WORKFLOW_ACTION_FAILED', message: error.message };
  if (error && typeof error === 'object') {
    const value = error as { code?: unknown; message?: unknown };
    return {
      code: typeof value.code === 'string' ? value.code : 'WORKFLOW_ACTION_FAILED',
      message: typeof value.message === 'string' ? value.message : 'Workflow action failed',
    };
  }
  return { code: 'WORKFLOW_ACTION_FAILED', message: 'Workflow action failed' };
}

export async function withTimeout<T>(promise: PromiseLike<T>, timeoutMs: number): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      Promise.resolve(promise),
      new Promise<T>((_, reject) => {
        timer = setTimeout(() => reject(new Error(`Workflow action timed out after ${timeoutMs}ms`)), timeoutMs);
      }),
    ]);
  } finally {
    if (timer !== undefined) clearTimeout(timer);
  }
}
