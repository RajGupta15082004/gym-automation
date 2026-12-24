import { useState } from 'react';
import { motion } from 'framer-motion';
import { site, wa } from '../site.config.js';
import { api } from '../api.js';
import { Magnetic } from '../motion.jsx';

const goals = ['Weight loss', 'Muscle gain', 'Strength', 'Yoga and mobility', 'General fitness'];
const slots = ['Morning', 'Afternoon', 'Evening'];

export default function Trial({ goal, setGoal }) {
  const [f, setF] = useState({ name: '', phone: '', slot: 'Evening', consent: false, website: '' });
  const [state, setState] = useState('idle'), [error, setError] = useState('');
  const set = (k) => (e) => setF({ ...f, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value });
  const message = wa(`Hi ${site.name}, I want to book a free trial. Name: ${f.name || '-'}. Goal: ${goal}. Slot: ${f.slot}.`);
  const submit = async (e) => {
    e.preventDefault(); setState('busy'); setError('');
    try { await api('trial', { ...f, goal }); setState('done'); } catch (x) { setError(x.message); setState('idle'); }
  };
  return (
    <section id="trial" data-bg="#2a0e05" className="relative overflow-clip">
      <img src="/img/grip.webp" alt="" loading="lazy" className="absolute inset-0 h-full w-full object-cover opacity-30" />
      <div className="absolute inset-0 bg-gradient-to-b from-[#2a0e05] via-[#2a0e05]/40 to-ink" />
      <div className="wrap relative grid gap-10 py-20 lg:grid-cols-[6fr_5fr] lg:items-center lg:py-40">
        <div><h2 className="display text-[19vw] lg:text-[10.5vw]" data-reveal>First one’s on us</h2><p className="mt-6 max-w-[38ch] text-lg" data-reveal>One full session, any class, no payment. Tell us when suits you and we will message to confirm.</p></div>
        <div className="glass bg-ink/50 p-6 sm:p-9">
          {state === 'done' ? (
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} role="status" className="flex min-h-[420px] flex-col justify-center">
              <p className="display text-6xl text-molten">You’re in, {f.name.split(' ')[0]}</p>
              <p className="mt-5 text-lg">We have your request for the {f.slot.toLowerCase()} slot. Someone from the gym will contact you to confirm.</p>
              <a href={message} target="_blank" rel="noreferrer" className="btn btn-line mt-8 self-start">Message us on WhatsApp</a>
            </motion.div>
          ) : (
            <form onSubmit={submit} className="space-y-5">
              <div><label htmlFor="name" className="mb-2 block font-semibold">Name</label><input id="name" required minLength={2} maxLength={60} autoComplete="name" className="field" value={f.name} onChange={set('name')} /></div>
              <div><label htmlFor="phone" className="mb-2 block font-semibold">WhatsApp number</label><input id="phone" required type="tel" inputMode="tel" autoComplete="tel-national" placeholder="10-digit mobile number" pattern="(\+?91|0)?[\s\-]?[6-9][0-9\s\-]{9,12}" title="10-digit Indian mobile number" className="field" value={f.phone} onChange={set('phone')} /></div>
              <div><label htmlFor="goal" className="mb-2 block font-semibold">Goal</label><select id="goal" className="field" value={goal} onChange={(e) => setGoal(e.target.value)}>{goals.map((g) => <option key={g}>{g}</option>)}</select></div>
              <fieldset><legend className="mb-2 font-semibold">Preferred time</legend><div className="grid grid-cols-3 gap-2">{slots.map((s) => <label key={s} className={`grid min-h-12 place-items-center border font-semibold transition-colors has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-molten ${f.slot === s ? 'border-molten bg-molten text-ink' : 'border-bone/30'}`}><input type="radio" name="slot" value={s} checked={f.slot === s} onChange={set('slot')} className="sr-only" />{s}</label>)}</div></fieldset>
              <input tabIndex={-1} aria-hidden="true" autoComplete="off" name="website" value={f.website} onChange={set('website')} className="absolute -left-[9999px]" />
              <label className="flex gap-3 text-sm leading-snug"><input type="checkbox" checked={f.consent} onChange={set('consent')} className="mt-0.5 size-5 shrink-0 accent-molten" />Send me WhatsApp messages about this trial. I can reply STOP at any time.</label>
              {error && <p role="alert" className="border-l-4 border-molten bg-ink/60 p-4">{error} You can also <a className="font-bold underline" href={message} target="_blank" rel="noreferrer">book on WhatsApp</a>.</p>}
              <Magnetic as="button" type="submit" strength={0.15} disabled={state === 'busy'} data-cursor="JOIN" className="btn btn-hot w-full">{state === 'busy' ? 'Booking…' : 'Book my free trial'}</Magnetic>
            </form>
          )}
        </div>
      </div>
    </section>
  );
}

export function Footer() {
  return (
    <footer data-bg="#0b0908" className="overflow-clip pt-16 max-lg:pb-24">
      <div className="wrap grid gap-10 lg:grid-cols-[1fr_1fr_1.4fr]">
        <div><h2 className="text-xl font-bold">Visit</h2><address className="mt-4 not-italic leading-relaxed text-ash">{site.name}<br />{site.address.street}, {site.address.city}<br />{site.address.state} {site.address.pin}</address>
          <a className="mt-4 inline-block py-1 font-bold hover:text-molten" href={`tel:+${site.phone}`}>+{site.phone.slice(0, 2)} {site.phone.slice(2, 7)} {site.phone.slice(7)}</a></div>
        <div><h2 className="text-xl font-bold">Timings</h2><dl className="mt-4 space-y-3">{site.hours.map((h) => <div key={h.label}><dt className="text-ash">{h.label}</dt><dd className="font-semibold">{h.time}</dd></div>)}</dl>
          <ul className="mt-6 flex gap-5">{site.social.map((s) => <li key={s.label}><a href={s.href} target="_blank" rel="noreferrer" className="inline-block py-1 font-bold hover:text-molten">{s.label}</a></li>)}</ul></div>
        <iframe title={`Map of ${site.name}`} src={`https://www.google.com/maps?q=${encodeURIComponent(site.mapQuery)}&output=embed`} loading="lazy" referrerPolicy="no-referrer-when-downgrade" className="h-72 w-full border-0 grayscale invert-[.9]" />
      </div>
      {site.isSample && <p className="wrap mt-12 text-sm text-ash">Demo website. The gym, people, prices, numbers and reviews shown here are samples.</p>}
      <p aria-hidden="true" className="display mt-8 text-center text-[38vw] !leading-[.8] text-molten">{site.short}</p>
    </footer>
  );
}
