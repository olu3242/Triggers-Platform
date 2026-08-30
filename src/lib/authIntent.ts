export const allowedIntents = ['create-trigger', 'submit-idea', 'join-community', 'join-squad'] as const;
export type AuthIntent = typeof allowedIntents[number];
const storageKey = 'triggers.auth.intent';

export function parseAuthIntent(value: string | null): AuthIntent | null {
  return allowedIntents.includes(value as AuthIntent) ? value as AuthIntent : null;
}
export function rememberAuthIntent(value: string | null) {
  const intent = parseAuthIntent(value);
  if (intent) sessionStorage.setItem(storageKey, intent); else sessionStorage.removeItem(storageKey);
  return intent;
}
export function consumeAuthIntent(): string {
  const intent = parseAuthIntent(sessionStorage.getItem(storageKey));
  sessionStorage.removeItem(storageKey);
  if (intent === 'create-trigger' || intent === 'submit-idea') return '/?action=submit-idea';
  if (intent === 'join-squad') return '/?view=squads';
  if (intent === 'join-community') return '/?view=community';
  return '/';
}
