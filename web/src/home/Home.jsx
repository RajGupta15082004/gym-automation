import { useCallback, useEffect, useRef, useState } from 'react';
import { startScroll, useScrollEffects } from '../motion.jsx';
import { Preloader, Cursor, Nav, Floating } from './Chrome.jsx';
import Hero from './Hero.jsx';
import Story, { Marquee } from './Story.jsx';
import { Programs, Facilities, Trainers, Transformations, WarpFilter } from './Showcase.jsx';
import { Pricing, Timetable, Bmi, Faq } from './Plans.jsx';
import Trial, { Footer } from './Trial.jsx';

export default function Home() {
  const main = useRef(null);
  const [ready, setReady] = useState(false), [goal, setGoal] = useState('General fitness');
  const done = useCallback(() => setReady(true), []);
  useEffect(() => startScroll(), []);
  useScrollEffects(main);
  return (
    <>
      <Preloader onDone={done} /><Cursor /><div className="grain" aria-hidden="true" /><WarpFilter /><Nav />
      <div ref={main}>
        <main>
          <Hero ready={ready} />
          <Marquee className="relative bg-molten text-ink" words={['No pain no gain', 'Train hard', 'मेहनत करो', 'Eat, lift, sleep']} />
          <Story />
          <Programs />
          <Facilities />
          <Trainers />
          <Transformations />
          <Pricing />
          <Marquee dir={-1} className="border-y border-bone/20" words={['One more rep', 'दम है तो आ', 'Leave stronger']} />
          <Timetable />
          <Bmi onGoal={setGoal} />
          <Faq />
          <Trial goal={goal} setGoal={setGoal} />
        </main>
        <Footer />
      </div>
      <Floating />
    </>
  );
}
