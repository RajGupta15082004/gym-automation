// Generates n8n/workflows/*.json. Run: npm run workflows
// If you edit a workflow in the n8n editor, export it from there instead:
// re-running this script and importing again would overwrite those edits.
import fs from 'node:fs';
import { createHash } from 'node:crypto';

const root = new URL('../', import.meta.url);
const templates = JSON.parse(fs.readFileSync(new URL('n8n/templates.json', root)));
const PG = { postgres: { id: 'gymPostgresCred1', name: 'Gym Postgres' } };
const uuid = (s) => createHash('sha1').update(s).digest('hex').replace(/^(.{8})(.{4})(.{4})(.{4})(.{12}).*/, '$1-$2-$3-$4-$5');

function workflow(id, name) {
  const nodes = [], connections = {};
  const add = (type, typeVersion, nodeName, pos, parameters, extra = {}) => {
    nodes.push({ id: uuid(id + nodeName), name: nodeName, type: `n8n-nodes-base.${type}`, typeVersion, position: [pos[0] * 230, pos[1] * 180], parameters, ...extra });
    return nodeName;
  };
  const w = {
    code: (n, p, jsCode, each) => add('code', 2, n, p, { ...(each ? { mode: 'runOnceForEachItem' } : {}), jsCode: jsCode.trim() }),
    pg: (n, p, query, json = '$json') => add('postgres', 2.6, n, p, {
      operation: 'executeQuery', query: query.trim(),
      options: { queryBatching: 'independently', ...(json ? { queryReplacement: `={{ [JSON.stringify(${json})] }}` } : {}) },
    }, { credentials: PG }),
    hook: (n, p, method, path, raw) => add('webhook', 2, n, p, { httpMethod: method, path: `gym/${path}`, responseMode: 'responseNode', options: raw ? { rawBody: true } : {} }, { webhookId: uuid(path + method) }),
    respond: (n, p, body, code = '200', text) => add('respondToWebhook', 1.1, n, p, { respondWith: text ? 'text' : 'json', responseBody: `={{ ${body} }}`, options: { responseCode: `={{ ${code} }}` } }),
    iff: (n, p, expr) => add('if', 2.2, n, p, { conditions: { options: { caseSensitive: true, typeValidation: 'loose', version: 2 }, combinator: 'and', conditions: [{ id: uuid(n), leftValue: `={{ ${expr} }}`, rightValue: '', operator: { type: 'boolean', operation: 'true', singleValue: true } }] }, options: {} }),
    sw: (n, p, expr, keys) => add('switch', 3.2, n, p, { rules: { values: keys.map((k) => ({ renameOutput: true, outputKey: k, conditions: { options: { caseSensitive: true, typeValidation: 'loose', version: 2 }, combinator: 'and', conditions: [{ id: uuid(n + k), leftValue: `={{ ${expr} }}`, rightValue: k, operator: { type: 'string', operation: 'equals' } }] } })) }, options: {} }),
    cron: (n, p, expression) => add('scheduleTrigger', 1.2, n, p, { rule: { interval: [{ field: 'cronExpression', expression }] } }),
    send: (n, p) => add('executeWorkflow', 1.2, n, p, { workflowId: { __rl: true, mode: 'id', value: 'gymWaSend0000001' }, workflowInputs: { mappingMode: 'defineBelow', value: {} }, options: {} }, { onError: 'continueRegularOutput' }),
    add,
    note: (p, content, width = 420, height = 150) => nodes.push({ id: uuid(id + content), name: 'Note', type: 'n8n-nodes-base.stickyNote', typeVersion: 1, position: [p[0] * 230, p[1] * 180], parameters: { content, width, height } }),
    link: (from, to, out = 0) => { const m = ((connections[from] ??= { main: [] }).main); while (m.length <= out) m.push([]); m[out].push({ node: to, type: 'main', index: 0 }); },
    chain: (...ns) => ns.slice(1).forEach((n, i) => w.link(ns[i], n)),
    save: (file) => fs.writeFileSync(new URL(`n8n/workflows/${file}.json`, root), JSON.stringify({ id, name, nodes, connections, active: false, settings: { executionOrder: 'v1', timezone: 'Asia/Kolkata' }, pinData: {} }, null, 2) + '\n'),
  };
  return w;
}

const PHONE = `const phone = (v) => { const d = String(v ?? '').replace(/\\D/g, '').replace(/^0+/, ''); const p = d.length === 10 ? '91' + d : d; return /^91[6-9]\\d{9}$/.test(p) ? p : null; };`;
const TEXT = `const clean = (v, n) => String(v ?? '').replace(/[\\u0000-\\u001f<>]/g, ' ').replace(/\\s+/g, ' ').trim().slice(0, n);`;
const OWNERS = `const owners = String($env.OWNER_PHONES || '').split(',').map((s) => s.replace(/\\D/g, '')).filter(Boolean);`;
const PAID_MESSAGE = `{ json: { audience: 'member', to: r.phone, template: 'payment_confirmed', params: [r.name, r.amount, r.plan, r.expiry], dedupe_key: 'paid:' + ref } }`;
fs.mkdirSync(new URL('n8n/workflows/', root), { recursive: true });

// 1. Shared sender -----------------------------------------------------------
{
  const w = workflow('gymWaSend0000001', 'Gym 01 - Send WhatsApp (shared)');
  w.note([0, -1.2], '### Every outgoing message passes through here\nThe database refuses recipients who have not opted in and anything already sent (`dedupe_key`). With `WA_DRY_RUN=true` messages are only logged.');
  w.add('executeWorkflowTrigger', 1.1, 'Called by other workflows', [0, 0], { inputSource: 'passthrough' });
  w.code('Build message', [1, 0], `
const templates = ${JSON.stringify(Object.fromEntries(Object.entries(templates).map(([k, v]) => [k, v.body])))};
return $input.all().filter((i) => i.json.to && (i.json.template || i.json.text)).map(({ json: j }) => {
  const base = { messaging_product: 'whatsapp', to: j.to };
  let payload, preview;
  if (j.template) {
    // Meta rejects empty parameters and line breaks inside parameters
    const params = (j.params || []).map((p) => String(p ?? '').replace(/\\s+/g, ' ').trim().slice(0, 600) || '-');
    preview = templates[j.template].replace(/\\{\\{(\\d+)\\}\\}/g, (_, n) => params[n - 1] ?? '-');
    payload = { ...base, type: 'template', template: { name: j.template, language: { code: $env.WA_LANG || 'en' }, components: [{ type: 'body', parameters: params.map((text) => ({ type: 'text', text })) }] } };
  } else {
    preview = j.text;
    payload = { ...base, type: 'text', text: { body: j.text.slice(0, 4000), preview_url: false } };
  }
  return { json: { audience: j.audience, to: j.to, template: j.template || null, dedupe_key: j.dedupe_key || null, preview, payload } };
});`);
  w.pg('Check opt-in and reserve', [2, 0], 'select * from queue_message($1::jsonb)');
  w.code('Allowed only', [3, 0], 'return $input.all().filter((i) => i.json.id);');
  w.iff('Dry run?', [4, 0], `$env.WA_DRY_RUN !== 'false'`);
  w.pg('Log as simulated', [5, -0.5], `update messages set status = 'simulated' where id = ($1::jsonb->>'id')::int returning id, status`);
  w.add('httpRequest', 4.2, 'WhatsApp Cloud API', [5, 0.5], {
    method: 'POST', url: '=https://graph.facebook.com/{{ $env.WA_API_VERSION }}/{{ $env.WA_PHONE_NUMBER_ID }}/messages',
    sendHeaders: true, headerParameters: { parameters: [{ name: 'Authorization', value: '=Bearer {{ $env.WA_TOKEN }}' }] },
    sendBody: true, specifyBody: 'json', jsonBody: '={{ JSON.stringify($json.payload) }}', options: { timeout: 15000 },
  }, { onError: 'continueRegularOutput' });
  w.pg('Save result', [6, 0.5], `
update messages set wa_id = $1::jsonb->>'wa_id', error = $1::jsonb->>'error',
  status = case when $1::jsonb->>'wa_id' is null then 'failed' else 'sent' end
where id = ($1::jsonb->>'id')::int returning id, status`,
  `{ id: $('Allowed only').item.json.id, wa_id: $json.messages?.[0]?.id ?? null, error: $json.error ? JSON.stringify($json.error).slice(0, 900) : null }`);
  w.chain('Called by other workflows', 'Build message', 'Check opt-in and reserve', 'Allowed only', 'Dry run?', 'Log as simulated');
  w.link('Dry run?', 'WhatsApp Cloud API', 1); w.link('WhatsApp Cloud API', 'Save result');
  w.save('01-send-whatsapp');
}

// 2. Free trial form ---------------------------------------------------------
{
  const w = workflow('gymTrial00000001', 'Gym 02 - Free trial enquiry');
  w.hook('Trial form', [0, 0], 'POST', 'trial');
  w.code('Validate', [1, 0], `
${PHONE}
${TEXT}
const b = $input.first().json.body || {};
const d = { name: clean(b.name, 60), phone: phone(b.phone), goal: clean(b.goal, 60), slot: clean(b.slot, 40), consent: b.consent === true };
let error = null;
if (d.name.length < 2) error = 'Please enter your name.';
else if (!d.phone) error = 'Please enter a valid 10-digit mobile number.';
return [{ json: { ...d, error, bot: !!b.website } }];`);
  w.iff('Valid?', [2, 0], '!$json.error && !$json.bot');
  w.pg('Save enquiry', [3, -0.5], `
with d as (select $1::jsonb j), ins as (
  insert into enquiries (name, phone, goal, slot, wa_opt_in)
  select j->>'name', j->>'phone', j->>'goal', j->>'slot', (j->>'consent')::boolean from d
  where (select count(*) from enquiries where phone = j->>'phone' and created_at > now() - interval '1 day') < 3
    and (select count(*) from enquiries where created_at > now() - interval '1 hour') < 60
  returning id)
select (select id from ins) as id`);
  w.respond('Thank you', [4, -0.5], '{ ok: true }');
  w.code('Owner alert and auto-reply', [5, -0.5], `
const id = $('Save enquiry').first().json.id;
if (!id) return [];
const d = $('Validate').first().json;
${OWNERS}
return [
  ...owners.map((to) => ({ json: { audience: 'owner', to, template: 'owner_new_enquiry', params: [d.name, '+' + d.phone, d.goal, d.slot], dedupe_key: 'enq-owner:' + id + ':' + to } })),
  { json: { audience: 'lead', to: d.phone, template: 'enquiry_reply', params: [d.name, $env.GYM_NAME, d.slot || 'first available'], dedupe_key: 'enq-lead:' + id } },
];`);
  w.send('Send WhatsApp', [6, -0.5]);
  w.respond('Not accepted', [3, 0.5], '$json.bot ? { ok: true } : { ok: false, error: $json.error }', '$json.bot ? 200 : 400');
  w.chain('Trial form', 'Validate', 'Valid?', 'Save enquiry', 'Thank you', 'Owner alert and auto-reply', 'Send WhatsApp');
  w.link('Valid?', 'Not accepted', 1);
  w.save('02-free-trial');
}

// 3. Reception QR onboarding ---------------------------------------------------
{
  const w = workflow('gymOnboard000001', 'Gym 03 - Member onboarding (QR form)');
  w.hook('Join form', [0, 0], 'POST', 'join');
  w.code('Validate', [1, 0], `
${PHONE}
${TEXT}
const b = $input.first().json.body || {};
const d = { name: clean(b.name, 60), phone: phone(b.phone), plan: clean(b.plan, 20), start: String(b.start || ''), consent: b.consent === true };
const days = (Date.parse(d.start) - Date.now()) / 864e5;
let error = null, code = 400;
if (!$env.JOIN_KEY || b.key !== $env.JOIN_KEY) { error = 'Please scan the QR code at reception to open this form.'; code = 403; }
else if (d.name.length < 2) error = 'Please enter your name.';
else if (!d.phone) error = 'Please enter a valid 10-digit mobile number.';
else if (!/^\\d{4}-\\d{2}-\\d{2}$/.test(d.start) || !(days > -32 && days < 61)) error = 'Start date must be within the last month or the next two months.';
return [{ json: { ...d, error, code } }];`);
  w.iff('Valid?', [2, 0], '!$json.error');
  w.pg('Save member', [3, -0.5], `
with d as (select $1::jsonb j), ins as (
  insert into members (name, phone, plan_code, start_date, expiry_date, wa_opt_in, opt_in_at)
  select j->>'name', j->>'phone', p.code, (j->>'start')::date, ((j->>'start')::date + make_interval(months => p.months))::date,
         (j->>'consent')::boolean, case when (j->>'consent')::boolean then now() end
  from d join plans p on p.code = j->>'plan' and p.is_active
  on conflict (phone) do nothing
  returning *)
select i.id, i.name, i.phone, p.name as plan, p.price,
       to_char(i.start_date, 'DD Mon YYYY') as start, to_char(i.expiry_date, 'DD Mon YYYY') as expiry,
       exists (select 1 from members m, d where m.phone = d.j->>'phone') as already
from d left join ins i on true left join plans p on p.code = i.plan_code`);
  w.respond('Result', [4, -0.5], `$json.id ? { ok: true, plan: $json.plan, price: $json.price, start: $json.start, expiry: $json.expiry } : { ok: false, error: $json.already ? 'This number is already registered. Please speak to reception to renew.' : 'Please choose a plan.' }`, '$json.id ? 200 : 409');
  w.code('Welcome message', [5, -0.5], `
const m = $('Save member').first().json;
if (!m.id) return [];
return [{ json: { audience: 'member', to: m.phone, template: 'member_welcome', params: [m.name, $env.GYM_NAME, m.plan, m.start, m.expiry, 'pending, Rs ' + m.price], dedupe_key: 'welcome:' + m.id } }];`);
  w.send('Send WhatsApp', [6, -0.5]);
  w.respond('Not accepted', [3, 0.5], '{ ok: false, error: $json.error }', '$json.code');
  w.chain('Join form', 'Validate', 'Valid?', 'Save member', 'Result', 'Welcome message', 'Send WhatsApp');
  w.link('Valid?', 'Not accepted', 1);
  w.save('03-member-onboarding');
}

// 4. Fee reminders -------------------------------------------------------------
{
  const w = workflow('gymReminders0001', 'Gym 04 - Fee reminders (daily 9 AM)');
  w.cron('Every day 9 AM', [0, 0], '0 9 * * *');
  w.pg('Expiring in 3, 1, 0 days', [1, 0], `
select m.id, m.name, m.phone, m.plan_name, m.price, m.days_left, to_char(m.expiry_date, 'DD Mon YYYY') as expiry,
       'rem:' || m.id || ':' || m.expiry_date || ':' || m.days_left as key
from members_live m
where m.days_left in (3, 1, 0) and m.wa_opt_in
  and not exists (select 1 from messages x where x.dedupe_key = 'rem:' || m.id || ':' || m.expiry_date || ':' || m.days_left and x.status <> 'failed')`, null);
  w.code('Due members', [2, 0], 'return $input.all().filter((i) => i.json.id);');
  w.iff('Razorpay set up?', [3, 0], '!!$env.RAZORPAY_KEY_ID');
  w.add('httpRequest', 4.2, 'Create payment link', [4, -0.5], {
    method: 'POST', url: 'https://api.razorpay.com/v1/payment_links', sendHeaders: true,
    headerParameters: { parameters: [{ name: 'Authorization', value: `={{ 'Basic ' + ($env.RAZORPAY_KEY_ID + ':' + $env.RAZORPAY_KEY_SECRET).base64Encode() }}` }] },
    sendBody: true, specifyBody: 'json',
    jsonBody: `={{ JSON.stringify({ amount: $json.price * 100, currency: 'INR', description: $json.plan_name + ' membership renewal', customer: { name: $json.name, contact: '+' + $json.phone }, notify: { sms: false, email: false }, reference_id: $json.key.slice(0, 40), notes: { member_id: String($json.id) } }) }}`,
    options: { timeout: 15000 },
  }, { onError: 'continueRegularOutput' });
  w.code('Write reminder', [5, 0], `
const m = $('Due members').item.json;
const link = $json.short_url || ($env.SITE_URL + '/pay?m=' + m.id + '&a=' + m.price);
const when = { 0: 'today', 1: 'tomorrow', 3: 'in 3 days' }[m.days_left];
return { json: { audience: 'member', to: m.phone, template: 'membership_reminder', params: [m.name, m.plan_name, $env.GYM_NAME, when, m.expiry, m.price, link], dedupe_key: m.key } };`, true);
  w.send('Send WhatsApp', [6, 0]);
  w.add('manualTrigger', 1, 'Run now', [0, 1], {}); w.link('Run now', 'Expiring in 3, 1, 0 days');
  w.chain('Every day 9 AM', 'Expiring in 3, 1, 0 days', 'Due members', 'Razorpay set up?', 'Create payment link', 'Write reminder', 'Send WhatsApp');
  w.link('Razorpay set up?', 'Write reminder', 1);
  w.save('04-fee-reminders');
}

// 5. Razorpay auto-renewal --------------------------------------------------------
{
  const w = workflow('gymRazorpay00001', 'Gym 05 - Online payment auto-renewal');
  w.note([0, -1.2], '### Razorpay webhook\nSubscribe to `payment_link.paid`. The signature is checked against the raw body, and a retried webhook can never renew twice.');
  w.hook('Razorpay webhook', [0, 0], 'POST', 'razorpay', true);
  w.code('Verify signature', [1, 0], `
const crypto = require('crypto');
const raw = await this.helpers.getBinaryDataBuffer(0, 'data');
const secret = $env.RAZORPAY_WEBHOOK_SECRET;
const got = Buffer.from(String($input.first().json.headers['x-razorpay-signature'] || ''));
const want = Buffer.from(crypto.createHmac('sha256', secret || 'unset').update(raw).digest('hex'));
if (!secret || got.length !== want.length || !crypto.timingSafeEqual(got, want)) return [{ json: { apply: false, code: 401 } }];
const e = JSON.parse(raw.toString('utf8'));
const pay = e.payload?.payment?.entity, link = e.payload?.payment_link?.entity;
const member = Number(link?.notes?.member_id);
if (e.event !== 'payment_link.paid' || !pay?.id || !Number.isInteger(member)) return [{ json: { apply: false, code: 200 } }];
return [{ json: { apply: true, code: 200, member, amount: Math.round(pay.amount / 100), ref: 'rzp:' + pay.id } }];`);
  w.iff('Payment for a member?', [2, 0], '$json.apply');
  w.pg('Renew membership', [3, -0.5], `select apply_payment((j->>'member')::int, (j->>'amount')::int, 'online', j->>'ref') as result from (select $1::jsonb j) d`);
  w.respond('Acknowledge', [4, -0.5], '{ ok: true }');
  w.code('Confirmation', [5, -0.5], `
const r = $('Renew membership').first().json.result, ref = $('Verify signature').first().json.ref;
return r.ok && !r.duplicate ? [${PAID_MESSAGE}] : [];`);
  w.send('Send WhatsApp', [6, -0.5]);
  w.respond('Ignore or reject', [3, 0.5], '{ ok: $json.code === 200 }', '$json.code');
  w.chain('Razorpay webhook', 'Verify signature', 'Payment for a member?', 'Renew membership', 'Acknowledge', 'Confirmation', 'Send WhatsApp');
  w.link('Payment for a member?', 'Ignore or reject', 1);
  w.save('05-razorpay-renewal');
}

// 6. Incoming WhatsApp: owner commands, STOP/START, delivery status ----------------
{
  const w = workflow('gymWhatsApp00001', 'Gym 06 - WhatsApp inbox and owner commands');
  w.note([0, -2.2], '### Owner commands\n`report` `pending` `paid Rahul` `paid Rahul 1500` `paid 9876543210` `help`\nOnly numbers in `OWNER_PHONES` can use these. Anyone can send STOP or START.');
  w.hook('Meta verification', [0, -1], 'GET', 'whatsapp');
  w.respond('Return challenge', [1, -1], `$env.WA_VERIFY_TOKEN && $json.query['hub.verify_token'] === $env.WA_VERIFY_TOKEN ? $json.query['hub.challenge'] : 'forbidden'`, `$env.WA_VERIFY_TOKEN && $json.query['hub.verify_token'] === $env.WA_VERIFY_TOKEN ? 200 : 403`, true);
  w.chain('Meta verification', 'Return challenge');
  w.hook('Incoming message', [0, 0], 'POST', 'whatsapp', true);
  w.code('Verify signature', [1, 0], `
const crypto = require('crypto');
const raw = await this.helpers.getBinaryDataBuffer(0, 'data');
const secret = $env.WA_APP_SECRET;
if (secret) {
  const got = Buffer.from(String($input.first().json.headers['x-hub-signature-256'] || ''));
  const want = Buffer.from('sha256=' + crypto.createHmac('sha256', secret).update(raw).digest('hex'));
  if (got.length !== want.length || !crypto.timingSafeEqual(got, want)) return [{ json: { code: 401, events: [] } }];
} else if ($env.WA_DRY_RUN !== 'true') return [{ json: { code: 401, events: [] } }]; // unsigned only while testing
const events = [];
for (const entry of JSON.parse(raw.toString('utf8')).entry || []) for (const c of entry.changes || []) {
  for (const m of c.value?.messages || []) events.push({ kind: 'message', wa_id: m.id, phone: m.from, text: (m.text?.body || m.button?.text || '[' + m.type + ']').slice(0, 1000) });
  for (const s of c.value?.statuses || []) events.push({ kind: 'status', wa_id: s.id, status: s.status, error: s.errors ? JSON.stringify(s.errors) : null });
}
return [{ json: { code: 200, events } }];`);
  w.respond('Acknowledge', [2, 0], '{ ok: $json.code === 200 }', '$json.code');
  w.code('Split events', [3, 0], `return $('Verify signature').first().json.events.map((json) => ({ json }));`);
  w.sw('Message or status?', [4, 0], '$json.kind', ['message', 'status']);
  w.pg('Update delivery status', [5, 1], `
update messages set status = j->>'status', error = j->>'error' from (select $1::jsonb j) d
where wa_id = j->>'wa_id' and not (status = 'read' and j->>'status' <> 'failed')`);
  w.pg('Log once', [5, 0], `
insert into messages (direction, phone, body, wa_id, status)
select 'in', j->>'phone', j->>'text', j->>'wa_id', 'received' from (select $1::jsonb j) d
on conflict (wa_id) do nothing returning phone, body, wa_id`);
  w.code('Read command', [6, 0], `
${OWNERS}
return $input.all().filter((i) => i.json.wa_id).map(({ json: m }) => {
  const t = String(m.body || '').trim(), low = t.toLowerCase();
  const out = { phone: m.phone, wa_id: m.wa_id, cmd: 'other' };
  if (low === 'stop' || low === 'start') out.cmd = low;
  else if (owners.includes(m.phone)) {
    const p = t.match(/^paid\\s+(.+)$/i);
    if (low === 'report' || low === 'pending') out.cmd = low;
    else if (p) {
      const a = p[1].match(/^(.*\\S)\\s+(?:rs\\.?\\s*|₹\\s*)?(\\d{2,6})$/i);
      out.cmd = 'paid'; out.who = (a ? a[1] : p[1]).trim(); out.amount = a ? Number(a[2]) : null;
      const digits = out.who.replace(/[\\s+-]/g, '');
      out.digits = /^\\d{10,12}$/.test(digits) ? digits.slice(-10) : null;
    } else out.cmd = 'help';
  }
  return { json: out };
});`);
  w.sw('Which command?', [7, 0], '$json.cmd', ['report', 'pending', 'paid', 'help', 'stop', 'start', 'other']);
  w.pg('Live numbers', [8, -1.5], `select gym_report() as r, $1::jsonb as c`);
  w.code('Write report', [9, -1.5], `
const rs = (n) => 'Rs ' + Number(n).toLocaleString('en-IN');
return $input.all().map(({ json: { r, c } }) => {
  const list = r.pending_list.slice(0, 25).map((p, i) => (i + 1) + '. ' + p.name + ' - ' + rs(p.price) + (p.days_left < 0 ? ' - expired ' + -p.days_left + ' days ago' : ' - fee pending')).join('\\n') || 'None';
  const pending = '*Pending or overdue: ' + r.pending + ' (' + rs(r.pending_amount) + ')*\\n' + list;
  const text = c.cmd === 'pending' ? pending : '*' + $env.GYM_NAME + ' - ' + r.date + '*\\nActive members: ' + r.active + '\\nExpiring in 7 days: ' + r.expiring + '\\nCollected today: ' + rs(r.today) + '\\nCollected this month: ' + rs(r.month) + '\\nNew enquiries: ' + r.new_enquiries + '\\n\\n' + pending;
  return { json: { audience: 'reply', to: c.phone, text } };
});`);
  w.pg('Find member and renew', [8, -0.5], `
with d as (select $1::jsonb j),
hits as (
  select m.id, m.name, m.phone, m.plan_name, lower(m.name) = lower(d.j->>'who') as exact from members_live m, d
  where case when d.j->>'digits' is not null then right(m.phone, 10) = d.j->>'digits'
        else position(lower(d.j->>'who') in lower(m.name)) > 0 end),
pick as (select * from hits where exact or not exists (select 1 from hits where exact))
select d.j as c, (select coalesce(jsonb_agg(to_jsonb(p) - 'exact'), '[]') from pick p) as matches,
  case when (select count(*) from pick) = 1
    then apply_payment((select id from pick), (d.j->>'amount')::int, 'cash', 'wa:' || (d.j->>'wa_id')) end as result
from d`);
  w.code('Payment reply', [9, -0.5], `
return $input.all().flatMap(({ json: { c, matches, result: r } }) => {
  const reply = (text) => ({ json: { audience: 'reply', to: c.phone, text } });
  if (!matches.length) return [reply('No member found for "' + c.who + '". Check the spelling or send: paid 9876543210')];
  if (matches.length > 1) return [reply(matches.length + ' members match "' + c.who + '". Nothing was changed. Send one of these:\\n' + matches.slice(0, 10).map((m) => 'paid ' + m.phone.slice(-10) + '  (' + m.name + ', ' + m.plan_name + ')').join('\\n'))];
  if (!r?.ok || r.duplicate) return [];
  const ref = 'wa:' + c.wa_id;
  return [reply('Done. Rs ' + r.amount + ' cash recorded for ' + r.name + '. ' + r.plan + ' valid till ' + r.expiry + '.'), ${PAID_MESSAGE}];
});`);
  w.code('Help text', [8, 0.3], `return $input.all().map(({ json: c }) => ({ json: { audience: 'reply', to: c.phone, text: 'Commands:\\nreport - live summary\\npending - unpaid and overdue members\\npaid Rahul - record cash at plan price\\npaid Rahul 1500 - record a different amount\\npaid 9876543210 - use a phone number' } }));`);
  w.pg('Update opt-in', [8, 1.1], `
with d as (select $1::jsonb j),
m as (update members set wa_opt_in = (j->>'cmd' = 'start'), opt_in_at = case when j->>'cmd' = 'start' then now() else opt_in_at end from d where phone = j->>'phone' returning 1),
e as (update enquiries set wa_opt_in = (j->>'cmd' = 'start') from d where phone = j->>'phone' returning 1)
select j->>'phone' as phone, j->>'cmd' as cmd from d`);
  w.code('Opt-in reply', [9, 1.1], `return $input.all().map(({ json: c }) => ({ json: { audience: 'reply', to: c.phone, text: c.cmd === 'start' ? 'You will receive membership updates again. Reply STOP any time to stop.' : 'Done. You will not get any more reminders from us. Reply START to turn them back on.' } }));`);
  w.pg('Mark enquiry responded', [8, 2], `update enquiries set status = 'responded' where phone = $1::jsonb->>'phone' and status = 'new'`);
  w.send('Send WhatsApp', [10, 0]);
  w.chain('Incoming message', 'Verify signature', 'Acknowledge', 'Split events', 'Message or status?', 'Log once', 'Read command', 'Which command?');
  w.link('Message or status?', 'Update delivery status', 1);
  ['Live numbers', 'Live numbers', 'Find member and renew', 'Help text', 'Update opt-in', 'Update opt-in', 'Mark enquiry responded'].forEach((n, i) => w.link('Which command?', n, i));
  w.chain('Live numbers', 'Write report', 'Send WhatsApp'); w.chain('Find member and renew', 'Payment reply', 'Send WhatsApp');
  w.link('Help text', 'Send WhatsApp'); w.chain('Update opt-in', 'Opt-in reply', 'Send WhatsApp');
  w.save('06-whatsapp-inbox');
}

// 7. Morning report ----------------------------------------------------------------
{
  const w = workflow('gymDailyReport01', 'Gym 07 - Owner morning report (daily 8 AM)');
  w.cron('Every day 8 AM', [0, 0], '0 8 * * *');
  w.pg('Live numbers', [1, 0], 'select gym_report() as r', null);
  w.code('Write report', [2, 0], `
const r = $input.first().json.r;
${OWNERS}
const names = r.pending_list.slice(0, 10).map((p) => p.name).join(', ') + (r.pending > 10 ? ' and ' + (r.pending - 10) + ' more' : '');
return owners.map((to) => ({ json: { audience: 'owner', to, template: 'owner_daily_report', params: [r.date, r.active, r.expiring, r.yesterday, r.month, r.pending, r.pending_amount, names || 'none'], dedupe_key: 'daily:' + r.date + ':' + to } }));`);
  w.send('Send WhatsApp', [3, 0]);
  w.add('manualTrigger', 1, 'Run now', [0, 1], {}); w.link('Run now', 'Live numbers');
  w.chain('Every day 8 AM', 'Live numbers', 'Write report', 'Send WhatsApp');
  w.save('07-morning-report');
}

// 8. 24-hour enquiry follow-up -------------------------------------------------------
{
  const w = workflow('gymFollowup00001', 'Gym 08 - Enquiry follow-up (24 hours)');
  w.cron('Hourly, 9 AM to 8 PM', [0, 0], '0 9-20 * * *');
  w.pg('No response in 24 hours', [1, 0], `
update enquiries set followup_sent_at = now()
where status = 'new' and followup_sent_at is null and created_at < now() - interval '24 hours' and created_at > now() - interval '7 days'
returning id, name, phone, to_char(created_at, 'DD Mon') as day`, null);
  w.code('Write follow-ups', [2, 0], `
${OWNERS}
return $input.all().filter((i) => i.json.id).flatMap(({ json: e }) => [
  { json: { audience: 'lead', to: e.phone, template: 'enquiry_followup', params: [e.name, $env.GYM_NAME], dedupe_key: 'fu-lead:' + e.id } },
  ...owners.map((to) => ({ json: { audience: 'owner', to, template: 'owner_followup', params: [e.name, '+' + e.phone, e.day], dedupe_key: 'fu-owner:' + e.id + ':' + to } })),
]);`);
  w.send('Send WhatsApp', [3, 0]);
  w.add('manualTrigger', 1, 'Run now', [0, 1], {}); w.link('Run now', 'No response in 24 hours');
  w.chain('Hourly, 9 AM to 8 PM', 'No response in 24 hours', 'Write follow-ups', 'Send WhatsApp');
  w.save('08-enquiry-followup');
}

// 9. Owner dashboard API ----------------------------------------------------------------
{
  const w = workflow('gymDashboard0001', 'Gym 09 - Owner dashboard API');
  w.note([0, -1.2], '### PIN protected\n5 wrong PINs from one address (or 30 in total) lock the dashboard for 15 minutes.');
  w.hook('Dashboard request', [0, 0], 'POST', 'dashboard');
  w.pg('Recent failures', [1, 0], `
select count(*) filter (where ip = $1::jsonb->>'ip') as mine, count(*) as total from login_failures where at > now() - interval '15 minutes'`,
  `{ ip: $json.headers['x-real-ip'] || 'direct' }`);
  w.code('Check PIN', [2, 0], `
const crypto = require('crypto');
const req = $('Dashboard request').first().json, b = req.body || {}, f = $input.first().json;
const ip = req.headers['x-real-ip'] || 'direct';
const hash = (s) => crypto.createHash('sha256').update(String(s ?? '')).digest();
if (Number(f.mine) >= 5 || Number(f.total) >= 30) return [{ json: { ok: false, code: 429, ip, count: false, error: 'Too many wrong attempts. Try again in 15 minutes.' } }];
if (!$env.OWNER_PIN || !crypto.timingSafeEqual(hash(b.pin), hash($env.OWNER_PIN))) return [{ json: { ok: false, code: 401, ip, count: true, error: 'Wrong PIN.' } }];
const id = Number(b.id);
const action = ['paid', 'close'].includes(b.action) && Number.isInteger(id) ? b.action : 'data';
const amount = Number.isInteger(b.amount) && b.amount > 0 && b.amount < 1000000 ? b.amount : null;
const ref = 'dash:' + (/^[\\w-]{16,64}$/.test(b.ref || '') ? b.ref : crypto.randomUUID());
return [{ json: { ok: true, action, id: action === 'data' ? null : id, amount, ref } }];`);
  w.iff('PIN correct?', [3, 0], '$json.ok');
  w.pg('Apply action', [4, -0.5], `
with d as (select $1::jsonb j),
c as (update enquiries set status = 'closed' from d where j->>'action' = 'close' and id = (j->>'id')::int returning 1)
select case when j->>'action' = 'paid' then apply_payment((j->>'id')::int, (j->>'amount')::int, 'dashboard', j->>'ref') end as result from d`);
  w.pg('Load dashboard', [5, -0.5], 'select dashboard_data() as data', null);
  w.respond('Dashboard data', [6, -0.5], '{ ok: true, data: $json.data }');
  w.code('Confirmation', [7, -0.5], `
const r = $('Apply action').first().json.result, ref = $('Check PIN').first().json.ref;
return r?.ok && !r.duplicate ? [${PAID_MESSAGE}] : [];`);
  w.send('Send WhatsApp', [8, -0.5]);
  w.pg('Record failure', [4, 0.5], `
with d as (select $1::jsonb j), i as (insert into login_failures (ip) select j->>'ip' from d where (j->>'count')::boolean returning 1)
select j->>'error' as error, (j->>'code')::int as code from d`);
  w.respond('Refuse', [5, 0.5], '{ ok: false, error: $json.error }', '$json.code');
  w.chain('Dashboard request', 'Recent failures', 'Check PIN', 'PIN correct?', 'Apply action', 'Load dashboard', 'Dashboard data', 'Confirmation', 'Send WhatsApp');
  w.link('PIN correct?', 'Record failure', 1); w.link('Record failure', 'Refuse');
  w.save('09-owner-dashboard');
}
console.log('Workflows written:', fs.readdirSync(new URL('n8n/workflows/', root)).length);
