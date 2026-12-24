// One command local setup. Safe to re-run: keeps .env and all data.
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';
import { randomBytes, randomInt } from 'node:crypto';
process.chdir(new URL('..', import.meta.url).pathname);
const dc = (args, input) => execFileSync('docker', ['compose', ...args], { input, stdio: [input ? 'pipe' : 'ignore', 'pipe', 'inherit'] }).toString();
const step = (s) => console.log('\n> ' + s);

if (!fs.existsSync('.env')) {
  step('Creating .env with fresh secrets');
  const hex = (n) => randomBytes(n).toString('hex');
  const made = { POSTGRES_PASSWORD: hex(18), N8N_ENCRYPTION_KEY: hex(24), JOIN_KEY: hex(6), OWNER_PIN: String(randomInt(100000, 1000000)), WA_VERIFY_TOKEN: hex(12), RAZORPAY_WEBHOOK_SECRET: hex(16) };
  fs.writeFileSync('.env', fs.readFileSync('.env.example', 'utf8').replace(/^([A-Z0-9_]+)=$/gm, (l, k) => (made[k] ? `${k}=${made[k]}` : l)), { mode: 0o600 });
}
const env = Object.fromEntries(fs.readFileSync('.env', 'utf8').split('\n').filter((l) => /^[A-Z]/.test(l)).map((l) => [l.slice(0, l.indexOf('=')), l.slice(l.indexOf('=') + 1)]));
const psql = (sql) => dc(['exec', '-T', 'db', 'psql', '-U', 'gym', '-d', 'gym', '-qAt', '-v', 'ON_ERROR_STOP=1'], sql);

step('Building workflows');
execFileSync('node', ['scripts/build-workflows.mjs'], { stdio: 'inherit' });

step('Starting database');
dc(['up', '-d', '--wait', 'db']);
psql(fs.readFileSync('db/schema.sql', 'utf8'));

step('Loading plans from web/src/plans.json');
const term = { 1: 'Monthly', 3: 'Quarterly', 12: 'Yearly' }, q = (s) => `'${String(s).replace(/'/g, "''")}'`;
const rows = JSON.parse(fs.readFileSync('web/src/plans.json')).tiers.flatMap((t) => Object.entries(t.prices).map(([m, p]) => `(${q(`${t.id}-${m}`)}, ${q(`${t.name} ${term[m]}`)}, ${Number(m)}, ${Number(p)}, true)`));
psql(`update plans set is_active = false; insert into plans (code, name, months, price, is_active) values ${rows.join(',')}
  on conflict (code) do update set name = excluded.name, months = excluded.months, price = excluded.price, is_active = true;`);

step('Importing workflows into n8n');
fs.writeFileSync('n8n/credentials.json', JSON.stringify([{ id: 'gymPostgresCred1', name: 'Gym Postgres', type: 'postgres', data: { host: 'db', port: 5432, database: 'gym', user: 'gym', password: env.POSTGRES_PASSWORD, ssl: 'disable' } }]), { mode: 0o644 });
try {
  dc(['stop', 'n8n']);
  const ids = fs.readdirSync('n8n/workflows').sort().map((f) => JSON.parse(fs.readFileSync(`n8n/workflows/${f}`)).id);
  const script = ['n8n import:credentials --input=/import/credentials.json', 'n8n import:workflow --separate --input=/import/workflows', ...ids.map((id) => `n8n publish:workflow --id=${id}`)].join(' && ');
  dc(['run', '--rm', '-T', '--entrypoint', 'sh', 'n8n', '-c', script]);
} finally { fs.rmSync('n8n/credentials.json', { force: true }); }

step('Starting n8n and web server');
dc(['up', '-d', '--quiet-pull']);
process.stdout.write('Waiting for n8n');
let up = false;
for (let i = 0; i < 60 && !up; i++) {
  up = await fetch(`http://localhost:5678/webhook/gym/whatsapp?hub.verify_token=${env.WA_VERIFY_TOKEN}&hub.challenge=ok`).then((r) => r.ok).catch(() => false);
  if (!up) { process.stdout.write('.'); await new Promise((r) => setTimeout(r, 2000)); }
}
if (!up) { console.error('\nn8n did not become ready. Check: docker compose logs n8n'); process.exit(1); }
console.log(`

Ready.
  Website          ${env.SITE_URL}
  Owner dashboard  ${env.SITE_URL}/owner   PIN ${env.OWNER_PIN}
  Reception form   ${env.SITE_URL}/join?k=${env.JOIN_KEY}
  n8n editor       http://localhost:5678
  WhatsApp         ${env.WA_DRY_RUN === 'false' ? 'LIVE' : 'dry run (nothing is sent)'}
`);
