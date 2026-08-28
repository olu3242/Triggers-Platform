import { createClient, type SupabaseClient, type User } from 'npm:@supabase/supabase-js@2.57.4';

export class FunctionAuthError extends Error {
  constructor(message: string, public readonly status = 401) {
    super(message);
  }
}

export interface FunctionIdentity {
  user: User | null;
  service: SupabaseClient;
  internal: boolean;
}

export async function authenticateRequest(req: Request, allowInternal = false): Promise<FunctionIdentity> {
  const supabaseUrl = Deno.env.get('SUPABASE_URL');
  const anonKey = Deno.env.get('SUPABASE_ANON_KEY');
  const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  const authorization = req.headers.get('Authorization');

  if (!supabaseUrl || !anonKey || !serviceRoleKey) {
    throw new Error('Required Supabase function configuration is missing');
  }
  if (!authorization?.startsWith('Bearer ')) {
    throw new FunctionAuthError('Authentication required');
  }

  const token = authorization.slice('Bearer '.length);
  const service = createClient(supabaseUrl, serviceRoleKey);
  if (allowInternal && token === serviceRoleKey) {
    return { user: null, service, internal: true };
  }

  const authClient = createClient(supabaseUrl, anonKey, {
    global: { headers: { Authorization: authorization } },
  });
  const { data, error } = await authClient.auth.getUser(token);
  if (error || !data.user) {
    throw new FunctionAuthError('Invalid or expired session');
  }

  return { user: data.user, service, internal: false };
}

export async function requireAdmin(service: SupabaseClient, user: User | null): Promise<void> {
  if (!user) throw new FunctionAuthError('Admin access required', 403);
  const { data, error } = await service.rpc('is_admin', { check_user_id: user.id });
  if (error || !data) throw new FunctionAuthError('Admin access required', 403);
}
