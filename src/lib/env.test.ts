import { describe, expect, it } from 'vitest';
import { readPublicEnvironment } from './env';

describe('readPublicEnvironment', () => {
  it('returns the required public Supabase configuration', () => {
    expect(readPublicEnvironment({
      VITE_SUPABASE_URL: 'https://example.supabase.co',
      VITE_SUPABASE_ANON_KEY: 'public-anon-key',
      VITE_PUBLIC_SITE_URL: 'https://jointriggers.com',
      VITE_APP_URL: 'https://app.triggersplatform.com',
      VITE_DEVELOPER_URL: 'https://jointriggers.io',
      VITE_API_URL: 'https://api.triggersplatform.com',
    })).toEqual({
      supabaseUrl: 'https://example.supabase.co',
      supabaseAnonKey: 'public-anon-key',
      publicSiteUrl: 'https://jointriggers.com',
      appUrl: 'https://app.triggersplatform.com',
      developerUrl: 'https://jointriggers.io',
      apiUrl: 'https://api.triggersplatform.com',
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

  it('fails when a canonical domain is absent', () => {
    expect(() => readPublicEnvironment({
      VITE_SUPABASE_URL: 'https://example.supabase.co',
      VITE_SUPABASE_ANON_KEY: 'public-anon-key',
    })).toThrow(/VITE_PUBLIC_SITE_URL is required/);
  });
});
