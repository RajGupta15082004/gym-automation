# TAQAT Fitness Club: website and membership automation

A motion-heavy gym website (React, GSAP, Three.js) with a membership backend that runs on n8n and Postgres. All names, people, prices and reviews are samples.

## Run it locally

Needs Docker Desktop and Node 20 or newer.

```bash
npm run setup   # builds the site, creates secrets, starts everything, prints your links and PIN
npm run demo    # optional: loads sample members
npm test        # optional: end-to-end checks; resets the sample members
```

| What | Where |
| --- | --- |
| Website | http://localhost:8080 |
| Owner dashboard | http://localhost:8080/owner (PIN is `OWNER_PIN` in `.env`) |
| Reception form | the `/join?k=...` link that setup prints. `npm run qr` makes a printable QR |
| n8n editor | http://localhost:5678 (create your login on first visit) |

WhatsApp starts in **dry run**: messages are written to the `messages` table and never sent.

## Workflows

| # | Workflow | Runs when |
| --- | --- | --- |
| 01 | Send WhatsApp (shared). Checks opt-in and blocks duplicates | called by the others |
| 02 | Free trial enquiry: owner alert and auto-reply | website form |
| 03 | Member onboarding: expiry date, fee status, welcome | reception QR form |
| 04 | Fee reminders 3 days before, 1 day before and on expiry day | daily 9 AM |
| 05 | Auto-renewal after online payment | Razorpay webhook |
| 06 | Owner commands, STOP and START, delivery status | WhatsApp webhook |
| 07 | Owner morning report | daily 8 AM |
| 08 | Follow-up when an enquiry has no reply in 24 hours | hourly, 9 AM to 8 PM |
| 09 | Owner dashboard API | dashboard |

Owner commands: `report`, `pending`, `paid Rahul`, `paid Rahul 1500`, `paid 9876543210`, `help`. If a name matches several members, nothing changes and the owner is asked which one.

How dates move when a payment is recorded: a new member's first payment marks them paid; a renewal before expiry adds to the current expiry date; a payment after expiry restarts from today.

## Change the content

- `web/src/site.config.js`: name, phone, address, timings, trainers, classes, FAQ, UPI ID. Set `isSample: false` when done.
- `web/src/plans.json`: plans and prices, used by both the site and the database.
- `web/public/img/`: photos. Keep the same file names, use WebP. `athlete.webp` needs a transparent background. Current photos are Unsplash placeholders.

Then run `npm run setup` again. It keeps all data. It also re-imports the workflows from `n8n/workflows/`, so export any edits you made in the n8n editor first.

## Go live

1. **Server.** Get a small Linux VPS (2 GB RAM) with Docker and Node, and point the gym's domain at it. Copy this project across.
2. **`.env`.** Set `SITE_URL=https://yourgym.in`, `SITE_ADDRESS=yourgym.in`, `HTTP_PORT=80`, `HTTPS_PORT=443`, `GYM_NAME` and `OWNER_PHONES`. Set `url` in `site.config.js` to the same address. HTTPS is automatic.
3. **WhatsApp.** In the owner's Meta Business account, create an app with WhatsApp, add the gym number, and create a permanent system user token. Fill in `WA_PHONE_NUMBER_ID`, `WA_TOKEN` and `WA_APP_SECRET`.
4. **Templates.** Create the eight templates in `n8n/templates.json` in WhatsApp Manager. Names and text must match exactly, and the language must match `WA_LANG`. Wait for approval.
5. **WhatsApp webhook.** Callback URL `https://yourgym.in/api/whatsapp`, verify token is `WA_VERIFY_TOKEN` from `.env`. Subscribe to `messages`.
6. **Razorpay.** Add the live keys to `.env`. Create a webhook to `https://yourgym.in/api/razorpay` with `RAZORPAY_WEBHOOK_SECRET`, event `payment_link.paid`. Without Razorpay, reminders link to a UPI page and the owner confirms payments by hand.
7. Run `npm run demo:clear`, set `WA_DRY_RUN=false`, then `npm run setup`.
8. Test with your own number: register, pay a small Razorpay link, send `report` and `STOP`.

**Set `WA_APP_SECRET` before the server is public.** In dry run without it, incoming WhatsApp webhooks are not verified.

n8n's editor is only reachable from the server itself. Open it with `ssh -L 5678:localhost:5678 user@server`.

Back up daily: `docker compose exec -T db pg_dump -U gym gym > backup.sql`. Keep `.env` safe too.

Costs and what to collect from the owner: [docs/owner-checklist.md](docs/owner-checklist.md).

How everything works, with diagrams and interview questions: [docs/project-guide.md](docs/project-guide.md).
