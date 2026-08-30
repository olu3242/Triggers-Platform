export interface PublicEnvironment {
  supabaseUrl: string;
  supabaseAnonKey: string;
  publicSiteUrl: string;
  appUrl: string;
  developerUrl: string;
  apiUrl: string;
}

type RequiredPublicVariable = 'VITE_SUPABASE_URL' | 'VITE_SUPABASE_ANON_KEY' | 'VITE_PUBLIC_SITE_URL' | 'VITE_APP_URL' | 'VITE_DEVELOPER_URL' | 'VITE_API_URL';

function requiredPublicVariable(source: Record<string, string | undefined>, name: RequiredPublicVariable): string {
  const value = source[name]?.trim();

  if (!value) {
    throw new Error(
      `[configuration] ${name} is required. Copy .env.example to .env and configure it.`,
    );
  }

  return value;
}

export function readPublicEnvironment(source: Record<string, string | undefined>): PublicEnvironment {
  const readUrl = (name: RequiredPublicVariable) => {
    const value = requiredPublicVariable(source, name);
    let parsed: URL;
    try { parsed = new URL(value); } catch { throw new Error(`[configuration] ${name} must be a valid absolute URL.`); }
    if (!['http:', 'https:'].includes(parsed.protocol)) throw new Error(`[configuration] ${name} must use http or https.`);
    return parsed.origin;
  };

  return Object.freeze({
    supabaseUrl: readUrl('VITE_SUPABASE_URL'),
    supabaseAnonKey: requiredPublicVariable(source, 'VITE_SUPABASE_ANON_KEY'),
    publicSiteUrl: readUrl('VITE_PUBLIC_SITE_URL'),
    appUrl: readUrl('VITE_APP_URL'),
    developerUrl: readUrl('VITE_DEVELOPER_URL'),
    apiUrl: readUrl('VITE_API_URL'),
  });
}

export const publicEnv = readPublicEnvironment({
  VITE_SUPABASE_URL: import.meta.env.VITE_SUPABASE_URL,
  VITE_SUPABASE_ANON_KEY: import.meta.env.VITE_SUPABASE_ANON_KEY,
  VITE_PUBLIC_SITE_URL: import.meta.env.VITE_PUBLIC_SITE_URL,
  VITE_APP_URL: import.meta.env.VITE_APP_URL,
  VITE_DEVELOPER_URL: import.meta.env.VITE_DEVELOPER_URL,
  VITE_API_URL: import.meta.env.VITE_API_URL,
});
