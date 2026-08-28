import { expect, test } from '@playwright/test';
import { createClient } from '@supabase/supabase-js';

const userAEmail = process.env.E2E_USER_A_EMAIL;
const userAPassword = process.env.E2E_USER_A_PASSWORD;
const mutationsAllowed = process.env.E2E_ALLOW_MUTATIONS === 'true';
const hostedSupabaseUrl = process.env.E2E_SUPABASE_URL;
const hostedAnonKey = process.env.E2E_SUPABASE_ANON_KEY;
const hostedServiceKey = process.env.E2E_SUPABASE_SERVICE_ROLE_KEY;
const dedicatedUsers = ['A', 'B', 'C', 'D'].map((label) => ({
  label,
  email: process.env[`E2E_USER_${label}_EMAIL`],
  password: process.env[`E2E_USER_${label}_PASSWORD`],
}));

test.beforeEach(() => {
  test.skip(!process.env.E2E_BASE_URL, 'SKIPPED_ENVIRONMENT: E2E_BASE_URL is not configured');
  test.skip(!userAEmail || !userAPassword, 'SKIPPED_CREDENTIAL: USER_A credentials are not configured');
  test.skip(!mutationsAllowed, 'SKIPPED_ENVIRONMENT: E2E_ALLOW_MUTATIONS must explicitly be true');
  test.skip(!hostedSupabaseUrl || !hostedAnonKey || !hostedServiceKey, 'SKIPPED_CREDENTIAL: hosted runtime evidence access is not configured');
  test.skip(dedicatedUsers.some((user) => !user.email || !user.password), 'SKIPPED_CREDENTIAL: USER_A through USER_D are required');
});

test('users A through D authenticate as independent persisted identities', async () => {
  const ids = new Set<string>();
  for (const identity of dedicatedUsers) {
    const client = createClient(hostedSupabaseUrl!, hostedAnonKey!, { auth: { persistSession: false } });
    const { data, error } = await client.auth.signInWithPassword({
      email: identity.email!, password: identity.password!,
    });
    expect(error, `USER_${identity.label} authentication failed`).toBeNull();
    expect(data.user?.id).toBeTruthy();
    ids.add(data.user!.id);
    await client.auth.signOut();
  }
  expect(ids.size).toBe(4);
});

test('user A login and session restore use persisted hosted state', async ({ page }) => {
  await page.goto('/login');
  await page.getByLabel(/email/i).fill(userAEmail!);
  await page.getByLabel(/password/i).fill(userAPassword!);
  await page.getByRole('button', { name: 'Sign In', exact: true }).click();
  await expect(page.getByText('My Ideas', { exact: true })).toBeVisible();
  await page.reload();
  await expect(page.getByText('My Ideas', { exact: true })).toBeVisible();
});

test('unauthenticated hosted admin route is denied at the UI boundary', async ({ page }) => {
  await page.goto('/admin/users');
  await expect(page.getByText('User Management', { exact: true })).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Sign In', exact: true })).toBeVisible();
});

test('authenticated Trigger submission emits and completes a durable workflow', async ({ page }) => {
  test.setTimeout(120_000);
  const title = `Hosted persistence Trigger ${Date.now()}`;
  await page.goto('/login');
  await page.getByLabel(/email/i).fill(userAEmail!);
  await page.getByLabel(/password/i).fill(userAPassword!);
  await page.getByRole('button', { name: 'Sign In', exact: true }).click();
  await expect(page.getByText('My Ideas', { exact: true })).toBeVisible();

  await page.getByRole('button', { name: 'New Idea', exact: true }).click();
  await page.getByLabel('Trigger Title', { exact: true }).fill(title);
  await page.getByLabel('Trigger Type', { exact: true }).selectOption('civic');
  await page.getByLabel('Description', { exact: true }).fill(
    'Create safer pedestrian crossings around schools and transit stops.',
  );
  await page.getByRole('button', { name: 'Submit Trigger', exact: true }).click();
  await expect(page.getByText('Trigger submitted successfully.', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Done', exact: true }).click();
  await expect(page.getByText(title, { exact: true })).toBeVisible();
  await page.reload();
  await expect(page.getByText(title, { exact: true })).toBeVisible();

  const evidence = createClient(hostedSupabaseUrl!, hostedServiceKey!, { auth: { persistSession: false } });
  const { data: idea, error: ideaError } = await evidence.from('ideas').select('id').eq('title', title).single();
  expect(ideaError).toBeNull();
  expect(idea?.id).toBeTruthy();

  const contributor = createClient(hostedSupabaseUrl!, hostedAnonKey!, { auth: { persistSession: false } });
  const userB = dedicatedUsers.find((identity) => identity.label === 'B')!;
  const { data: userBSession, error: userBError } = await contributor.auth.signInWithPassword({
    email: userB.email!, password: userB.password!,
  });
  expect(userBError).toBeNull();
  const { error: voteError } = await contributor.from('trigger_votes').insert({
    idea_id: idea!.id, user_id: userBSession.user!.id, vote_type: 'upward',
  });
  expect(voteError).toBeNull();

  const { data: event, error: eventError } = await evidence.from('domain_events')
    .select('id,correlation_id,status').eq('entity_id', idea!.id).eq('event_type', 'idea.submitted').single();
  expect(eventError).toBeNull();
  expect(event?.id).toBeTruthy();

  await expect.poll(async () => {
    const { data } = await evidence.from('workflow_executions')
      .select('id,status,correlation_id').eq('event_id', event!.id).single();
    return data?.status;
  }, { timeout: 90_000, intervals: [1_000, 2_000, 5_000] }).toBe('succeeded');

  const { count: effectCount, error: effectError } = await evidence.from('workflow_effects')
    .select('id', { count: 'exact', head: true }).eq('entity_id', idea!.id);
  expect(effectError).toBeNull();
  expect(effectCount).toBeGreaterThanOrEqual(3);
});
