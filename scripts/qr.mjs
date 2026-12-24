// Writes reception-qr.svg, ready to print. Uses SITE_URL and JOIN_KEY from .env
import fs from 'node:fs';
import { createRequire } from 'node:module';
const root = new URL('../', import.meta.url);
const QRCode = createRequire(new URL('web/package.json', root))('qrcode');
const env = Object.fromEntries(fs.readFileSync(new URL('.env', root), 'utf8').split('\n').filter((l) => /^[A-Z]/.test(l)).map((l) => [l.slice(0, l.indexOf('=')), l.slice(l.indexOf('=') + 1)]));
const link = `${env.SITE_URL}/join?k=${env.JOIN_KEY}`;
fs.writeFileSync(new URL('reception-qr.svg', root), await QRCode.toString(link, { type: 'svg', margin: 2, errorCorrectionLevel: 'M' }));
console.log('Saved reception-qr.svg for', link);
if (/localhost/.test(link)) console.log('Note: SITE_URL is localhost, so phones cannot open this yet. Run again after setting the real domain.');
