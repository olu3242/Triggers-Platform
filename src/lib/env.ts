interface PublicEnvironment {
  supabaseUrl: string;
  supabaseAnonKey: string;
}

type RequiredPublicVariable = 'VITE_SUPABASE_URL' | 'VITE_SUPABASE_ANON_KEY';

function requiredPublicVariable(source: Record<string, string | undefined>, name: RequiredPublicVariable): string {
  const value = source[name]?.trim();

  if (!value) {
    throw new Error(
      `[configuration] ${name} is required. Copy .env.example to .env and configure the public Supabase value.`,
    );
  }

  return value;
}

export function readPublicEnvironment(source: Record<string, string | undefined>): PublicEnvironment {
  const supabaseUrl = requiredPublicVariable(source, 'VITE_SUPABASE_URL');

  try {
    new URL(supabaseUrl);
  } catch {
    throw new Error('[configuration] VITE_SUPABASE_URL must be a valid absolute URL.');
  }

  return Object.freeze({
    supabaseUrl,
    supabaseAnonKey: requiredPublicVariable(source, 'VITE_SUPABASE_ANON_KEY'),
  });
}

export const publicEnv = readPublicEnvironment({
  VITE_SUPABASE_URL: import.meta.env.VITE_SUPABASE_URL,
  VITE_SUPABASE_ANON_KEY: import.meta.env.VITE_SUPABASE_ANON_KEY,
});
