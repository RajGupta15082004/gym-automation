-- SAMPLE DATA. Fictional people and numbers. Remove with: npm run demo:clear
delete from members where is_demo;
delete from enquiries where is_demo;

insert into members (name, phone, plan_code, start_date, expiry_date, fee_status, wa_opt_in, opt_in_at, is_demo) values
 ('Rahul Kumar',   '919000000001', 'pro-1',   current_date - 27,  current_date + 3,   'paid',    true,  now(), true),
 ('Rahul Sinha',   '919000000002', 'basic-3', current_date - 40,  current_date + 50,  'paid',    true,  now(), true),
 ('Priya Kumari',  '919000000003', 'elite-3', current_date - 89,  current_date + 1,   'paid',    true,  now(), true),
 ('Amit Raj',      '919000000004', 'basic-1', current_date - 30,  current_date,       'paid',    true,  now(), true),
 ('Sneha Verma',   '919000000005', 'pro-12',  current_date - 120, current_date + 245, 'paid',    true,  now(), true),
 ('Vikash Yadav',  '919000000006', 'pro-1',   current_date - 5,   current_date + 25,  'pending', true,  now(), true),
 ('Nisha Singh',   '919000000007', 'basic-1', current_date - 39,  current_date - 9,   'paid',    true,  now(), true),
 ('Imran Ali',     '919000000008', 'pro-3',   current_date - 60,  current_date + 30,  'paid',    false, null,  true),
 ('Kavita Devi',   '919000000009', 'basic-3', current_date - 86,  current_date + 6,   'paid',    true,  now(), true),
 ('Saurabh Jha',   '919000000010', 'elite-12',current_date - 200, current_date + 165, 'paid',    true,  now(), true);

insert into payments (member_id, amount, method, provider_ref, period_end, paid_at)
select m.id, p.price, case when m.id % 2 = 0 then 'cash' else 'online' end, 'demo-' || m.phone, m.expiry_date,
       case when m.phone in ('919000000002','919000000005') then now() else m.start_date::timestamptz end
from members m join plans p on p.code = m.plan_code
where m.is_demo and m.fee_status = 'paid';

insert into enquiries (name, phone, goal, slot, wa_opt_in, is_demo, created_at) values
 ('Ankit Prakash', '919000000021', 'Muscle gain', 'Evening', true, true, now() - interval '26 hours'),
 ('Ritu Sharma',   '919000000022', 'Weight loss', 'Morning', true, true, now() - interval '2 hours');
