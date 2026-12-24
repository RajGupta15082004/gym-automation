import { site } from '../site.config.js';
export const Shell = ({ title, children, wide }) => (
  <div className={`mx-auto min-h-svh px-5 py-8 ${wide ? 'max-w-[1240px]' : 'max-w-[520px]'}`}>
    <a href="/" className="display text-2xl text-molten">{site.short}</a>
    {title && <h1 className="display mt-8 text-6xl">{title}</h1>}
    {children}
  </div>
);
