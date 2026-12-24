import { lazy, Suspense, useEffect, useRef } from 'react';
import { gsap, ScrollTrigger, lite, reduced } from '../motion.jsx';
import { site } from '../site.config.js';
const Dumbbell = lazy(() => import('./Dumbbell.jsx'));
const fmt = (n) => Math.round(n).toLocaleString('en-IN');

export function Marquee({ words, className = '', dir = 1 }) {
  const root = useRef(null);
  useEffect(() => {
    if (reduced) return;
    const track = root.current.firstChild;
    const loop = gsap.fromTo(track, { xPercent: dir > 0 ? 0 : -50 }, { xPercent: dir > 0 ? -50 : 0, duration: 26, ease: 'none', repeat: -1 });
    const skew = gsap.quickTo(track, 'skewX', { duration: 0.5, ease: 'power3' });
    const calm = gsap.delayedCall(0.12, () => { skew(0); gsap.to(loop, { timeScale: 1, duration: 0.8 }); }).pause();
    const st = ScrollTrigger.create({ trigger: root.current, start: 'top bottom', end: 'bottom top', onUpdate: (s) => {
      const v = s.getVelocity();
      skew(gsap.utils.clamp(-16, 16, v / -130)); loop.timeScale(1 + Math.min(5, Math.abs(v) / 450)); calm.restart(true);
    } });
    return () => { st.kill(); calm.kill(); loop.kill(); };
  }, [dir]);
  const row = words.map((w) => <span key={w} className="flex items-center gap-8 pr-8">{w}<span className="inline-block size-[.28em] rotate-45 bg-current" /></span>);
  return (
    <div ref={root} className={`overflow-clip ${className}`}>
      <div className="display flex w-max whitespace-nowrap py-4 text-4xl lg:py-5 lg:text-6xl"><div className="flex">{row}{row}</div><div aria-hidden="true" className="flex">{row}{row}</div></div>
    </div>
  );
}

function StoryLite() {
  const root = useRef(null);
  useEffect(() => {
    if (reduced) return;
    const ctx = gsap.context(() => gsap.utils.toArray('[data-n]').forEach((el) => {
      const o = { v: 0 }, end = Number(el.dataset.n);
      gsap.to(o, { v: end, duration: 1.6, ease: 'power2.out', onUpdate: () => { el.textContent = fmt(o.v); }, scrollTrigger: { trigger: el, start: 'top 88%', once: true } });
    }), root);
    return () => ctx.revert();
  }, []);
  return (
    <section ref={root} id="about" data-bg="#1c0a04" className="wrap py-20">
      <h2 className="display text-6xl md:text-8xl" data-reveal>Strength is a habit, not a mood</h2>
      <img src="/img/trans.webp" alt="Woman holding a loaded barbell overhead in the rack" loading="lazy" width="1200" height="900" className="mt-10 aspect-[4/3] w-full object-cover" data-clip />
      <dl className="mt-10 grid gap-9 md:grid-cols-2">
        {site.stats.map((s) => (
          <div key={s.label} className="flex flex-col-reverse" data-reveal>
            <dt><span className="block text-xl font-bold">{s.label}</span><span className="mt-1 block text-ash">{s.text}</span></dt>
            <dd className="display text-[27vw] tabular-nums text-molten md:text-[13vw]"><span data-n={s.value}>{fmt(s.value)}</span>{s.suffix}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

function StoryPinned() {
  const root = useRef(null), progress = useRef(0);
  useEffect(() => {
    const ctx = gsap.context(() => {
      const tl = gsap.timeline({ defaults: { ease: 'none' }, scrollTrigger: { trigger: root.current, start: 'top top', end: '+=420%', pin: true, scrub: 0.6, onUpdate: (s) => { progress.current = s.progress; } } });
      tl.fromTo('.st-intro', { opacity: 1, scale: 1 }, { opacity: 0, scale: 1.25, duration: 0.7, ease: 'power2.in' }, 0.45);
      gsap.utils.toArray('.st').forEach((el, i, all) => {
        const at = 1.1 + i * 1.25, s = site.stats[i], o = { v: 0 }, num = el.querySelector('.st-n'), cap = root.current.querySelectorAll('.st-txt')[i];
        tl.set(el, { visibility: 'visible' }, at)
          .fromTo(el.querySelector('.st-big'), { yPercent: 45, opacity: 0 }, { yPercent: 0, opacity: 1, duration: 0.35, ease: 'power2.out' }, at)
          .to(o, { v: s.value, duration: 0.55, ease: 'power1.out', onUpdate: () => { num.textContent = fmt(o.v); } }, at)
          .fromTo(cap, { x: 60, autoAlpha: 0 }, { x: 0, autoAlpha: 1, duration: 0.35, ease: 'power2.out' }, at + 0.1);
        if (i < all.length - 1) tl.to(cap, { autoAlpha: 0, x: -40, duration: 0.3, ease: 'power2.in' }, at + 0.95).to(el, { opacity: 0, yPercent: -14, duration: 0.3, ease: 'power2.in' }, at + 0.95).set(el, { visibility: 'hidden' }, at + 1.25);
        else tl.to({}, { duration: 0.6 });
      });
    }, root);
    return () => ctx.revert();
  }, []);
  return (
    <section id="about" data-bg="#1c0a04">
      <div ref={root} className="relative h-svh overflow-clip">
        <h2 className="st-intro absolute inset-0 grid place-content-center text-center">
          <span lang="hi" className="font-hindi text-[min(36vw,62svh)] font-semibold leading-[1.05] text-molten">ताक़त</span>
          <span className="sr-only">Strength is a habit, not a mood</span>
        </h2>
        {site.stats.map((s) => (
          <div key={s.label} className="st invisible absolute inset-0">
            <div className="st-big display absolute inset-0 grid place-items-center text-[min(40vw,72svh)] tabular-nums !leading-none text-molten"><span><span className="st-n">{fmt(s.value)}</span>{s.suffix}</span></div>
          </div>
        ))}
        <div aria-hidden="true" className="absolute inset-0"><Suspense fallback={null}><Dumbbell progress={progress} /></Suspense></div>
        <p aria-hidden="true" className="st-intro display absolute inset-x-0 bottom-[9svh] text-center text-[min(4.6vw,8svh)]">Strength is a habit, not a mood</p>
        {site.stats.map((s, i) => (
          <div key={s.label} className={`st-txt invisible absolute bottom-[9svh] max-w-[24rem] ${i % 2 ? 'right-[5vw] text-right' : 'left-[5vw]'}`}>
            <p className="display text-5xl">{s.label}</p>
            <p className="mt-3 text-lg leading-snug">{s.text}</p>
          </div>
        ))}
      </div>
    </section>
  );
}
export default lite ? StoryLite : StoryPinned;
