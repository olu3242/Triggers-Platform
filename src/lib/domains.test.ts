import { describe, expect, it } from 'vitest';
import { appUrl, developerUrl, parseAuthIntent, publicUrl } from './testExports';

describe('domain contract', () => {
  it('builds canonical root-relative URLs', () => {
    expect(publicUrl('/about')).toBe('https://jointriggers.com/about');
    expect(appUrl('/signup?intent=create-trigger')).toBe('https://app.triggersplatform.com/signup?intent=create-trigger');
    expect(developerUrl('/docs')).toBe('https://jointriggers.io/docs');
  });
  it('rejects protocol-relative redirect paths', () => {
    expect(() => appUrl('//attacker.example')).toThrow(/root-relative/);
  });
  it('allowlists authentication intents', () => {
    expect(parseAuthIntent('create-trigger')).toBe('create-trigger');
    expect(parseAuthIntent('https://attacker.example')).toBeNull();
  });
});
