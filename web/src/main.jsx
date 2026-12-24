import { lazy, Suspense } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource/anton/400.css';
import '@fontsource/teko/devanagari-600.css';
import '@fontsource-variable/manrope';
import './index.css';

const routes = { '/join': ['Join', lazy(() => import('./pages/Join.jsx'))], '/owner': ['Owner dashboard', lazy(() => import('./pages/Owner.jsx'))], '/pay': ['Pay', lazy(() => import('./pages/Pay.jsx'))] };
const Home = lazy(() => import('./home/Home.jsx'));
const hit = routes[location.pathname.replace(/\/+$/, '')];
if (hit) {
  document.title = hit[0];
  document.head.append(Object.assign(document.createElement('meta'), { name: 'robots', content: 'noindex' }));
}
const Page = hit ? hit[1] : Home;
createRoot(document.getElementById('root')).render(<Suspense fallback={null}><Page /></Suspense>);
