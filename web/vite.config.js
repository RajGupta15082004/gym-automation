import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwind from '@tailwindcss/vite';
import { site } from './src/site.config.js';

// SEO tags and LocalBusiness schema come from site.config.js at build time
const seo = () => ({
  name: 'site-seo',
  transformIndexHtml(html) {
    const schema = {
      '@context': 'https://schema.org', '@type': ['HealthClub', 'LocalBusiness'], name: site.name, url: site.url, image: `${site.url}/img/og.jpg`,
      telephone: `+${site.phone}`, priceRange: '₹₹', sameAs: site.social.map((s) => s.href),
      address: { '@type': 'PostalAddress', streetAddress: site.address.street, addressLocality: site.address.city, addressRegion: site.address.state, postalCode: site.address.pin, addressCountry: 'IN' },
      openingHoursSpecification: site.hours.map((h) => ({ '@type': 'OpeningHoursSpecification', dayOfWeek: h.days, opens: h.opens, closes: h.closes })),
    };
    return html.replaceAll('%TITLE%', site.seo.title).replaceAll('%DESC%', site.seo.description).replaceAll('%URL%', site.url)
      .replace('%SCHEMA%', JSON.stringify(schema).replace(/</g, '\\u003c'));
  },
});

export default defineConfig({
  plugins: [react(), tailwind(), seo()],
  server: { proxy: { '/api': 'http://localhost:8080' } },
  build: { chunkSizeWarningLimit: 1000 },
});
