import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import { motion, useMotionValue, useSpring, useTransform, useMotionTemplate } from 'framer-motion';

gsap.registerPlugin(ScrollTrigger);
export { gsap, ScrollTrigger };

const mq = (q) => window.matchMedia(q).matches;
export const reduced = mq('(prefers-reduced-motion: reduce)');
export const fine = mq('(hover: hover) and (pointer: fine)');
const hasWebGL = () => { try { return !!document.createElement('canvas').getContext('webgl2'); } catch { return false; } };
// Phones, weak devices, data saver and reduced motion get the light version
export const lite = reduced || mq('(max-width: 900px)') || (navigator.hardwareConcurrency || 8) < 4 || (navigator.deviceMemory || 8) < 4 || !!navigator.connection?.saveData || !hasWebGL();

let lenis;
export function startScroll() {
  if (reduced) return () => {};
  lenis = new Lenis({ lerp: 0.11 });
  lenis.on('scroll', ScrollTrigger.update);
  const tick = (t) => lenis?.raf(t * 1000);
  gsap.ticker.add(tick);
  gsap.ticker.lagSmoothing(0);
  return () => { gsap.ticker.remove(tick); lenis.destroy(); lenis = null; };
}
export const holdScroll = (hold) => (hold ? lenis?.stop() : lenis?.start());
export function goTo(hash) {
  const el = document.querySelector(hash);
  if (!el) return;
  if (lenis) lenis.scrollTo(el, { offset: -70, duration: 1.4 });
  else el.scrollIntoView();
}

// Declarative scroll effects: data-reveal, data-clip, data-line, data-bg
export function useScrollEffects(ref) {
  useEffect(() => {
    const ctx = gsap.context(() => {
      gsap.utils.toArray('[data-bg]').forEach((el) => {
        const set = () => gsap.to(document.body, { backgroundColor: el.dataset.bg, duration: reduced ? 0 : 0.8, overwrite: 'auto' });
        ScrollTrigger.create({ trigger: el, start: 'top 55%', end: 'bottom 55%', onEnter: set, onEnterBack: set });
      });
      if (reduced) return;
      gsap.utils.toArray('[data-reveal]').forEach((el) => gsap.from(el, { y: 50, opacity: 0, duration: 0.9, ease: 'power3.out', delay: Number(el.dataset.reveal) || 0, scrollTrigger: { trigger: el, start: 'top 90%', once: true } }));
      gsap.utils.toArray('[data-clip]').forEach((el) => gsap.from(el, { clipPath: 'inset(100% 0% 0% 0%)', duration: 1.1, ease: 'power4.inOut', scrollTrigger: { trigger: el, start: 'top 88%', once: true } }));
      gsap.utils.toArray('[data-line]').forEach((el) => gsap.from(el, { scaleX: 0, transformOrigin: 'left', duration: 1.3, ease: 'power3.inOut', scrollTrigger: { trigger: el, start: 'top 92%', once: true } }));
    }, ref);
    const refresh = () => ScrollTrigger.refresh();
    document.fonts?.ready.then(refresh);
    window.addEventListener('load', refresh);
    return () => { window.removeEventListener('load', refresh); ctx.revert(); };
  }, [ref]);
}

export const Chars = ({ children }) => (
  <>
    <span className="sr-only">{children}</span>
    <span aria-hidden="true" className="whitespace-nowrap">{[...children].map((c, i) => <span key={i} className="char">{c === ' ' ? '\u00a0' : c}</span>)}</span>
  </>
);

export function Magnetic({ as = 'a', strength = 0.35, className, children, onClick, href, ...rest }) {
  const x = useSpring(0, { stiffness: 220, damping: 16 }), y = useSpring(0, { stiffness: 220, damping: 16 });
  const Tag = motion[as];
  const move = (e) => { if (!fine || reduced) return; const r = e.currentTarget.getBoundingClientRect(); x.set((e.clientX - r.left - r.width / 2) * strength); y.set((e.clientY - r.top - r.height / 2) * strength); };
  const click = (e) => { onClick?.(e); if (href?.startsWith('#')) { e.preventDefault(); goTo(href); } };
  return <Tag {...rest} href={href} className={className} style={{ x, y }} onPointerMove={move} onPointerLeave={() => { x.set(0); y.set(0); }} onClick={click} whileTap={{ scale: 0.96 }}>{children}</Tag>;
}

export function Tilt({ className = '', children, max = 11 }) {
  const px = useMotionValue(0.5), py = useMotionValue(0.5), on = useSpring(0);
  const cfg = { stiffness: 180, damping: 18 };
  const rx = useSpring(useTransform(py, [0, 1], [max, -max]), cfg), ry = useSpring(useTransform(px, [0, 1], [-max, max]), cfg);
  const gx = useTransform(px, (v) => v * 100), gy = useTransform(py, (v) => v * 100);
  const glare = useMotionTemplate`radial-gradient(circle at ${gx}% ${gy}%, rgb(255 236 220 / .34), transparent 52%)`;
  const move = (e) => { if (!fine || reduced) return; const r = e.currentTarget.getBoundingClientRect(); px.set((e.clientX - r.left) / r.width); py.set((e.clientY - r.top) / r.height); on.set(1); };
  return (
    <div style={{ perspective: 1100 }} className="h-full" onPointerMove={move} onPointerLeave={() => { px.set(0.5); py.set(0.5); on.set(0); }}>
      <motion.div style={{ rotateX: rx, rotateY: ry, transformStyle: 'preserve-3d' }} className={`relative h-full ${className}`}>
        {children}
        <motion.div aria-hidden="true" style={{ background: glare, opacity: on }} className="pointer-events-none absolute inset-0 mix-blend-soft-light" />
      </motion.div>
    </div>
  );
}

// Pauses WebGL when its section is off screen
export function useOnScreen(setter) {
  const ref = useRef(null);
  useEffect(() => {
    const io = new IntersectionObserver(([e]) => setter(e.isIntersecting), { rootMargin: '100px' });
    io.observe(ref.current);
    return () => io.disconnect();
  }, [setter]);
  return ref;
}
