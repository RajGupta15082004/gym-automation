// End-to-end tests against the running stack. Only runs in WhatsApp dry-run mode.
// Resets the demo data first and removes its own test records afterwards.
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';
import { createHmac } from 'node:crypto';
process.chdir(new URL('..', import.meta.url).pathname);
const env = Object.fromEntries(fs.readFileSync('.env', 'utf8').split('\n').filter((l) => /^[A-Z]/.test(l)).map((l) => [l.slice(0, l.indexOf('=')), l.slice(l.indexOf('=') + 1)]));
if (env.WA_DRY_RUN === 'false') { console.error('Refusing to run: WA_DRY_RUN is false, so tests would message real people.'); process.exit(1); }
const API = `http://localhost:${env.HTTP_PORT}/api`, OWNER = env.OWNER_PHONES.split(',')[0].trim();
const sql = (q) => execFileSync('docker', ['compose', 'exec', '-T', 'db', 'psql', '-U', 'gym', '-d', 'gym', '-qAt', '-v', 'ON_ERROR_STOP=1'], { input: q, stdio: ['pipe', 'pipe', 'inherit'] }).toString().trim();
const post = async (path, body, headers = {}) => { const r = await fetch(`${API}/${path}`, { method: 'POST', headers: { 'content-type': 'application/json', ...headers }, body: typeof body === 'string' ? body : JSON.stringify(body) }); return { status: r.status, body: await r.json().catch(() => null) }; };
const settle = async (q, want, ms = 9000) => { const end = Date.now() + ms; let v; do { v = sql(q); if (v === String(want)) return v; await new Promise((r) => setTimeout(r, 300)); } while (Date.now() < end); return v; };
let bad = 0;
const check = (name, got, want) => { const ok = String(got) === String(want); if (!ok) bad++; console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${ok ? '' : `  (got ${got}, wanted ${want})`}`); };
const run = Date.now();
let n = 0;
const wa = async (text, from = OWNER, id = `wamid.test.${run}.${++n}`) => { const raw = JSON.stringify({ entry: [{ changes: [{ value: { messages: [{ id, from, type: 'text', text: { body: text } }] } }] }] }); return post('whatsapp', raw, env.WA_APP_SECRET ? { 'x-hub-signature-256': 'sha256=' + createHmac('sha256', env.WA_APP_SECRET).update(raw).digest('hex') } : {}); };
const lastReply = async (needle) => (await settle(`select count(*) > 0 from messages where direction='out' and phone='${OWNER}' and id > ${mark} and body ilike '%${needle}%'`, 't')) === 't';
const schedule = (id) => execFileSync('docker', ['compose', 'exec', '-T', '-e', 'N8N_RUNNERS_BROKER_PORT=5699', 'n8n', 'n8n', 'execute', `--id=${id}`], { stdio: ['ignore', 'pipe', 'pipe'] });
const clean = () => sql(`delete from members where phone='919000000031'; delete from enquiries where phone='919000000032'; delete from messages where phone like '9190000000%'; delete from login_failures;`);

clean(); sql(fs.readFileSync('db/demo.sql', 'utf8'));
let mark = Number(sql('select coalesce(max(id),0) from messages'));

console.log('\nFree trial');
check('rejects a bad phone', (await post('trial', { name: 'Test', phone: '123' })).status, 400);
check('accepts an enquiry', (await post('trial', { name: 'Test Lead', phone: '90000 00032', goal: 'Strength', slot: 'Evening', consent: true })).status, 200);
check('owner alert and auto-reply logged', await settle(`select count(*) from messages where id > ${mark} and template in ('owner_new_enquiry','enquiry_reply') and status='simulated'`, 2), 2);

console.log('\nReception onboarding');
const today = new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });
const join = { key: env.JOIN_KEY, name: 'Test Member', phone: '9000000031', plan: 'pro-3', start: today, consent: true };
check('rejects without the QR key', (await post('join', { ...join, key: 'x' })).status, 403);
check('creates the member', (await post('join', join)).status, 200);
check('expiry is 3 months out, fee pending', sql(`select expiry_date = (start_date + interval '3 months')::date and fee_status='pending' from members where phone='919000000031'`), 't');
check('welcome message logged', await settle(`select count(*) from messages where template='member_welcome' and phone='919000000031' and status='simulated'`, 1), 1);
check('same number cannot register twice', (await post('join', join)).status, 409);

console.log('\nRazorpay');
const member = sql(`select id from members where phone='919000000001'`), exp = (p) => sql(`select expiry_date from members where phone='${p}'`);
const want = sql(`select (expiry_date + interval '1 month')::date from members where phone='919000000001'`);
const hook = JSON.stringify({ event: 'payment_link.paid', payload: { payment: { entity: { id: `pay_${run}`, amount: 200000 } }, payment_link: { entity: { notes: { member_id: member } } } } });
const sig = createHmac('sha256', env.RAZORPAY_WEBHOOK_SECRET).update(hook).digest('hex');
check('forged signature refused', (await post('razorpay', hook, { 'x-razorpay-signature': 'f'.repeat(64) })).status, 401);
check('valid payment accepted', (await post('razorpay', hook, { 'x-razorpay-signature': sig })).status, 200);
check('membership extended one month', exp('919000000001'), want);
await post('razorpay', hook, { 'x-razorpay-signature': sig });
check('retried webhook does not extend again', exp('919000000001'), want);
check('one confirmation message', await settle(`select count(*) from messages where template='payment_confirmed' and phone='919000000001'`, 1), 1);

console.log('\nOwner WhatsApp commands');
mark = Number(sql('select max(id) from messages'));
await wa('report'); check('report', await lastReply('Active members'), true);
await wa('paid Rahul'); check('ambiguous name changes nothing and asks', await lastReply('2 members match'), true);
const id = `wamid.test.${run}.cash`;
await wa('paid Nisha', OWNER, id); check('cash recorded', await lastReply('cash recorded for Nisha'), true);
const nisha = sql(`select (current_date + interval '1 month')::date`);
await wa('paid Nisha', OWNER, id); await new Promise((r) => setTimeout(r, 1500));
check('expired member restarts today, retry ignored', exp('919000000007'), nisha);
await wa('paid 9000000006 1500'); check('phone number and custom amount', await settle(`select amount from payments p join members m on m.id=p.member_id where m.phone='919000000006'`, 1500), 1500);
const before = sql('select count(*) from payments');
await wa('paid Amit', '919000000005'); await new Promise((r) => setTimeout(r, 1500));
check('non-owner cannot record payments', sql('select count(*) from payments'), before);
await wa('STOP', '919000000009'); check('STOP opts out', await settle(`select wa_opt_in from members where phone='919000000009'`, 'f'), 'f');

console.log('\nScheduled jobs');
schedule('gymReminders0001');
check('reminders: 1 day and today, only opted in', await settle(`select string_agg(phone, ',' order by phone) from messages where template='membership_reminder' and status='simulated'`, '919000000003,919000000004'), '919000000003,919000000004');
schedule('gymReminders0001');
check('running again sends no duplicates', sql(`select count(*) from messages where template='membership_reminder'`), 2);
schedule('gymFollowup00001');
check('24-hour follow-up to lead and owner', await settle(`select count(*) from messages where template in ('enquiry_followup','owner_followup')`, 2), 2);
schedule('gymDailyReport01');
check('morning report', await settle(`select count(*) > 0 from messages where template='owner_daily_report' and status='simulated'`, 't'), 't');

console.log('\nOwner dashboard');
const dash = await post('dashboard', { pin: env.OWNER_PIN });
check('correct PIN returns members', dash.status === 200 && dash.body.data.members.length >= 11, true);
for (let i = 0; i < 5; i++) await post('dashboard', { pin: '0' });
check('locked after 5 wrong PINs', (await post('dashboard', { pin: env.OWNER_PIN })).status, 429);

clean(); sql(fs.readFileSync('db/demo.sql', 'utf8'));
console.log(bad ? `\n${bad} check(s) failed` : '\nAll checks passed');
process.exit(bad ? 1 : 0);
