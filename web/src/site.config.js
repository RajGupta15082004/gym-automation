// EVERYTHING IN THIS FILE IS SAMPLE DATA. Replace it with the real gym's details,
// then set `isSample: false` to remove the notice in the footer.
// Prices live in plans.json because the database uses them too.
export const site = {
  isSample: true,
  name: 'TAQAT Fitness Club',
  short: 'TAQAT',
  city: 'Patna',
  url: 'https://example.com',
  phone: '919000000099',      // WhatsApp number, country code first, no plus
  upiId: 'sample@upi',        // used on the /pay page
  seo: {
    title: 'TAQAT Fitness Club | Gym in Patna with CrossFit, Yoga and Zumba',
    description: 'Strength training, CrossFit, yoga, Zumba and personal training in Patna. See plans and timings, and book a free trial on WhatsApp.',
  },
  address: { street: 'Boring Road', city: 'Patna', state: 'Bihar', pin: '800001' },
  mapQuery: 'Boring Road, Patna, Bihar',
  hours: [
    { label: 'Monday to Saturday', time: '5:30 AM to 10:30 PM', days: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'], opens: '05:30', closes: '22:30' },
    { label: 'Sunday', time: '7:00 AM to 1:00 PM', days: ['Sunday'], opens: '07:00', closes: '13:00' },
  ],
  social: [
    { label: 'Instagram', href: 'https://instagram.com/' },
    { label: 'YouTube', href: 'https://youtube.com/' },
    { label: 'Facebook', href: 'https://facebook.com/' },
  ],
  stats: [
    { value: 9, suffix: '', label: 'years on Boring Road', text: 'Same address, same floor, a lot more iron than we started with.' },
    { value: 1200, suffix: '+', label: 'members training', text: 'Students, shopkeepers, bankers and grandmothers. All of them lift.' },
    { value: 14, suffix: '', label: 'certified trainers', text: 'There is always someone on the floor to fix your form.' },
    { value: 640, suffix: '', label: 'transformations tracked', text: 'Measured with a tape and a logbook, not with filters.' },
  ],
  programs: [
    { name: 'Strength', img: 'strength', text: 'Squat, bench, deadlift. A written plan and a spotter for every heavy set.', meta: '6 days a week' },
    { name: 'CrossFit', img: 'crossfit', text: 'Ropes, sleds and a clock. Forty-five minutes that feel like ninety.', meta: 'Mon, Wed, Fri' },
    { name: 'Yoga', img: 'yoga', text: 'Slow mornings for tight hips, stiff backs and busy heads.', meta: 'Tue, Thu, Sat' },
    { name: 'Zumba', img: 'zumba', text: 'Loud music, zero judgement, and more cardio than you will notice.', meta: 'Mon to Fri' },
    { name: 'Personal Training', img: 'pt', text: 'One trainer, one plan, one person: you.', meta: 'By appointment' },
  ],
  facilities: [
    { name: 'Free weights', img: 'f1', text: 'Dumbbells from 2.5 to 50 kg, in pairs, always racked.' },
    { name: 'Plate-loaded floor', img: 'f2', text: 'Racks, benches and platforms, spaced so you can actually move.' },
    { name: 'Dumbbell wall', img: 'f3', text: 'No waiting in line at 7 PM.' },
    { name: 'Cardio deck', img: 'f4', text: 'Treadmills, bikes and rowers with full air conditioning.' },
    { name: 'Power corner', img: 'f5', text: 'Chalk allowed. Dropping weights allowed.' },
    { name: 'Coached form', img: 'f6', text: 'Every new member gets a technique session.' },
  ],
  trainers: [
    { name: 'Arjun Singh', role: 'Head coach, Strength', img: 't1', years: 11, cert: 'Certified strength coach' },
    { name: 'Meera Sinha', role: 'Yoga and mobility', img: 't2', years: 8, cert: '500-hour yoga teacher' },
    { name: 'Farhan Khan', role: 'CrossFit', img: 't3', years: 6, cert: 'CrossFit Level 2' },
    { name: 'Ritika Raj', role: 'Powerlifting', img: 't4', years: 7, cert: 'State-level lifter' },
  ],
  testimonials: [
    { name: 'Sample member', text: 'I came for weight loss and stayed because my back pain went away.' },
    { name: 'Sample member', text: 'My trainer remembers my numbers better than I do.' },
    { name: 'Sample member', text: 'The 6 AM batch is the best part of my day.' },
    { name: 'Sample member', text: 'First gym where nobody made me feel new.' },
    { name: 'Sample member', text: 'Went from zero to five pull-ups in four months.' },
    { name: 'Sample member', text: 'Clean floor, good music, and the AC works in May.' },
  ],
  timetable: {
    Mon: [['6:00 AM', 'CrossFit', 'Farhan'], ['7:30 AM', 'Strength', 'Arjun'], ['5:30 PM', 'Zumba', 'Meera'], ['7:00 PM', 'Powerlifting', 'Ritika']],
    Tue: [['6:00 AM', 'Yoga', 'Meera'], ['7:30 AM', 'Strength', 'Arjun'], ['5:30 PM', 'Zumba', 'Meera'], ['7:00 PM', 'Strength', 'Ritika']],
    Wed: [['6:00 AM', 'CrossFit', 'Farhan'], ['7:30 AM', 'Strength', 'Arjun'], ['5:30 PM', 'Zumba', 'Meera'], ['7:00 PM', 'Powerlifting', 'Ritika']],
    Thu: [['6:00 AM', 'Yoga', 'Meera'], ['7:30 AM', 'Strength', 'Arjun'], ['5:30 PM', 'Zumba', 'Meera'], ['7:00 PM', 'Strength', 'Ritika']],
    Fri: [['6:00 AM', 'CrossFit', 'Farhan'], ['7:30 AM', 'Strength', 'Arjun'], ['5:30 PM', 'Zumba', 'Meera'], ['7:00 PM', 'Powerlifting', 'Ritika']],
    Sat: [['6:30 AM', 'Yoga', 'Meera'], ['8:00 AM', 'Strength', 'Arjun'], ['6:00 PM', 'Open floor', 'All trainers']],
    Sun: [['7:00 AM', 'Open floor', 'All trainers']],
  },
  faq: [
    ['I have never been to a gym. Is that a problem?', 'No. Your first session is an assessment and a technique lesson. You get a simple plan and a trainer checks on you during the first two weeks.'],
    ['What happens in the free trial?', 'You get one full session on the floor or in a class of your choice. Bring shoes, a towel and water. There is nothing to pay.'],
    ['Are there timings only for women?', 'Sample answer: yes, 11 AM to 1 PM from Monday to Saturday, with a female trainer on the floor.'],
    ['Can I freeze my membership?', 'Elite members can freeze for up to 30 days a year. Message us on WhatsApp before you travel.'],
    ['How do I pay?', 'UPI, card or cash at reception. You get a WhatsApp confirmation with your new expiry date, and a reminder before it runs out if you have opted in.'],
  ],
};

export const wa = (message) => `https://wa.me/${site.phone}?text=${encodeURIComponent(message)}`;
export const rupees = (n) => '₹' + Number(n).toLocaleString('en-IN');
