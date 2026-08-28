import { describe, expect, it } from 'vitest';
import { readPublicEnvironment } from './env';

describe('readPublicEnvironment', () => {
  it('returns the required public Supabase configuration', () => {
    expect(readPublicEnvironment({
      VITE_SUPABASE_URL: 'https://example.supabase.co',
      VITE_SUPABASE_ANON_KEY: 'public-anon-key',
    })).toEqual({
      supabaseUrl: 'https://example.supabase.co',
      supabaseAnonKey: 'public-anon-key',
    });
  });

  it('fails closed when a required variable is missing', () => {
    expect(() => readPublicEnvironment({ VITE_SUPABASE_URL: 'https://example.supabase.co' }))
      .toThrow(/VITE_SUPABASE_ANON_KEY is required/);
  });

  it('rejects malformed Supabase URLs', () => {
    expect(() => readPublicEnvironment({
      VITE_SUPABASE_URL: 'not-a-url',
      VITE_SUPABASE_ANON_KEY: 'public-anon-key',
    })).toThrow(/valid absolute URL/);
  });
});
