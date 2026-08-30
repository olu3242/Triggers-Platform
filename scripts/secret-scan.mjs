import fs from 'node:fs';

const tracked = fs.readFileSync(0, 'utf8').split(/\0|\r?\n/).filter(Boolean);
const trackedEnv = tracked.filter(file => /^\.env(?:\.|$)/.test(file) && file !== '.env.example');
const browserSecrets = ['SUPABASE_SERVICE_ROLE_KEY', 'OPENAI_API_KEY', 'RESEND_API_KEY', 'CRON_SECRET', 'WEBHOOK_SIGNING_SECRET'];
const frontendFiles = tracked.filter(file => file.startsWith('src/') && /\.(?:ts|tsx|js|jsx)$/.test(file));
const findings = [];
for (const file of trackedEnv) findings.push(`${file}: tracked environment file is prohibited`);
for (const file of frontendFiles) {
  const text = fs.readFileSync(file, 'utf8');
  for (const name of browserSecrets) {
    if (text.includes(`import.meta.env.${name}`) || text.includes(`VITE_${name}`)) findings.push(`${file}: browser secret reference ${name}`);
  }
}
const example = fs.readFileSync('.env.example', 'utf8');
for (const [index, line] of example.split(/\r?\n/).entries()) {
  if (/^(?:OPENAI_API_KEY|SUPABASE_SERVICE_ROLE_KEY|RESEND_API_KEY|CRON_SECRET|WEBHOOK_SIGNING_SECRET)=\S+/.test(line)) findings.push(`.env.example:${index + 1}: secret placeholder must be empty`);
}
if (findings.length) { console.error('SECRET SCAN FAIL'); findings.forEach(item => console.error(item)); process.exit(1); }
console.log('SECRET SCAN PASS');
