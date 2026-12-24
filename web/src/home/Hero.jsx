import { lazy, Suspense, useEffect, useRef } from 'react';
import { gsap, lite, reduced, fine, Chars, Magnetic } from '../motion.jsx';
import { site, wa } from '../site.config.js';
const HeroCanvas = lazy(() => import('./HeroCanvas.jsx'));

export default function Hero({ ready }) {
  const root = useRef(null);
  useEffect(() => {
    if (!ready || reduced) return;
    const ctx = gsap.context(() => {
      gsap.timeline()
        .from('.char', { yPercent: 115, rotate: 7, duration: 1, stagger: 0.045, ease: 'power4.out' })
        .from('.hero-man', { yPercent: 14, opacity: 0, duration: 1.2, ease: 'power3.out' }, 0.15)
        .from('.hero-copy > *', { y: 28, opacity: 0, duration: 0.8, stagger: 0.09, ease: 'power3.out' }, 0.6);
      const st = { trigger: root.current, start: 'top top', end: 'bottom top', scrub: true };
      gsap.to('.hero-type', { yPercent: 26, ease: 'none', scrollTrigger: st });
      gsap.to('.hero-man-scroll', { yPercent: -7, scale: 1.08, ease: 'none', scrollTrigger: st });
      gsap.to('.hero-bg', { yPercent: 16, ease: 'none', scrollTrigger: st });
    }, root);
    let off;
    if (fine) {
      const layers = [['.hero-type-m', -16], ['.hero-man-m', 30]].map(([s, d]) => { const el = root.current.querySelector(s); return [gsap.quickTo(el, 'x', { duration: 0.9, ease: 'power3' }), gsap.quickTo(el, 'y', { duration: 0.9, ease: 'power3' }), d]; });
      const move = (e) => layers.forEach(([x, y, d]) => { x((e.clientX / innerWidth - 0.5) * d); y(Math.max(0, (e.clientY / innerHeight - 0.5) * d * 0.5)); });
      addEventListener('pointermove', move, { passive: true });
      off = () => removeEventListener('pointermove', move);
    }
    return () => { off?.(); ctx.revert(); };
  }, [ready]);

  return (
    <section id="top" ref={root} data-bg="#0b0908" className="relative h-svh min-h-[620px] overflow-clip">
      <div className="hero-bg absolute inset-0" aria-hidden="true">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_70%_60%_at_60%_72%,#b93108_0%,#4a1405_42%,#0b0908_78%)]" />
        {!lite && <Suspense fallback={null}><HeroCanvas /></Suspense>}
      </div>

      <div className="hero-type absolute inset-x-0 top-[13svh] lg:top-[13svh]">
        <h1 className="hero-type-m display text-center text-[min(29vw,30svh)] !leading-[0.98] lg:pl-[max(4vw,calc(50vw-656px))] lg:text-left lg:text-[min(20.5vw,34svh)]">
          <span className="mask"><Chars>Built in</Chars></span>
          <span className="mask"><Chars>{site.city}</Chars></span>
        </h1>
      </div>

      <div className="hero-man-scroll pointer-events-none absolute inset-x-0 bottom-[13svh] origin-bottom lg:bottom-0">
        <div className="hero-man-m">
          <img src="/img/athlete.webp" srcSet="/img/athlete-sm.webp 760w, /img/athlete.webp 1500w" sizes="(max-width: 900px) 135vw, 61vw" width="1500" height="1222" fetchPriority="high" alt="Athlete curling a loaded barbell"
            className="hero-man relative left-1/2 -mb-4 w-[135vw] max-w-none -translate-x-[48%] lg:left-auto lg:ml-auto lg:mr-[-9vw] lg:w-[min(61vw,102svh)] lg:translate-x-0" />
        </div>
      </div>
      <div aria-hidden="true" className="absolute inset-x-0 bottom-0 h-2/5 bg-gradient-to-t from-ink via-ink/80 to-transparent lg:h-1/4 lg:via-ink/40" />

      <div className="hero-copy wrap absolute inset-x-0 bottom-7 flex flex-col gap-5 lg:bottom-12 lg:flex-row lg:items-center lg:gap-12">
        <p className="max-w-[34ch] text-lg font-medium leading-snug">Strength, CrossFit, yoga and Zumba on {site.address.street}. Your first session is free.</p>
        <div className="flex gap-3">
          <Magnetic href="#trial" data-cursor="JOIN" className="btn btn-hot max-sm:flex-1 max-sm:!px-4">Book free trial</Magnetic>
          <Magnetic href={wa(`Hi ${site.name}, I would like to know about your plans.`)} target="_blank" rel="noreferrer" data-cursor="CHAT" className="btn btn-line glass max-sm:flex-1 max-sm:!px-4">Ask on WhatsApp</Magnetic>
        </div>
      </div>
    </section>
  );
}
