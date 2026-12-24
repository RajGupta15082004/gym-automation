import { useEffect, useRef, useState } from 'react';
import { motion, useMotionValue, useScroll, useSpring } from 'framer-motion';
import { gsap, fine, reduced, goTo, holdScroll, Magnetic } from '../motion.jsx';
import { site, wa } from '../site.config.js';

export function Preloader({ onDone }) {
  const root = useRef(null), num = useRef(null);
  const [gone, setGone] = useState(reduced);
  useEffect(() => {
    if (reduced) { onDone(); return; }
    let seen = false;
    try { seen = !!sessionStorage.getItem('seen'); sessionStorage.setItem('seen', '1'); } catch { /* private mode */ }
    holdScroll(true);
    const n = { v: 0 };
    const ctx = gsap.context(() => {
      gsap.timeline({ onComplete: () => setGone(true) })
        .to(n, { v: 100, duration: seen ? 0.4 : 1.5, ease: 'power2.inOut', onUpdate: () => { num.current.textContent = Math.round(n.v); } })
        .fromTo('.pl-fill', { clipPath: 'inset(100% 0 0 0)' }, { clipPath: 'inset(0% 0 0 0)', duration: seen ? 0.4 : 1.5, ease: 'power2.inOut' }, 0)
        .to('.pl-body', { yPercent: -30, opacity: 0, duration: 0.45, ease: 'power3.in' })
        .to('.pl-ink', { yPercent: -100, duration: 0.8, ease: 'power4.inOut' }, '-=.15')
        .add(() => { holdScroll(false); onDone(); }, '-=.45')
        .to('.pl-hot', { yPercent: -100, duration: 0.8, ease: 'power4.inOut' }, '-=.62');
    }, root);
    return () => ctx.revert();
  }, [onDone]);
  if (gone) return null;
  return (
    <div ref={root} className="fixed inset-0 z-[100]" role="status" aria-label="Loading">
      <div className="pl-hot absolute inset-0 bg-molten" />
      <div className="pl-ink absolute inset-0 bg-ink">
        <div className="pl-body grid h-full place-items-center">
          <div className="display relative text-[24vw] leading-none text-bone/10">{site.short}<span aria-hidden="true" className="pl-fill absolute inset-0 text-molten">{site.short}</span></div>
          <div className="display absolute bottom-8 right-8 text-6xl tabular-nums"><span ref={num}>0</span>%</div>
        </div>
      </div>
    </div>
  );
}

export function Cursor() {
  const x = useMotionValue(-100), y = useMotionValue(-100);
  const sx = useSpring(x, { stiffness: 420, damping: 34 }), sy = useSpring(y, { stiffness: 420, damping: 34 });
  const [label, setLabel] = useState(null);
  useEffect(() => {
    if (!fine || reduced) return;
    const move = (e) => {
      x.set(e.clientX); y.set(e.clientY);
      const t = e.target.closest?.('[data-cursor], a, button, input, label, select');
      setLabel(t ? t.dataset.cursor ?? '' : null);
    };
    window.addEventListener('pointermove', move, { passive: true });
    return () => window.removeEventListener('pointermove', move);
  }, [x, y]);
  if (!fine || reduced) return null;
  const size = label ? 84 : label === '' ? 52 : 26;
  return (
    <motion.div aria-hidden="true" style={{ x: sx, y: sy }} className="pointer-events-none fixed left-0 top-0 z-[90]">
      <motion.div animate={{ width: size, height: size, backgroundColor: label ? 'rgba(255,74,28,1)' : 'rgba(255,74,28,0)' }} transition={{ type: 'spring', stiffness: 300, damping: 24 }}
        className="grid -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full border-2 border-molten text-sm font-extrabold text-ink">{label}</motion.div>
    </motion.div>
  );
}

const links = [['Programs', '#programs'], ['Trainers', '#trainers'], ['Plans', '#plans'], ['Timetable', '#timetable']];
export function Nav() {
  const [small, setSmall] = useState(false), [open, setOpen] = useState(false);
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, { stiffness: 200, damping: 40 });
  useEffect(() => { const f = () => setSmall(scrollY > 60); f(); addEventListener('scroll', f, { passive: true }); return () => removeEventListener('scroll', f); }, []);
  useEffect(() => { const k = (e) => e.key === 'Escape' && setOpen(false); addEventListener('keydown', k); return () => removeEventListener('keydown', k); }, []);
  const go = (e, h) => { e.preventDefault(); setOpen(false); goTo(h); };
  return (
    <header className={`fixed inset-x-0 top-0 z-50 transition-all duration-500 ${small || open ? 'bg-ink/70 backdrop-blur-xl' : ''}`}>
      <div className={`wrap flex items-center justify-between transition-all duration-500 ${small ? 'h-16' : 'h-20 lg:h-24'}`}>
        <a href="#top" onClick={(e) => go(e, '#top')} className={`display transition-all duration-500 ${small ? 'text-2xl' : 'text-3xl'}`}>{site.short}</a>
        <nav aria-label="Main" className="hidden items-center gap-9 lg:flex">
          {links.map(([t, h]) => <a key={h} href={h} onClick={(e) => go(e, h)} className="font-semibold hover:text-molten">{t}</a>)}
          <Magnetic href="#trial" data-cursor="JOIN" className="btn btn-hot !min-h-11 !px-5">Book free trial</Magnetic>
        </nav>
        <button className="h-11 px-2 font-bold lg:hidden" aria-expanded={open} aria-controls="menu" onClick={() => setOpen(!open)}>{open ? 'Close' : 'Menu'}</button>
      </div>
      {open && <nav id="menu" aria-label="Mobile" className="wrap flex flex-col gap-1 pb-8 lg:hidden">{links.map(([t, h]) => <a key={h} href={h} onClick={(e) => go(e, h)} className="display py-2 text-5xl">{t}</a>)}</nav>}
      <motion.div aria-hidden="true" style={{ scaleX }} className="h-[3px] origin-left bg-molten" />
    </header>
  );
}

export function Floating() {
  const [show, setShow] = useState(false);
  useEffect(() => {
    const f = () => { const t = document.querySelector('#trial')?.getBoundingClientRect(); setShow(scrollY > innerHeight * 0.7 && !(t && t.top < innerHeight * 0.7)); };
    f(); addEventListener('scroll', f, { passive: true }); return () => removeEventListener('scroll', f);
  }, []);
  const msg = wa(`Hi ${site.name}, I want to know more about joining.`);
  return (
    <>
      <a href={msg} target="_blank" rel="noreferrer" data-cursor="CHAT" aria-label="Chat on WhatsApp" inert={!show} className={`fixed bottom-7 right-7 z-40 hidden size-15 place-items-center rounded-full bg-[#25d366] text-ink transition-transform duration-300 lg:grid ${show ? '' : 'scale-0'}`}><WhatsAppIcon /></a>
      <div inert={!show} className={`fixed inset-x-0 bottom-0 z-40 flex gap-2 bg-ink/80 p-3 pb-[max(12px,env(safe-area-inset-bottom))] backdrop-blur-xl transition-transform duration-300 lg:hidden ${show ? '' : 'translate-y-full'}`}>
        <button onClick={() => goTo('#trial')} className="btn btn-hot flex-1">Book free trial</button>
        <a href={msg} target="_blank" rel="noreferrer" aria-label="Chat on WhatsApp" className="grid w-14 place-items-center bg-[#25d366] text-ink"><WhatsAppIcon /></a>
      </div>
    </>
  );
}
const WhatsAppIcon = () => <svg width="28" height="28" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2a10 10 0 0 0-8.6 15L2 22l5.1-1.3A10 10 0 1 0 12 2Zm0 18.2c-1.5 0-3-.4-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.200Zm4.500-6.100c-.2-.1-1.500-.7-1.700-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.700 6.700 0 0 1-3.400-2.900c-.2-.4.300-.4.700-1.300.1-.2 0-.3 0-.5l-.8-1.800c-.2-.500-.4-.4-.6-.4h-.5c-.2 0-.5.1-.7.300-.8.8-1 1.800-.6 3 .5 1.300 1.400 2.500 2.500 3.500 1.900 1.700 3.600 2.100 4.700 1.900.7-.1 1.500-.6 1.700-1.200.2-.6.2-1.100.2-1.200-.1-.1-.300-.2-.600-.300Z" /></svg>;
