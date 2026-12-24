import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Shell } from './Shell.jsx';
import { api } from '../api.js';
import { rupees } from '../site.config.js';

const badge = { active: ['Active', 'text-[#7ddb9a]'], expiring: ['Expiring', 'text-[#ffc46b]'], expired: ['Expired', 'text-[#ff8a6b]'] };
const left = (d) => (d < 0 ? `${-d} days ago` : d === 0 ? 'today' : d === 1 ? 'tomorrow' : `in ${d} days`);
const show = (p) => p.replace(/^91(\d{5})(\d{5})$/, '$1 $2');

export default function Owner() {
  const [pin, setPin] = useState(''), [data, setData] = useState(null), [error, setError] = useState(''), [busy, setBusy] = useState(false);
  const [q, setQ] = useState(''), [tab, setTab] = useState('all'), [pay, setPay] = useState(null), [amount, setAmount] = useState('');
  const dialog = useRef(null), pinRef = useRef('');
  const call = useCallback(async (body = {}) => { const r = await api('dashboard', { pin: pinRef.current, ...body }); setData(r.data); setError(''); }, []);
  const login = async (e) => { e.preventDefault(); setBusy(true); pinRef.current = pin; try { await call(); } catch (x) { setError(x.message); } setBusy(false); };
  const signedIn = !!data;
  useEffect(() => {
    if (!signedIn) return;
    const t = setInterval(() => { if (!document.hidden) call().catch((x) => setError(x.message)); }, 30000);
    return () => clearInterval(t);
  }, [signedIn, call]);
  const owes = (m) => m.fee === 'pending' || m.status === 'expired';
  const list = useMemo(() => {
    const s = q.trim().toLowerCase(), digits = s.replace(/\D/g, '');
    return (data?.members || []).filter((m) => (tab === 'all' || (tab === 'pending' ? owes(m) : m.status === tab)) && (!s || m.name.toLowerCase().includes(s) || (digits && m.phone.includes(digits))));
  }, [data, q, tab]);

  if (!data) return (
    <Shell title="Owner dashboard">
      <form onSubmit={login} className="mt-8 space-y-5">
        <div><label htmlFor="pin" className="mb-2 block font-semibold">PIN</label><input id="pin" type="password" inputMode="numeric" autoComplete="current-password" autoFocus required className="field !text-2xl tracking-[.4em]" value={pin} onChange={(e) => setPin(e.target.value)} /></div>
        {error && <p role="alert" className="border-l-4 border-molten bg-coal p-4">{error}</p>}
        <button disabled={busy} className="btn btn-hot w-full">{busy ? 'Checking…' : 'Open dashboard'}</button>
      </form>
    </Shell>
  );

  const max = Math.max(1, ...data.collections.map((c) => c.amount));
  const openPay = (m) => { setPay({ ...m, ref: crypto.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2, 12)}` }); setAmount(String(m.price)); dialog.current.showModal(); };
  const confirm = async (e) => { e.preventDefault(); setBusy(true); try { await call({ action: 'paid', id: pay.id, amount: Number(amount), ref: pay.ref }); dialog.current.close(); } catch (x) { setError(x.message); } setBusy(false); };
  const close = async (id) => { try { await call({ action: 'close', id }); } catch (x) { setError(x.message); } };
  const tabs = [['all', 'All', data.members.length], ['expiring', 'Expiring soon', data.expiring], ['pending', 'Fee due', data.pending], ['expired', 'Expired', data.expired]];

  return (
    <Shell wide>
      <div className="mt-6 flex flex-wrap items-end justify-between gap-3"><h1 className="display text-5xl">Today at the gym</h1><p className="text-ash">Updated {data.updated_at}</p></div>
      {error && <p role="alert" className="mt-4 border-l-4 border-molten bg-coal p-4">{error}</p>}
      <div className="mt-7 grid gap-3 lg:grid-cols-[1.5fr_1fr]">
        <section className="bg-molten p-6 text-ink">
          <div className="flex flex-wrap items-end gap-x-10 gap-y-4"><div><p className="font-bold">Collected this month</p><p className="display mt-2 text-7xl tabular-nums">{rupees(data.month)}</p></div>
            <div className="pb-1 font-semibold"><p>{rupees(data.today)} today</p><p>{rupees(data.total)} in total</p></div></div>
          <div className="mt-6 flex h-24 items-end gap-1.5" role="img" aria-label="Collection over the last 14 days">{data.collections.map((c) => <div key={c.day} title={`${c.day}: ${rupees(c.amount)}`} className="flex-1 bg-ink" style={{ height: `${Math.max(3, (c.amount / max) * 100)}%` }} />)}</div>
          <div className="mt-2 flex justify-between text-sm font-semibold"><span>{data.collections[0].day}</span><span>{data.collections.at(-1).day}</span></div>
        </section>
        <dl className="grid grid-cols-2 gap-3">
          {[['Active members', data.active], ['Expiring in 7 days', data.expiring], ['Fees due', data.pending], ['Amount due', rupees(data.pending_amount)]].map(([k, v]) => <div key={k} className="flex flex-col justify-between bg-coal p-5"><dt className="text-ash">{k}</dt><dd className="display mt-3 text-5xl tabular-nums">{v}</dd></div>)}
        </dl>
      </div>

      <section className="mt-10">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="no-bar flex gap-1 overflow-x-auto" role="group" aria-label="Filter members">{tabs.map(([id, t, n]) => <button key={id} aria-pressed={tab === id} onClick={() => setTab(id)} className={`min-h-11 whitespace-nowrap px-4 font-bold ${tab === id ? 'bg-bone text-ink' : 'text-ash hover:text-bone'}`}>{t} {n}</button>)}</div>
          <input type="search" aria-label="Search members" placeholder="Search name or phone" className="field lg:max-w-xs" value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
        <ul className="mt-4 divide-y divide-bone/12 border-y border-bone/12">
          {list.map((m) => (
            <li key={m.id} className="grid grid-cols-[1fr_auto] items-center gap-x-4 gap-y-1 py-4 lg:grid-cols-[1.3fr_1fr_1.3fr_1fr_auto]">
              <div><p className="text-lg font-bold">{m.name}</p><a href={`tel:+${m.phone}`} className="text-ash hover:text-bone">{show(m.phone)}</a></div>
              <p className="text-right lg:text-left">{m.plan}</p>
              <p className="text-ash"><span className={`font-bold ${badge[m.status][1]}`}>{badge[m.status][0]}</span> {left(m.days_left) === 'today' ? 'ends today' : `${m.expiry}, ${left(m.days_left)}`}</p>
              <p className="text-right text-sm text-ash lg:text-left">{m.fee === 'pending' ? 'Fee pending' : m.status === 'expired' ? 'Renewal due' : 'Paid'}{!m.opt_in && <span className="block">No WhatsApp consent</span>}</p>
              <button onClick={() => openPay(m)} className={`btn !min-h-11 !px-5 max-lg:col-span-2 ${owes(m) ? 'btn-hot' : 'btn-line'}`}>Record payment</button>
            </li>
          ))}
          {!list.length && <li className="py-10 text-ash">No members match this search.</li>}
        </ul>
      </section>

      <div className="mt-12 grid gap-10 pb-16 lg:grid-cols-2">
        <section><h2 className="display text-3xl">Trial enquiries</h2>
          <ul className="mt-4 divide-y divide-bone/12">{data.enquiries.map((e) => <li key={e.id} className="flex items-center justify-between gap-4 py-4"><div><p className="font-bold">{e.name} <span className="font-medium text-ash">{e.status === 'new' ? 'New' : 'Replied'}</span></p><p className="text-ash">{e.goal}, {e.slot}. {e.at}</p></div><div className="flex gap-2"><a href={`https://wa.me/${e.phone}`} target="_blank" rel="noreferrer" className="btn btn-line !min-h-11 !px-4">Chat</a><button onClick={() => close(e.id)} className="btn btn-line !min-h-11 !px-4">Done</button></div></li>)}
            {!data.enquiries.length && <li className="py-6 text-ash">No open enquiries.</li>}</ul></section>
        <section><h2 className="display text-3xl">WhatsApp inbox</h2>
          <ul className="mt-4 divide-y divide-bone/12">{data.inbox.map((i) => <li key={i.id} className="py-4"><p className="text-ash">{show(i.phone)}, {i.at}</p><p className="mt-1 break-words">{i.body}</p></li>)}
            {!data.inbox.length && <li className="py-6 text-ash">No messages received yet.</li>}</ul></section>
      </div>

      <dialog ref={dialog} className="m-auto w-[min(92vw,440px)] bg-coal p-7 text-bone backdrop:bg-ink/80">
        {pay && <form onSubmit={confirm}><h2 className="display text-4xl">{pay.name}</h2><p className="mt-2 text-ash">{pay.plan}. The expiry date will update and a confirmation will go out if they have opted in.</p>
          <label htmlFor="amt" className="mb-2 mt-6 block font-semibold">Amount received (₹)</label><input id="amt" type="number" min="1" max="999999" step="1" required className="field" value={amount} onChange={(e) => setAmount(e.target.value)} />
          {error && <p role="alert" className="mt-4 text-[#ff8a6b]">{error}</p>}
          <div className="mt-6 flex gap-3"><button disabled={busy} className="btn btn-hot flex-1">{busy ? 'Saving…' : 'Record payment'}</button><button type="button" onClick={() => dialog.current.close()} className="btn btn-line">Cancel</button></div></form>}
      </dialog>
    </Shell>
  );
}
