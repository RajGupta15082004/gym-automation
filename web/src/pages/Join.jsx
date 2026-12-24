import { useState } from 'react';
import { Shell } from './Shell.jsx';
import { api } from '../api.js';
import { site, rupees } from '../site.config.js';
import plans from '../plans.json';

const term = { 1: 'Monthly', 3: 'Quarterly', 12: 'Yearly' };
const today = () => new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });

export default function Join() {
  const key = new URLSearchParams(location.search).get('k') || '';
  const [f, setF] = useState({ name: '', phone: '', plan: 'pro-3', start: today(), consent: false });
  const [busy, setBusy] = useState(false), [error, setError] = useState(''), [done, setDone] = useState(null);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value });
  const submit = async (e) => { e.preventDefault(); setBusy(true); setError(''); try { setDone(await api('join', { ...f, key })); } catch (x) { setError(x.message); } setBusy(false); };

  if (!key) return <Shell title="Scan the QR code"><p className="mt-5 text-lg text-ash">This form opens from the QR code at the {site.name} reception desk.</p></Shell>;
  if (done) return (
    <Shell title={`Welcome, ${f.name.split(' ')[0]}`}>
      <dl className="glass mt-8 divide-y divide-bone/15 px-6">
        {[['Plan', done.plan], ['Starts', done.start], ['Valid till', done.expiry], ['Fee due', rupees(done.price)]].map(([k, v]) => <div key={k} className="flex justify-between py-4"><dt className="text-ash">{k}</dt><dd className="font-bold">{v}</dd></div>)}
      </dl>
      <p className="mt-6 text-lg">Please pay at reception to activate your membership.</p>
    </Shell>
  );
  return (
    <Shell title="Join the gym">
      <form onSubmit={submit} className="mt-8 space-y-5">
        <div><label htmlFor="n" className="mb-2 block font-semibold">Full name</label><input id="n" required minLength={2} maxLength={60} autoComplete="name" className="field" value={f.name} onChange={set('name')} /></div>
        <div><label htmlFor="p" className="mb-2 block font-semibold">WhatsApp number</label><input id="p" required type="tel" inputMode="tel" autoComplete="tel-national" placeholder="10-digit mobile number" className="field" value={f.phone} onChange={set('phone')} /></div>
        <div><label htmlFor="pl" className="mb-2 block font-semibold">Plan</label><select id="pl" className="field" value={f.plan} onChange={set('plan')}>{plans.tiers.map((t) => <optgroup key={t.id} label={t.name}>{Object.entries(t.prices).map(([m, p]) => <option key={m} value={`${t.id}-${m}`}>{t.name} {term[m]}, {rupees(p)}</option>)}</optgroup>)}</select></div>
        <div><label htmlFor="s" className="mb-2 block font-semibold">Start date</label><input id="s" required type="date" className="field" value={f.start} onChange={set('start')} /></div>
        <label className="flex gap-3 leading-snug"><input type="checkbox" checked={f.consent} onChange={set('consent')} className="mt-0.5 size-5 shrink-0 accent-molten" />I agree to get membership and fee reminders from {site.name} on WhatsApp. I can reply STOP at any time.</label>
        {error && <p role="alert" className="border-l-4 border-molten bg-coal p-4">{error}</p>}
        <button disabled={busy} className="btn btn-hot w-full">{busy ? 'Saving…' : 'Complete registration'}</button>
      </form>
    </Shell>
  );
}
