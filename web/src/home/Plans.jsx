import { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { site, wa, rupees } from '../site.config.js';
import plans from '../plans.json';
import { Tilt, goTo } from '../motion.jsx';

const terms = [['1', 'Monthly', 'month'], ['3', 'Quarterly', '3 months'], ['12', 'Yearly', 'year']];

export function Pricing() {
  const [term, setTerm] = useState('3');
  const [, , unit] = terms.find((t) => t[0] === term);
  return (
    <section id="plans" data-bg="#1c0a04" className="wrap py-20 lg:py-36">
      <div className="flex flex-col gap-8 lg:flex-row lg:items-end lg:justify-between">
        <h2 className="display text-6xl lg:text-9xl" data-reveal>Pay for what<br />you’ll use</h2>
        <div role="group" aria-label="Billing period" className="glass flex self-start p-1.5">
          {terms.map(([id, name]) => (
            <button key={id} aria-pressed={term === id} onClick={() => setTerm(id)} className={`relative min-h-11 px-4 font-bold transition-colors sm:px-6 ${term === id ? 'text-ink' : ''}`}>
              {term === id && <motion.span layoutId="term" className="absolute inset-0 bg-molten" transition={{ type: 'spring', stiffness: 380, damping: 32 }} />}
              <span className="relative">{name}</span>
            </button>
          ))}
        </div>
      </div>
      <div className="mt-14 grid gap-5 lg:grid-cols-3 lg:items-stretch">
        {plans.tiers.map((t, i) => {
          const price = t.prices[term], save = t.prices['1'] * Number(term) - price;
          return (
            <div key={t.id} data-reveal={i * 0.08} className={t.popular ? 'lg:-my-5' : ''}>
              <Tilt max={6} className={t.popular ? 'bg-molten text-ink' : 'glass'}>
                <div className="flex h-full flex-col p-7 lg:p-9">
                  <div className="flex items-center justify-between"><h3 className="display text-5xl">{t.name}</h3>{t.popular && <span className="bg-ink px-3 py-1.5 text-sm font-bold text-bone">Most popular</span>}</div>
                  <p className="mt-3">{t.line}</p>
                  <div className="mt-8 flex items-baseline gap-2 overflow-clip">
                    <AnimatePresence mode="popLayout" initial={false}><motion.span key={term} initial={{ y: 40, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: -40, opacity: 0 }} transition={{ duration: 0.28 }} className="display text-7xl tabular-nums">{rupees(price)}</motion.span></AnimatePresence>
                    <span className="font-semibold">per {unit}</span>
                  </div>
                  <p className="mt-2 min-h-6 font-semibold">{save > 0 ? `You save ${rupees(save)}. Works out to ${rupees(Math.round(price / Number(term)))} a month.` : 'No lock-in. Stop any month.'}</p>
                  <ul className="mb-9 mt-7 space-y-3">{t.features.map((f) => <li key={f} className="flex gap-3"><svg className="mt-1 shrink-0" width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2.500" aria-hidden="true"><path d="m2 8.500 4 4 8-9" /></svg>{f}</li>)}</ul>
                  <a href={wa(`Hi ${site.name}, I want to join the ${t.name} plan (${rupees(price)} per ${unit}).`)} target="_blank" rel="noreferrer" data-cursor="JOIN" className={`btn mt-auto ${t.popular ? 'bg-ink text-bone hover:bg-bone hover:text-ink' : 'btn-line'}`}>Join {t.name}</a>
                </div>
              </Tilt>
            </div>
          );
        })}
      </div>
      <p className="mt-12 text-ash">EMI is available on yearly plans through eligible cards. Your bank’s terms apply.</p>
    </section>
  );
}

export function Timetable() {
  const days = Object.keys(site.timetable);
  const [day, setDay] = useState(() => new Date().toLocaleDateString('en-US', { weekday: 'short', timeZone: 'Asia/Kolkata' }));
  const key = (e) => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (!d) return; const n = days[(days.indexOf(day) + d + days.length) % days.length]; setDay(n); document.getElementById('tab-' + n).focus(); };
  return (
    <section id="timetable" data-bg="#0b0908" className="wrap py-20 lg:py-36">
      <h2 className="display text-6xl lg:text-9xl" data-reveal>This week’s batches</h2>
      <div role="tablist" aria-label="Day" onKeyDown={key} className="no-bar mt-10 flex gap-1 overflow-x-auto">
        {days.map((d) => <button key={d} id={'tab-' + d} role="tab" aria-selected={d === day} aria-controls="day" tabIndex={d === day ? 0 : -1} onClick={() => setDay(d)} className={`display min-h-14 flex-1 px-4 text-2xl transition-colors lg:text-4xl ${d === day ? 'bg-molten text-ink' : 'text-ash hover:text-bone'}`}>{d}</button>)}
      </div>
      <div data-line className="h-px bg-bone/30" />
      <div id="day" role="tabpanel" aria-labelledby={'tab-' + day} className="min-h-[380px] lg:min-h-[440px]">
        {site.timetable[day].map(([time, name, who], i) => (
          <motion.div key={day + time} initial={{ opacity: 0, x: 40 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.06, duration: 0.4 }} className="group grid grid-cols-[1fr_auto] items-center gap-x-6 border-b border-bone/15 py-5 transition-colors hover:bg-bone/5 lg:grid-cols-[200px_1fr_220px_auto] lg:py-6">
            <span className="font-semibold tabular-nums text-molten lg:text-xl">{time}</span>
            <span className="display row-start-2 text-4xl transition-transform duration-300 lg:row-start-auto lg:text-6xl lg:group-hover:translate-x-4">{name}</span>
            <span className="text-ash max-lg:col-start-2 max-lg:row-start-1 max-lg:text-right">{who === 'All trainers' ? who : `with ${who}`}</span>
            <a href={wa(`Hi ${site.name}, I want to try the ${time} ${name} batch on ${day}.`)} target="_blank" rel="noreferrer" aria-label={`Try ${name} at ${time} on ${day}`} data-cursor="JOIN" className="btn btn-line !min-h-11 !px-5 max-lg:row-start-2">Try it</a>
          </motion.div>
        ))}
      </div>
    </section>
  );
}

const Slider = ({ id, label, value, unit, set, min, max }) => (
  <div><div className="flex items-baseline justify-between"><label htmlFor={id} className="text-xl font-bold">{label}</label><output htmlFor={id} className="display text-5xl tabular-nums">{value} {unit}</output></div>
    <input id={id} type="range" min={min} max={max} value={value} onChange={(e) => set(Number(e.target.value))} data-cursor="DRAG" className="mt-3" /></div>
);
export function Bmi({ onGoal }) {
  const [h, setH] = useState(168), [w, setW] = useState(68);
  const bmi = w / (h / 100) ** 2;
  // Cut-offs recommended for Asian Indian adults
  const r = useMemo(() => (bmi < 18.5 ? ['Underweight', 'Muscle gain', 'Lift three days a week and eat more than you think you need.'] : bmi < 23 ? ['Healthy range', 'Strength', 'Good place to be. Now get strong.'] : bmi < 25 ? ['Overweight', 'Weight loss', 'Three strength days and two cardio days will move this.'] : ['Obese range', 'Weight loss', 'Start gently with a trainer. Walking and basic lifts come first.']), [bmi]);
  return (
    <section data-bg="#ff4a1c" className="text-ink">
      <div className="wrap grid gap-14 py-20 lg:grid-cols-2 lg:gap-24 lg:py-36">
        <div><h2 className="display text-6xl lg:text-9xl">Where are you now?</h2>
          <div className="mt-12 space-y-9"><Slider id="h" label="Height" unit="cm" value={h} set={setH} min={130} max={210} /><Slider id="w" label="Weight" unit="kg" value={w} set={setW} min={35} max={160} /></div></div>
        <div className="flex flex-col justify-end">
          <p className="display text-[34vw] tabular-nums !leading-[.9] lg:text-[17vw]">{bmi.toFixed(1)}</p>
          <div aria-live="polite"><p className="display mt-4 text-4xl">{r[0]}</p><p className="mt-3 max-w-[40ch] text-lg font-medium">{r[2]}</p></div>
          <button data-cursor="GO" onClick={() => { onGoal(r[1]); goTo('#trial'); }} className="btn mt-7 self-start bg-ink text-bone hover:bg-bone hover:text-ink">Start with a free session</button>
          <p className="mt-6 max-w-[52ch] text-sm font-medium">Uses the BMI cut-offs suggested for Indian adults. BMI does not measure muscle and is not medical advice.</p>
        </div>
      </div>
    </section>
  );
}

export function Faq() {
  const [open, setOpen] = useState(0);
  return (
    <section data-bg="#0b0908" className="wrap grid gap-10 py-20 lg:grid-cols-[4fr_7fr] lg:py-36">
      <h2 className="display text-6xl lg:text-8xl" data-reveal>Before you ask</h2>
      <div>
        {site.faq.map(([q, a], i) => (
          <div key={q}>
            <div data-line className="h-px bg-bone/30" />
            <h3><button aria-expanded={open === i} aria-controls={'faq' + i} onClick={() => setOpen(open === i ? -1 : i)} className="flex w-full items-center justify-between gap-6 py-6 text-left text-xl font-bold hover:text-molten lg:text-2xl">{q}
              <motion.svg animate={{ rotate: open === i ? 45 : 0 }} width="22" height="22" viewBox="0 0 22 22" stroke="currentColor" strokeWidth="2.500" className="shrink-0" aria-hidden="true"><path d="M11 1v20M1 11h20" /></motion.svg></button></h3>
            <motion.div id={'faq' + i} initial={false} inert={open !== i} animate={{ height: open === i ? 'auto' : 0, opacity: open === i ? 1 : 0 }} transition={{ duration: 0.35, ease: [0.2, 0.8, 0.2, 1] }} className="overflow-hidden"><p className="max-w-[60ch] pb-7 text-lg text-ash">{a}</p></motion.div>
          </div>
        ))}
      </div>
    </section>
  );
}
