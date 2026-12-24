import { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { Shell } from './Shell.jsx';
import { site, wa, rupees } from '../site.config.js';

export default function Pay() {
  const q = new URLSearchParams(location.search), amount = Math.floor(Number(q.get('a'))), member = (q.get('m') || '').replace(/\D/g, '');
  const valid = amount > 0 && amount < 1000000;
  const link = `upi://pay?pa=${encodeURIComponent(site.upiId)}&pn=${encodeURIComponent(site.name)}&am=${amount}&cu=INR&tn=${encodeURIComponent(`Membership ${member}`)}`;
  const [img, setImg] = useState('');
  useEffect(() => { if (valid) QRCode.toDataURL(link, { width: 640, margin: 2, color: { dark: '#0b0908', light: '#f5ece2' } }).then(setImg); }, [link, valid]);
  if (!valid) return <Shell title="Payment link incomplete"><p className="mt-5 text-lg text-ash">Open the full link from your WhatsApp reminder, or ask at reception.</p></Shell>;
  return (
    <Shell title={`Renew for ${rupees(amount)}`}>
      <p className="mt-4 text-lg text-ash">Pay {site.name} with any UPI app.</p>
      <a href={link} className="btn btn-hot mt-7 w-full sm:hidden">Open UPI app</a>
      {img && <img src={img} alt={`UPI QR code to pay ${rupees(amount)}`} width="640" height="640" className="mt-6 w-full" />}
      <p className="mt-4">UPI ID: <strong>{site.upiId}</strong></p>
      <p className="mt-6 text-ash">The gym checks UPI payments by hand. Send your payment screenshot and we will confirm your new expiry date.</p>
      <a href={wa(`Hi ${site.name}, I have paid ${rupees(amount)} for membership ${member}. Screenshot attached.`)} target="_blank" rel="noreferrer" className="btn btn-line mt-5 w-full">Send payment screenshot</a>
    </Shell>
  );
}
