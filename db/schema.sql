-- TAQAT gym automation schema. Safe to re-run.
-- Business rules that must never be bypassed (idempotent payments, opt-in
-- checks, de-duplicated messages) live here so every n8n workflow shares them.

create table if not exists plans (
  code       text primary key,
  name       text not null,
  months     int  not null check (months > 0),
  price      int  not null check (price >= 0),   -- whole rupees
  is_active  boolean not null default true
);

create table if not exists members (
  id          serial primary key,
  name        text not null,
  phone       text not null unique check (phone ~ '^91[6-9][0-9]{9}$'),
  plan_code   text not null references plans(code),
  start_date  date not null,
  expiry_date date not null,
  fee_status  text not null default 'pending' check (fee_status in ('pending','paid')),
  wa_opt_in   boolean not null default false,
  opt_in_at   timestamptz,
  is_demo     boolean not null default false,
  created_at  timestamptz not null default now()
);

create table if not exists payments (
  id           serial primary key,
  member_id    int not null references members(id) on delete cascade,
  amount       int not null check (amount > 0),
  method       text not null check (method in ('cash','online','dashboard')),
  provider_ref text not null unique,             -- makes webhook retries harmless
  period_end   date not null,
  paid_at      timestamptz not null default now()
);
create index if not exists payments_paid_at_idx on payments(paid_at);

create table if not exists enquiries (
  id               serial primary key,
  name             text not null,
  phone            text not null,
  goal             text,
  slot             text,
  wa_opt_in        boolean not null default false,
  status           text not null default 'new' check (status in ('new','responded','closed')),
  followup_sent_at timestamptz,
  is_demo          boolean not null default false,
  created_at       timestamptz not null default now()
);
create index if not exists enquiries_phone_idx on enquiries(phone);

create table if not exists messages (
  id         serial primary key,
  direction  text not null check (direction in ('in','out')),
  phone      text not null,
  template   text,
  body       text,
  payload    jsonb,
  dedupe_key text unique,
  wa_id      text unique,
  status     text not null default 'queued',
  error      text,
  created_at timestamptz not null default now()
);

create table if not exists login_failures (
  ip text not null,
  at timestamptz not null default now()
);

create or replace view members_live as
select m.id, m.name, m.phone, m.plan_code, p.name as plan_name, p.price, p.months,
       m.start_date, m.expiry_date, m.fee_status, m.wa_opt_in,
       (m.expiry_date - current_date) as days_left,
       case when m.expiry_date < current_date then 'expired'
            when m.expiry_date - current_date <= 7 then 'expiring'
            else 'active' end as status
from members m join plans p on p.code = m.plan_code;

-- Record a payment exactly once and move the membership forward.
--   first payment on a running membership : marks it paid, dates unchanged
--   renewal before expiry                 : extends from the current expiry
--   payment after expiry                  : restarts from today
create or replace function apply_payment(p_member int, p_amount int, p_method text, p_ref text)
returns jsonb language plpgsql as $$
declare m members; p plans; new_expiry date; amt int;
begin
  select * into m from members where id = p_member for update;
  if not found then return jsonb_build_object('ok', false, 'reason', 'member_not_found'); end if;
  select * into p from plans where code = m.plan_code;

  if exists (select 1 from payments where provider_ref = p_ref) then
    return jsonb_build_object('ok', true, 'duplicate', true, 'member_id', m.id);
  end if;

  amt := coalesce(p_amount, p.price);
  if m.expiry_date < current_date then
    new_expiry := (current_date + make_interval(months => p.months))::date;
  elsif m.fee_status = 'pending' then
    new_expiry := m.expiry_date;
  else
    new_expiry := (m.expiry_date + make_interval(months => p.months))::date;
  end if;

  insert into payments(member_id, amount, method, provider_ref, period_end)
  values (m.id, amt, p_method, p_ref, new_expiry);
  update members set expiry_date = new_expiry, fee_status = 'paid' where id = m.id;

  return jsonb_build_object('ok', true, 'duplicate', false, 'member_id', m.id, 'name', m.name,
    'phone', m.phone, 'plan', p.name, 'amount', amt, 'expiry', to_char(new_expiry, 'DD Mon YYYY'));
end $$;

-- Reserve an outgoing message. Returns no row when it was already sent or the
-- recipient has not opted in, which stops the send workflow.
create or replace function queue_message(j jsonb)
returns table(id int, phone text, payload jsonb) language plpgsql as $$
declare aud text := j->>'audience'; ph text := j->>'to'; allowed boolean;
begin
  allowed := case aud
    when 'owner'  then true
    when 'reply'  then true   -- answering a message they just sent us
    when 'member' then exists (select 1 from members x where x.phone = ph and x.wa_opt_in)
    when 'lead'   then coalesce((select e.wa_opt_in from enquiries e where e.phone = ph order by e.id desc limit 1), false)
    else false end;
  if not allowed or coalesce(ph,'') = '' then return; end if;

  return query
  insert into messages as msg (direction, phone, template, body, payload, dedupe_key, status)
  values ('out', ph, j->>'template', j->>'preview', j->'payload', j->>'dedupe_key', 'queued')
  on conflict (dedupe_key) do update set status = 'queued', error = null, payload = excluded.payload
    where msg.status = 'failed'
  returning msg.id, msg.phone, msg.payload;
end $$;

create or replace function gym_report() returns jsonb language sql stable as $$
  select jsonb_build_object(
    'date',        to_char(current_date, 'DD Mon YYYY'),
    'active',      (select count(*) from members_live where status <> 'expired'),
    'expiring',    (select count(*) from members_live where status = 'expiring'),
    'expired',     (select count(*) from members_live where status = 'expired'),
    'pending',     (select count(*) from members_live where fee_status = 'pending' or status = 'expired'),
    'pending_amount', (select coalesce(sum(price),0) from members_live where fee_status = 'pending' or status = 'expired'),
    'today',       (select coalesce(sum(amount),0) from payments where paid_at::date = current_date),
    'yesterday',   (select coalesce(sum(amount),0) from payments where paid_at::date = current_date - 1),
    'month',       (select coalesce(sum(amount),0) from payments where date_trunc('month', paid_at) = date_trunc('month', now())),
    'total',       (select coalesce(sum(amount),0) from payments),
    'new_enquiries', (select count(*) from enquiries where status = 'new'),
    'pending_list', (select coalesce(jsonb_agg(jsonb_build_object('name', name, 'phone', phone, 'price', price,
                       'days_left', days_left) order by days_left), '[]'::jsonb)
                     from members_live where fee_status = 'pending' or status = 'expired')
  );
$$;

create or replace function dashboard_data() returns jsonb language sql stable as $$
  select gym_report() || jsonb_build_object(
    'updated_at', to_char(now(), 'DD Mon, HH12:MI AM'),
    'members', (select coalesce(jsonb_agg(jsonb_build_object('id', id, 'name', name, 'phone', phone, 'plan', plan_name,
        'price', price, 'expiry', to_char(expiry_date, 'DD Mon YYYY'), 'days_left', days_left, 'status', status,
        'fee', fee_status, 'opt_in', wa_opt_in) order by expiry_date), '[]'::jsonb) from members_live),
    'enquiries', (select coalesce(jsonb_agg(to_jsonb(e) order by e.id desc), '[]'::jsonb) from (
        select id, name, phone, goal, slot, status, to_char(created_at, 'DD Mon, HH12:MI AM') as at
        from enquiries where status <> 'closed' order by id desc limit 50) e),
    'inbox', (select coalesce(jsonb_agg(to_jsonb(i) order by i.id desc), '[]'::jsonb) from (
        select id, phone, body, to_char(created_at, 'DD Mon, HH12:MI AM') as at
        from messages where direction = 'in' order by id desc limit 20) i),
    'collections', (select jsonb_agg(jsonb_build_object('day', to_char(d, 'DD Mon'), 'amount',
        (select coalesce(sum(amount),0) from payments where paid_at::date = d::date)) order by d)
        from generate_series(current_date - 13, current_date, interval '1 day') d)
  );
$$;
