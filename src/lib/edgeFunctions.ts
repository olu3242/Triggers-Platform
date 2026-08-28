import { publicEnv } from './env';
import { supabase } from './supabase';

export class EdgeFunctionError extends Error {
  constructor(
    message: string,
    public readonly status: number,
    public readonly code?: string,
  ) {
    super(message);
    this.name = 'EdgeFunctionError';
  }
}

interface InvokeOptions {
  body?: unknown;
  requireAuth?: boolean;
}

export async function authenticatedEdgeHeaders(): Promise<Record<string, string>> {
  const { data, error } = await supabase.auth.getSession();
  if (error || !data.session?.access_token) {
    throw new EdgeFunctionError(
      error ? `Unable to restore the current session: ${error.message}` : 'You must be signed in to perform this action.',
      401,
      'AUTH_REQUIRED',
    );
  }

  return {
    apikey: publicEnv.supabaseAnonKey,
    Authorization: `Bearer ${data.session.access_token}`,
    'Content-Type': 'application/json',
  };
}

export async function invokeEdgeFunction<T>(
  functionName: string,
  { body, requireAuth = true }: InvokeOptions = {},
): Promise<T> {
  const { data, error } = await supabase.auth.getSession();

  if (error) {
    throw new EdgeFunctionError(`Unable to restore the current session: ${error.message}`, 401, 'SESSION_ERROR');
  }

  const accessToken = data.session?.access_token;
  if (requireAuth && !accessToken) {
    throw new EdgeFunctionError('You must be signed in to perform this action.', 401, 'AUTH_REQUIRED');
  }

  const response = await fetch(`${publicEnv.supabaseUrl}/functions/v1/${functionName}`, {
    method: 'POST',
    headers: {
      apikey: publicEnv.supabaseAnonKey,
      Authorization: `Bearer ${accessToken ?? publicEnv.supabaseAnonKey}`,
      'Content-Type': 'application/json',
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  });

  const payload = await response.json().catch(() => null) as
    | (T & { error?: string; code?: string })
    | null;

  if (!response.ok) {
    throw new EdgeFunctionError(
      payload?.error || `Edge Function ${functionName} failed with HTTP ${response.status}.`,
      response.status,
      payload?.code,
    );
  }

  return payload as T;
}
