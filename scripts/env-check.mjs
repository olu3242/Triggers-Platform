import fs from 'node:fs';
import path from 'node:path';

const canonical = {
  VITE_PUBLIC_SITE_URL: 'https://jointriggers.com',
  VITE_APP_URL: 'https://app.triggersplatform.com',
  VITE_DEVELOPER_URL: 'https://jointriggers.io',
  VITE_API_URL: 'https://api.triggersplatform.com',
  PUBLIC_SITE_URL: 'https://jointriggers.com',
  APP_URL: 'https://app.triggersplatform.com',
  DEVELOPER_URL: 'https://jointriggers.io',
  TRIGGERS_API_URL: 'https://api.triggersplatform.com',
};
const frontend = ['VITE_SUPABASE_URL', 'VITE_SUPABASE_ANON_KEY', 'VITE_PUBLIC_SITE_URL', 'VITE_APP_URL', 'VITE_DEVELOPER_URL', 'VITE_API_URL'];
const server = ['SUPABASE_URL', 'SUPABASE_ANON_KEY', 'SUPABASE_SERVICE_ROLE_KEY', 'OPENAI_API_KEY', 'RESEND_API_KEY', 'PUBLIC_SITE_URL', 'APP_URL', 'DEVELOPER_URL', 'TRIGGERS_API_URL'];
const e2e = ['E2E_BASE_URL', 'E2E_USER_A_EMAIL', 'E2E_USER_A_PASSWORD'];

function parseEnv(file) {
  if (!fs.existsSync(file)) return {};
  return Object.fromEntries(fs.readFileSync(file, 'utf8').split(/\r?\n/).map(line => line.match(/^([A-Z][A-Z0-9_]*)=(.*)$/)).filter(Boolean).map(match => [match[1], match[2].replace(/^['"]|['"]$/g, '')]));
}
const local = { ...parseEnv('.env'), ...parseEnv('.env.development.local'), ...parseEnv('.env.local'), ...process.env };
const mode = process.argv[2] || 'contract';
let failed = false;
const line = (name, status) => console.log(`${name.padEnd(34)} ${status}`);
const requireNames = (names, source) => names.forEach(name => { const ok = Boolean(source[name]?.trim()); line(name, ok ? 'PASS' : 'FAIL (missing)'); failed ||= !ok; });
const requireUrl = (name, source, https = false) => {
  try { const url = new URL(source[name]); if (https && url.protocol !== 'https:') throw new Error(); line(name, 'PASS'); } catch { line(name, https ? 'FAIL (valid HTTPS URL required)' : 'FAIL (valid URL required)'); failed = true; }
};

console.log(`TRIGGERS ENVIRONMENT CHECK (${mode})`);
if (mode === 'contract') {
  const example = parseEnv('.env.example');
  [...frontend, ...server, 'E2E_BASE_URL', 'E2E_ALLOW_MUTATIONS', 'E2E_GROWTH_ISOLATED'].forEach(name => { const ok = Object.hasOwn(example, name); line(name, ok ? 'DECLARED' : 'FAIL (not declared)'); failed ||= !ok; });
  if (example.E2E_ALLOW_MUTATIONS !== 'false') { line('E2E_ALLOW_MUTATIONS default', 'FAIL (must be false)'); failed = true; }
  if (example.E2E_GROWTH_ISOLATED !== 'false') { line('E2E_GROWTH_ISOLATED default', 'FAIL (must be false)'); failed = true; }
} else if (mode === 'frontend') {
  requireNames(frontend, local);
  ['VITE_SUPABASE_URL', 'VITE_PUBLIC_SITE_URL', 'VITE_APP_URL', 'VITE_DEVELOPER_URL', 'VITE_API_URL'].forEach(name => requireUrl(name, local));
} else if (mode === 'server') {
  requireNames(server, local);
  ['SUPABASE_URL', 'PUBLIC_SITE_URL', 'APP_URL', 'DEVELOPER_URL', 'TRIGGERS_API_URL'].forEach(name => requireUrl(name, local));
} else if (mode === 'e2e') {
  requireNames(e2e, local); requireUrl('E2E_BASE_URL', local);
  const mutation = (local.E2E_ALLOW_MUTATIONS || 'false').toLowerCase();
  const safe = mutation === 'false' || mutation === 'true';
  line('E2E_ALLOW_MUTATIONS', safe ? `${mutation.toUpperCase()} (explicit)` : 'FAIL (boolean required)'); failed ||= !safe;
} else if (mode === 'production') {
  requireNames([...frontend, ...server], local);
  Object.entries(canonical).forEach(([name, expected]) => { const ok = local[name] === expected; line(name, ok ? 'PASS' : 'FAIL (canonical value required)'); failed ||= !ok; });
  ['VITE_SUPABASE_URL', ...Object.keys(canonical)].forEach(name => requireUrl(name, local, true));
} else { console.error('Unknown context. Use contract, frontend, server, e2e, or production.'); process.exit(2); }
console.log(failed ? 'Result: FAIL' : 'Result: PASS');
process.exit(failed ? 1 : 0);
