import { useEffect, useRef, useState } from 'react';
import { gsap, lite, fine, reduced, Tilt, goTo } from '../motion.jsx';
import { site } from '../site.config.js';

// Heat-haze distortion used on image hover
export const WarpFilter = () => (
  <svg width="0" height="0" className="absolute" aria-hidden="true"><filter id="warp" x="-5%" y="-5%" width="110%" height="110%"><feTurbulence type="fractalNoise" baseFrequency="0.009 0.022" numOctaves="2" seed="4" /><feDisplacementMap in="SourceGraphic" scale="0" xChannelSelector="R" yChannelSelector="G" /></filter></svg>
);
function warp(e) {
  if (!fine || reduced) return;
  const img = e.currentTarget.querySelector('img'), map = document.querySelector('#warp feDisplacementMap');
  document.querySelectorAll('[data-warp]').forEach((i) => { i.style.filter = ''; delete i.dataset.warp; });
  img.style.filter = 'url(#warp)'; img.dataset.warp = '';
  gsap.fromTo(map, { attr: { scale: 95 } }, { attr: { scale: 0 }, duration: 0.9, ease: 'power3.out', overwrite: true, onComplete: () => { img.style.filter = ''; } });
}

export function Programs() {
  const root = useRef(null), track = useRef(null);
  useEffect(() => {
    if (lite) return;
    const ctx = gsap.context(() => {
      const dist = () => track.current.scrollWidth - innerWidth;
      const move = gsap.to(track.current, { x: () => -dist(), ease: 'none', scrollTrigger: { trigger: root.current, start: 'top top', end: () => '+=' + dist(), pin: true, scrub: 0.5, invalidateOnRefresh: true } });
      gsap.utils.toArray('.pg-img').forEach((el) => gsap.fromTo(el, { xPercent: -9 }, { xPercent: 9, ease: 'none', scrollTrigger: { trigger: el.parentElement, containerAnimation: move, start: 'left right', end: 'right left', scrub: true } }));
    }, root);
    return () => ctx.revert();
  }, []);
  return (
    <section id="programs" data-bg="#0b0908">
      <div ref={root} className="overflow-clip max-lg:py-20 lg:h-svh">
        <div ref={track} data-cursor={lite ? undefined : 'SCROLL'} className={`flex lg:h-full lg:items-center ${lite ? 'no-bar snap-x snap-mandatory overflow-x-auto scroll-px-5 gap-4 px-5' : 'w-max gap-8 px-[4vw]'}`}>
          <div className="flex w-[78vw] shrink-0 snap-start flex-col justify-center lg:w-[34vw]">
            <h2 className="display text-7xl lg:text-[min(9.5vw,20svh)]">Pick your fight</h2>
            <p className="mt-6 max-w-[34ch] text-lg text-ash">Five ways to train under one roof. Try any of them in your free session.</p>
          </div>
          {site.programs.map((p) => (
            <article key={p.name} onPointerEnter={warp} className="group relative h-[70svh] max-h-[640px] w-[80vw] shrink-0 snap-start overflow-hidden bg-coal lg:h-[76svh] lg:max-h-none lg:w-[38vw]">
              <img src={`/img/${p.img}.webp`} alt={`${p.name} session`} loading="lazy" width="1200" height="1400" className="pg-img absolute inset-0 h-full w-full max-w-none object-cover lg:-left-[10%] lg:w-[120%]" />
              <div className="absolute inset-0 bg-gradient-to-t from-ink via-ink/25 to-transparent" />
              <div className="absolute inset-x-0 bottom-0 p-6 lg:p-9">
                <h3 className="display text-5xl lg:text-[min(5.6vw,12svh)]">{p.name}</h3>
                <p className="mt-3 max-w-[38ch] text-lg leading-snug">{p.text}</p>
                <div className="mt-5 flex items-center justify-between gap-4"><span className="font-semibold text-molten">{p.meta}</span>
                  <button data-cursor="TRY" onClick={() => goTo('#trial')} className="btn glass !min-h-11 !px-5 hover:bg-molten hover:text-ink">Try it free</button></div>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

export function Facilities() {
  const spans = ['md:col-span-4 md:row-span-2', 'md:col-span-2', 'md:col-span-2 md:row-span-2', 'md:col-span-2', 'md:col-span-2', 'md:col-span-6'];
  return (
    <section data-bg="#130d0a" className="wrap py-20 lg:py-36">
      <h2 className="display max-w-[12ch] text-6xl lg:text-9xl" data-reveal>The floor does half the work</h2>
      <div className="mt-12 grid auto-rows-[240px] grid-flow-dense gap-3 md:grid-cols-6 lg:auto-rows-[270px]">
        {site.facilities.map((f, i) => (
          <figure key={f.name} tabIndex={0} onPointerEnter={warp} className={`group relative overflow-hidden bg-coal ${spans[i]}`} data-clip>
            <img src={`/img/${f.img}.webp`} alt="" loading="lazy" className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 group-hover:scale-108" />
            <div className="absolute inset-0 bg-gradient-to-t from-ink/90 to-ink/0 to-65%" />
            <figcaption className="absolute inset-x-0 bottom-0 p-5">
              <span className="display block text-3xl lg:text-4xl">{f.name}</span>
              <span className="grid transition-[grid-template-rows] duration-500 lg:grid-rows-[0fr] lg:group-hover:grid-rows-[1fr] lg:group-focus:grid-rows-[1fr]"><span className="overflow-hidden"><span className="block pt-2 leading-snug">{f.text}</span></span></span>
            </figcaption>
          </figure>
        ))}
      </div>
    </section>
  );
}

export function Trainers() {
  return (
    <section id="trainers" data-bg="#2a0e05" className="wrap py-20 lg:py-36">
      <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
        <h2 className="display text-6xl lg:text-9xl" data-reveal>They count<br />when you can’t</h2>
        <p className="max-w-[36ch] text-lg" data-reveal="0.1">Every trainer here still trains. Ask any of them to look at your form, it is included.</p>
      </div>
      <div className="no-bar mt-12 flex snap-x gap-4 overflow-x-auto max-lg:-mx-5 max-lg:px-5 lg:grid lg:grid-cols-4 lg:overflow-visible">
        {site.trainers.map((t, i) => (
          <div key={t.name} className={`w-[72vw] max-w-[340px] shrink-0 snap-center lg:w-auto lg:max-w-none ${i % 2 ? 'lg:translate-y-14' : ''}`}>
            <div data-reveal={i * 0.08}>
              <Tilt>
                <img src={`/img/${t.img}.webp`} alt={`${t.name}, ${t.role}`} loading="lazy" width="800" height="1000" className="aspect-[4/5] w-full object-cover" />
                <div className="glass absolute inset-x-3 bottom-3 bg-ink/45 p-4" style={{ transform: 'translateZ(46px)' }}>
                  <h3 className="display text-3xl">{t.name}</h3>
                  <p className="mt-1 font-semibold">{t.role}</p>
                  <p className="mt-1 text-sm">{t.years} years. {t.cert}.</p>
                </div>
              </Tilt>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

function BeforeAfter() {
  const [v, setV] = useState(50);
  return (
    <div data-cursor="DRAG" className="relative aspect-[4/3] select-none overflow-hidden bg-coal has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-molten">
      <img src="/img/trans.webp" alt="Sample photo standing in for an after picture" loading="lazy" width="1200" height="900" className="absolute inset-0 h-full w-full object-cover" />
      <div className="absolute inset-0" style={{ clipPath: `inset(0 ${100 - v}% 0 0)` }}><img src="/img/trans.webp" alt="Sample photo standing in for a before picture" loading="lazy" className="h-full w-full object-cover brightness-50 grayscale" /></div>
      <span className="absolute left-4 top-4 bg-ink px-3 py-1.5 font-bold">Day 1</span>
      <span className="absolute right-4 top-4 bg-molten px-3 py-1.5 font-bold text-ink">Day 180</span>
      <div aria-hidden="true" className="absolute inset-y-0 w-[3px] -translate-x-1/2 bg-bone" style={{ left: `${v}%` }}><div className="absolute left-1/2 top-1/2 grid size-14 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-bone text-ink"><svg width="26" height="14" viewBox="0 0 26 14" fill="none" stroke="currentColor" strokeWidth="2.500"><path d="M8 1 2 7l6 6M18 1l6 6-6 6" /></svg></div></div>
      <input type="range" min="0" max="100" value={v} onChange={(e) => setV(Number(e.target.value))} aria-label="Compare before and after" className="absolute inset-0 !h-full opacity-0" style={{ touchAction: 'pan-y' }} />
    </div>
  );
}

export function Transformations() {
  const half = Math.ceil(site.testimonials.length / 2);
  return (
    <section data-bg="#0b0908" className="overflow-clip pb-16 pt-20 lg:pt-44">
      <div className="wrap grid items-center gap-10 lg:grid-cols-[5fr_7fr] lg:gap-16">
        <div data-reveal>
          <h2 className="display text-6xl lg:text-8xl">Six months of showing up</h2>
          <p className="mt-6 max-w-[38ch] text-lg text-ash">Drag across the photo. We measure every member on day one and again every thirty days, so progress is a number and not a guess.</p>
          {site.isSample && <p className="mt-5 text-sm text-ash">Sample image. Replace with a real member’s photos, used with their written permission.</p>}
        </div>
        <div data-clip><BeforeAfter /></div>
      </div>
      <div className="wall-box mt-20 grid gap-4 max-lg:mt-14">
        {[site.testimonials.slice(0, half), site.testimonials.slice(half)].map((row, r) => (
          <div key={r} className={`wall flex w-max ${r ? 'wall-rev' : ''}`}>
            {[0, 1, 2, 3].map((c) => row.map((t, i) => (
              <blockquote key={c + '-' + i} aria-hidden={c > 0} className="glass mr-4 w-[80vw] max-w-[430px] shrink-0 p-7"><p className="text-xl font-medium leading-snug">{t.text}</p><footer className="mt-5 text-ash">{t.name}</footer></blockquote>
            )))}
          </div>
        ))}
      </div>
    </section>
  );
}
