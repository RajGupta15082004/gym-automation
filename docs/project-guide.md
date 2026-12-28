# TAQAT Gym: the complete project guide

This guide explains the whole project in simple words: what problem it solves, how each part works, why it was built that way, and what an interviewer may ask about it.

"TAQAT Fitness Club, Patna" is a sample gym. Its people, prices, reviews and numbers are made up.

**Contents**

1. [The project in one minute](#1-the-project-in-one-minute)
2. [The real-world problem](#2-the-real-world-problem)
3. [The big picture](#3-the-big-picture)
4. [Tools used, and why](#4-tools-used-and-why)
5. [The website](#5-the-website)
6. [The database](#6-the-database)
7. [n8n and the nine workflows](#7-n8n-and-the-nine-workflows)
8. [Every flow, step by step](#8-every-flow-step-by-step)
9. [The key ideas in simple words](#9-the-key-ideas-in-simple-words)
10. [Security](#10-security)
11. [System design view](#11-system-design-view)
12. [AI point of view](#12-ai-point-of-view)
13. [Testing](#13-testing)
14. [Impact](#14-impact)
15. [Known limits](#15-known-limits)
16. [50 interview questions with answers](#16-50-interview-questions-with-answers)
17. [Glossary](#17-glossary)

---

## 1. The project in one minute

A local gym usually runs on a paper register. The owner writes down who joined, tries to remember who has not paid, and calls people one by one.

This project replaces the register with two things:

- **A website** that shows the gym and collects free-trial bookings.
- **An automation system** that registers members, sends fee reminders on WhatsApp, records payments, extends memberships and reports to the owner.

**What is real today:** the full system runs on a local machine, and its 26 end-to-end checks pass.

**What is not done yet:** WhatsApp is in *dry run*, so messages are saved but not sent. It has not been tested with live Meta or Razorpay accounts, and no real gym is using it yet.

---

## 2. The real-world problem

| Daily problem at a gym | What it costs the owner | How this project solves it |
| --- | --- | --- |
| Expiry dates are in a paper register | Nobody notices when a membership ends | The expiry date is calculated and saved when a member joins |
| Asking for fees is awkward and easy to forget | Late or lost payments | Automatic reminders 3 days before, 1 day before and on the last day |
| Cash is taken but not written down | Arguments and wrong totals | The owner sends `paid Rahul` on WhatsApp |
| Online payments are matched by hand | Extra work and mistakes | Razorpay tells the system, and the system renews the member |
| Trial enquiries get no reply | Lost customers | The owner gets an alert, the visitor gets a reply, and there is a follow-up after 24 hours |
| "How much did we collect today?" | Counting by hand | `report` on WhatsApp, a morning report and a live dashboard |

**Before**

```mermaid
flowchart LR
    A[Member joins] --> B[Written in a register]
    B --> C{Does someone check the dates?}
    C -- Yes --> D[Owner calls the member]
    C -- No --> E[Membership ends quietly]
    E --> F[Fee is late or lost]
    D --> G[Cash taken and maybe written down]
```

**After**

```mermaid
flowchart LR
    A[Member scans QR and fills a form] --> B[(Database saves the expiry date)]
    B --> C[Daily check at 9 AM]
    C --> D[WhatsApp reminder with a payment link]
    D --> E{How do they pay?}
    E -- Online --> F[Renewed automatically]
    E -- Cash --> G[Owner sends: paid Rahul]
    G --> F
    F --> H[Member gets a confirmation]
```

---

## 3. The big picture

Think of a restaurant:

- **Caddy** is the front door. Every public request comes through it.
- **The website** is the menu and the dining room.
- **n8n** is the manager who decides what happens next.
- **Postgres** is the locked record book that everyone trusts.
- **WhatsApp and Razorpay** are outside partners.

```mermaid
flowchart TB
    V[Website visitor] --> C
    M[Member] --> C
    O[Owner dashboard] --> C
    MW[WhatsApp from Meta] -- webhook --> C
    RZ[Razorpay] -- webhook --> C

    subgraph Server["One server, three Docker containers"]
        C[Caddy web server]
        S[Website files]
        N[n8n workflows]
        P[(Postgres)]
        C -- "normal pages" --> S
        C -- "/api/*" --> N
        N --> P
    end

    N -- "send message" --> WA[WhatsApp Cloud API]
    N -- "create payment link" --> RL[Razorpay API]
```

**What happens to a request**

```mermaid
flowchart LR
    A[Request arrives at Caddy] --> B{Starts with /api/ ?}
    B -- No --> C[Send website files]
    B -- Yes --> D["/api/trial becomes /webhook/gym/trial"]
    D --> E[n8n runs the matching workflow]
    E --> F[(Postgres)]
    E --> G[JSON answer]
```

The n8n editor is **not** public. It listens only on `127.0.0.1`, which means only the server itself can open it.

### Folder map

| Path | What it holds |
| --- | --- |
| `web/` | The website, reception form, payment page and dashboard |
| `web/src/site.config.js` | Gym name, address, trainers, timings, FAQ |
| `web/src/plans.json` | Plans and prices, used by the website **and** the database |
| `db/schema.sql` | Tables and business rules |
| `scripts/build-workflows.mjs` | Code that generates the n8n workflows |
| `n8n/workflows/` | The nine generated workflows |
| `scripts/setup.mjs` | One command that sets everything up |
| `scripts/test.mjs` | End-to-end checks |
| `docker-compose.yml`, `Caddyfile` | How the containers run and how requests are routed |

---

## 4. Tools used, and why

| Tool | Its job, simply | Why it was chosen | What we give up |
| --- | --- | --- | --- |
| React + Vite | Builds the pages | Reusable parts, fast builds | Page content needs JavaScript to appear |
| Tailwind CSS | Styling | Fast and consistent | Long class names |
| GSAP + ScrollTrigger | Animation linked to scrolling | Very precise control | Needs careful clean-up |
| Lenis | Smooth scrolling | Works well with GSAP | Must be off for reduced motion |
| Three.js + React Three Fiber | 3D dumbbell and hero effect | Real 3D in the browser | Large download, so it loads only when needed |
| Framer Motion | Small effects such as tilt | Simple in React | A second animation library |
| n8n | Runs the automations | Visual, easy to show to a client | Harder to unit test than plain code |
| Postgres | Stores data and enforces rules | Transactions, locks, unique rules | The owner cannot edit it like a sheet |
| Caddy | Web server and automatic HTTPS | Very small configuration | Fewer ready examples than Nginx |
| Docker Compose | Starts everything together | Same setup on any machine | One server only |

**Why not Google Sheets?** The brief allowed it. But a sheet cannot easily promise "this payment is saved only once". When money is involved, Postgres can.

---

## 5. The website

### Page order

```mermaid
flowchart TB
    A["Impress<br/>Loader, hero, moving text, scroll story"] --> B["Show the gym<br/>Programs, facilities, trainers"]
    B --> C["Build trust<br/>Transformations and reviews"]
    C --> D["Answer questions<br/>Pricing, timetable, BMI, FAQ"]
    D --> E["Take action<br/>Free trial form, footer"]
```

### How the main effects work

| Effect | Simple explanation |
| --- | --- |
| Depth in the hero | Background, headline and athlete are separate layers that move at different speeds |
| Heat effect behind the athlete | A *shader*, a small program on the graphics card, bends the photo near the mouse |
| Rotating dumbbell | The section is pinned, and scroll progress from 0 to 1 controls the rotation |
| Sideways programs section | Scrolling down moves a wide row to the left |
| Moving text strip | It loops forever, and it speeds up and tilts when you scroll faster |
| Tilt cards | The mouse position is turned into a small 3D rotation |
| Magnetic buttons | The button moves a little towards the cursor using a spring |

### Heavy version or light version?

A cheap phone should not run 3D graphics. The site decides once, when it loads:

```mermaid
flowchart TD
    A[Page opens] --> B{Any of these true?}
    B --> C["Reduced motion is on<br/>Screen is 900px or less<br/>Fewer than 4 CPU cores<br/>Less than 4 GB memory<br/>Data saver is on<br/>No WebGL2"]
    C -- Yes --> D["Light version<br/>3D code is not downloaded"]
    C -- No --> E["Full version<br/>3D loads separately"]
    E --> F{Is the 3D on screen?}
    F -- No --> G[Stop drawing to save battery]
    F -- Yes --> H[Draw every frame]
```

The 3D library is about 245 KB compressed. The light version never downloads it.

### Other pages

| Page | Who uses it |
| --- | --- |
| `/join?k=...` | New members, from the reception QR code |
| `/pay?m=..&a=..` | Members paying by UPI when Razorpay is not set up |
| `/owner` | The owner, with a PIN |

There is no router library. `main.jsx` looks at the address and loads only the page that is needed.

---

## 6. The database

```mermaid
erDiagram
    PLANS ||--o{ MEMBERS : "is chosen by"
    MEMBERS ||--o{ PAYMENTS : "makes"
    PLANS {
        text code PK
        text name
        int months
        int price
        boolean is_active
    }
    MEMBERS {
        int id PK
        text phone UK
        text plan_code FK
        date expiry_date
        text fee_status
        boolean wa_opt_in
    }
    PAYMENTS {
        int id PK
        int member_id FK
        int amount
        text method
        text provider_ref UK
        date period_end
    }
    ENQUIRIES {
        int id PK
        text phone
        text status
        timestamptz followup_sent_at
    }
    MESSAGES {
        int id PK
        text direction
        text dedupe_key UK
        text wa_id UK
        text status
    }
    LOGIN_FAILURES {
        text ip
        timestamptz at
    }
```

`messages` and `enquiries` are matched to people by phone number, not by a foreign key, because a person can message the gym before becoming a member.

### Important design choices

- **"Active" and "expired" are not stored.** The `members_live` view calculates them from today's date. A stored value would become wrong at midnight.
- **Money rules live in the database.** Cash, online and dashboard payments all call the same function, `apply_payment`.
- **Phone numbers have one format.** `9876543210` and `+91 98765 43210` both become `919876543210`, so one person cannot be saved twice.

### How the new expiry date is chosen

```mermaid
flowchart TD
    A[Payment arrives] --> B[Lock this member's row]
    B --> C{Payment reference already saved?}
    C -- Yes --> D[Change nothing, report a duplicate]
    C -- No --> E{Membership already expired?}
    E -- Yes --> F[Today + plan months]
    E -- No --> G{Is this the first payment?}
    G -- Yes --> H[Keep the expiry date, mark as paid]
    G -- No --> I[Old expiry date + plan months]
    F --> J[Save payment and member together]
    H --> J
    I --> J
```

**Example with a one-month plan, if today is 10 March**

| Situation | Old expiry | New expiry | Why |
| --- | --- | --- | --- |
| Renews early | 15 March | 15 April | They do not lose five paid days |
| Renews late | 1 March | 10 April | They are not charged for days they missed |
| New member's first payment | 5 April | 5 April | The date was already set when they joined |

### Life of a membership

```mermaid
stateDiagram-v2
    [*] --> FeePending: joins with QR
    FeePending --> Active: first payment
    Active --> Expiring: 7 days or fewer left
    Expiring --> Active: renews
    Expiring --> Expired: date passes
    Expired --> Active: pays again
```

This is a simplified picture. In the database, fee status and date status are two separate facts.

---

## 7. n8n and the nine workflows

**n8n** connects steps like blocks: *when this happens, do that*. Each block is called a node.

A workflow can start in three ways here:

- **Webhook:** another system calls our address.
- **Schedule:** a clock starts it.
- **Another workflow:** used for the shared WhatsApp sender.

```mermaid
flowchart LR
    W2[02 Free trial] --> S
    W3[03 Onboarding] --> S
    W4[04 Fee reminders] --> S
    W5[05 Online renewal] --> S
    W6[06 WhatsApp inbox] --> S
    W7[07 Morning report] --> S
    W8[08 Enquiry follow-up] --> S
    W9[09 Dashboard] --> S
    S["01 Send WhatsApp<br/>checks consent and duplicates"] --> M[WhatsApp Cloud API]
```

| # | Workflow | Starts when |
| --- | --- | --- |
| 01 | Send WhatsApp | Another workflow calls it |
| 02 | Free trial enquiry | The website form is sent |
| 03 | Member onboarding | The reception form is sent |
| 04 | Fee reminders | Every day at 9 AM |
| 05 | Online payment renewal | Razorpay calls the webhook |
| 06 | WhatsApp inbox and commands | Meta calls the webhook |
| 07 | Owner morning report | Every day at 8 AM |
| 08 | Enquiry follow-up | Every hour from 9 AM to 8 PM |
| 09 | Owner dashboard API | The dashboard asks for data |

**Why one shared sender?** The consent check is written once. No other workflow sends to WhatsApp directly, so none can forget it.

**Why generate workflows with code?** Hand-made workflow files are long and hard to review. A script keeps shared pieces, such as phone validation, in one place. The cost is that changes made in the n8n editor must be exported, or the next setup overwrites them.

---

## 8. Every flow, step by step

### 8.1 Free trial

```mermaid
sequenceDiagram
    participant V as Visitor
    participant N as n8n
    participant D as Postgres
    participant S as Shared sender
    V->>N: Name, phone, goal, slot, consent
    N->>N: Clean and validate
    alt Details are wrong
        N-->>V: 400 with a clear message
    else Details are fine
        N->>D: Save, if under the limits
        N-->>V: Thank you
        N->>S: Alert the owner
        N->>S: Reply to visitor, only with consent
    end
```

The visitor gets an answer **before** the WhatsApp messages go out, so a slow WhatsApp server does not slow the form.

**Spam protection:** a hidden field that only bots fill in, a limit of 3 enquiries per phone per day, and 60 enquiries per hour in total.

### 8.2 Joining with the QR code

```mermaid
flowchart TD
    A[Scan QR at reception] --> B[Form opens with a secret key in the link]
    B --> C{Is the key correct?}
    C -- No --> D[Refused]
    C -- Yes --> E{Are the details valid?}
    E -- No --> F[Show what to fix]
    E -- Yes --> G{Phone already registered?}
    G -- Yes --> H[Ask them to speak to reception]
    G -- No --> I[Save member, expiry date and pending fee]
    I --> J[Show plan, dates and fee due]
    I --> K{Agreed to WhatsApp?}
    K -- Yes --> L[Welcome message]
    K -- No --> M[No message]
```

### 8.3 Fee reminders

```mermaid
flowchart TD
    A[9 AM every day] --> B["Find members with 3, 1 or 0 days left"]
    B --> C{Agreed, and not already reminded?}
    C -- No --> D[Skip]
    C -- Yes --> E{Is Razorpay set up?}
    E -- Yes --> F[Create a payment link for this member]
    E -- No --> G[Use our UPI page]
    F --> H[Shared sender]
    G --> H
```

If creating the Razorpay link fails, the reminder still goes out with the UPI page link.

### 8.4 Online payment

```mermaid
sequenceDiagram
    participant M as Member
    participant R as Razorpay
    participant N as n8n
    participant D as Postgres
    M->>R: Pays with the link
    R->>N: payment_link.paid + signature
    N->>N: Recalculate and compare the signature
    alt Signature is wrong
        N-->>R: 401
    else Signature is right
        N->>D: apply_payment
        alt First time
            D-->>N: New expiry date
            N-->>R: 200
            N->>M: WhatsApp confirmation
        else Already saved
            D-->>N: Duplicate
            N-->>R: 200, nothing else happens
        end
    end
```

Here the system saves **before** saying 200. If saving fails, Razorpay does not get a success answer and can try again.

### 8.5 Owner commands on WhatsApp

```mermaid
flowchart TD
    A[Message arrives] --> B{Is Meta's signature valid?}
    B -- No --> X[401]
    B -- Yes --> C[Answer 200, then save the message once]
    C --> D{STOP or START?}
    D -- Yes --> E[Change consent and reply]
    D -- No --> F{Is it an owner's number?}
    F -- No --> G[Mark their open enquiry as responded]
    F -- Yes --> H{Which command?}
    H -- "report or pending" --> I[Send live numbers]
    H -- "paid name" --> J{How many members match?}
    H -- "anything else" --> K[Send help]
    J -- None --> L[Say not found]
    J -- One --> M[Record cash and renew]
    J -- Several --> N[Change nothing, list the choices]
```

If two members are called Rahul, the system does not guess. Asking takes a few seconds. Renewing the wrong person takes much longer to fix.

### 8.6 Sending any WhatsApp message

```mermaid
flowchart TD
    A[A workflow wants to send] --> B[Build message from template]
    B --> C{Allowed to message this person?}
    C -- No --> X[Stop]
    C -- Yes --> D{Same dedupe key already used?}
    D -- "Yes, and it did not fail" --> X
    D -- "No, or it failed earlier" --> E[Save as queued]
    E --> F{Dry run?}
    F -- Yes --> G[Mark as simulated]
    F -- No --> H[Call WhatsApp API]
    H --> I{Did it work?}
    I -- Yes --> J[Mark sent]
    I -- No --> K[Mark failed and save the error]
```

### 8.7 Enquiry follow-up

```mermaid
flowchart LR
    A[Hourly check] --> B{"Still new after 24 hours,<br/>under 7 days old,<br/>no follow-up yet?"}
    B -- No --> C[Skip]
    B -- Yes --> D[Mark as followed up]
    D --> E[Message the visitor, with consent]
    D --> F[Remind the owner to call]
```

### 8.8 Owner dashboard

```mermaid
sequenceDiagram
    participant O as Owner
    participant N as n8n
    participant D as Postgres
    O->>N: PIN
    N->>D: How many wrong tries in 15 minutes?
    alt Too many
        N-->>O: 429, wait 15 minutes
    else PIN is wrong
        N->>D: Save the failed try
        N-->>O: 401
    else PIN is right
        N->>D: Load all dashboard data
        N-->>O: Members, fees, enquiries, inbox
        loop Every 30 seconds while the tab is visible
            O->>N: Ask for fresh data
        end
    end
```

---

## 9. The key ideas in simple words

**Webhook.** Instead of asking Razorpay "has he paid?" every minute, Razorpay calls us when he pays. It is like a doorbell.

**Idempotency.** Doing the same thing twice has the same result as doing it once. Pressing a lift button five times still brings one lift. Payment companies may send the same event again, so this matters a lot.

**Dedupe key.** A unique name for each message. For example, `rem:12:2026-12-28:3` means "member 12, this expiry date, 3-day reminder". The database refuses a second row with the same key.

**Transaction.** Several changes succeed together or fail together. We never save a payment without also extending the membership.

**Row lock.** While one payment is updating Rahul, a second payment for Rahul waits its turn.

**HMAC signature.** Razorpay and our server share a secret. Razorpay uses it to stamp each message, and we recreate the stamp. If the message was changed or faked, the stamps do not match.

**Opt-in.** We message members only if they agreed. `STOP` ends it and `START` turns it back on.

**Template message.** WhatsApp requires pre-approved text when a business starts a conversation. Free text is allowed for 24 hours after the person's last message to the business. That is why reminders use templates and command replies use plain text.

**Dry run.** Everything runs, but the last step writes to the database instead of sending. This makes testing safe.

**Reverse proxy.** Caddy receives every request and passes it to the right place, hiding what is behind it.

---

## 10. Security

```mermaid
flowchart LR
    A[Internet] --> B["Caddy<br/>1 MB limit on API requests"]
    B --> C["Identity checks<br/>signature, QR key or PIN"]
    C --> D[Input validation]
    D --> E["Queries with parameters"]
    E --> F["Database rules<br/>unique, check, foreign key"]
```

| Threat | Protection |
| --- | --- |
| Fake payment message | HMAC signature on the exact bytes received |
| Fake owner command | Meta signature, then the owner phone list |
| Guessing the PIN | 5 wrong tries per address, or 30 in total, locks it for 15 minutes |
| SQL injection | User input is passed as a parameter, never joined into SQL text |
| Learning secrets from response time | `timingSafeEqual` compares signatures and PINs |
| Strangers registering | Secret key in the QR link |
| Passwords on GitHub | `.env` is ignored by Git, and secrets are generated on each machine |
| Public n8n editor | Available only from the server itself |

**Weak spots to be honest about**

- The dashboard has one shared PIN, with no user accounts and no second factor.
- In dry run without `WA_APP_SECRET`, incoming WhatsApp messages are **not** verified. Set it before the server is public.
- The 30-try total limit means an attacker could lock the owner out for a while.
- The QR key does not change by itself. Someone could share the link.

---

## 11. System design view

### Requirements

**It must:** register members, remind them, record payments, report to the owner and capture enquiries.

**It should be:** correct with money, respectful of consent, cheap to run and easy for one person to maintain.

### Size of the problem

An example calculation, not measured data. For a gym with 1,000 members on monthly plans:

- Up to 3 reminders + 1 confirmation each = about 4,000 messages a month
- That is about 130 a day on average
- The dashboard makes 2 requests a minute while it is open

This is small, so one server is a sensible choice. The hard part is **being correct**, not being fast.

### What if something fails?

| Failure | What happens now | Better later |
| --- | --- | --- |
| WhatsApp is down | Message is marked `failed`, with the error saved | Automatic retry with growing waits |
| Razorpay sends the event twice | The second one is ignored | Already handled |
| Postgres is down during a payment | Razorpay gets no success answer and can retry | Alert the owner |
| n8n stops after `queued`, before sending | That message stays stuck | A job that finds old `queued` rows |
| n8n stops after answering Meta, before processing | That command can be lost | Save first, then answer |
| n8n is off at 9 AM | That day's reminders are missed | Catch-up job that checks for missed reminders |
| The server dies | Everything stops | Off-site backups and a tested restore |

### At most once, or at least once?

```mermaid
flowchart LR
    A{What is worse?} --> B[Losing it]
    A --> C[Doing it twice]
    B --> D["Payments<br/>accept retries and remove duplicates"]
    C --> E["Reminders<br/>reserve first, then send"]
```

### How it could grow to many gyms

```mermaid
flowchart TB
    U[Many gyms] --> LB[Load balancer]
    LB --> A1[API server 1]
    LB --> A2[API server 2]
    A1 --> DB[(Postgres with gym_id on every table)]
    A2 --> DB
    A1 --> Q[[Queue]]
    A2 --> Q
    Q --> W1[Sender 1]
    Q --> W2[Sender 2]
    W1 --> WA[WhatsApp API]
    W2 --> WA
    DB --> RR[(Read copy for reports)]
```

Suggested order: add `gym_id` and access rules, then a message queue, then more servers, then a read copy. Each step should wait until it is needed. n8n's licence should also be checked before selling it as a hosted service.

---

## 12. AI point of view

**There is no AI model inside the running product.** The commands use fixed rules. Do not call this an "AI agent" in an interview.

An AI coding assistant was used to help build the project. Be ready to say so, and to explain every decision yourself.

**Why no AI for `paid Rahul`?** Money needs the same answer every time. Rules are predictable, free, fast and easy to test.

**Where AI could help later**

| Idea | Risk | Safe way to do it |
| --- | --- | --- |
| Understand "Rahul ne 1500 diye" | Wrong person or amount | AI suggests, the owner confirms, fixed code saves |
| Answer common questions | Made-up prices | Answer only from the gym's own data, otherwise pass to a human |
| Spot members likely to leave | Needs attendance data we do not collect | Start with a simple rule such as "no visit in 10 days" |
| Summarise enquiries | Sharing private data | Remove names and phone numbers first |

```mermaid
flowchart LR
    A[Owner's free text or voice] --> B[AI extracts name and amount]
    B --> C[Fixed code checks the format]
    C --> D[Database finds the member]
    D --> E[Owner confirms]
    E --> F[apply_payment saves it]
    B -. "never writes directly" .-x F
```

The main rule: **AI may suggest, but fixed code must decide and save.**

---

## 13. Testing

`npm test` runs 26 checks against the real running system: real HTTP calls, real n8n and real Postgres.

| Area | Examples |
| --- | --- |
| Free trial | Bad phone refused, both messages created |
| Joining | Wrong key refused, expiry date correct, no double registration |
| Payments | Fake signature refused, repeated webhook ignored |
| Commands | Two Rahuls change nothing, a non-owner cannot record cash, STOP works |
| Scheduled jobs | Only members who agreed are reminded, and a second run sends nothing |
| Dashboard | Correct PIN works, 5 wrong tries lock it |

The tests refuse to run when WhatsApp is live, so they cannot message real people.

**Not tested:** live Meta or Razorpay accounts, heavy load, old phones, backup restore, and a formal page-speed score.

---

## 14. Impact

No real gym uses this yet, so there are **no measured results**. Say that clearly in an interview.

| Task | Before | With this system |
| --- | --- | --- |
| Find who expires soon | Read the register | Already listed |
| Remind members | Call each one | Automatic |
| Record cash | Write it down and work out the date | One WhatsApp message |
| Know today's collection | Count | Send `report` |
| Reply to a trial enquiry | When someone notices | Automatic |

**How to measure it with a real gym**

1. Record one month of numbers before starting.
2. Compare the share of members who renew on time.
3. Compare the total amount overdue.
4. Compare the time taken to reply to enquiries.
5. Ask the owner how many hours a week they save.

---

## 15. Known limits

- A smaller amount, such as ₹1,500 for a ₹2,000 plan, still renews the full period. There are no part payments.
- A member cannot change plan while renewing.
- There is no undo button for a wrong payment.
- Existing members must be added by hand because there is no bulk import.
- Failed WhatsApp messages are not retried automatically.
- If a member pays the same renewal by cash **and** online, both count, because they are two different payments.
- Backups are documented but not automatic.
- UPI page payments are checked by a person.
- There is no attendance tracking.

---

## 16. 50 interview questions with answers

Try to answer each one yourself before opening it.

### A. Project and decisions

<details><summary><b>1. Explain the project in 30 seconds.</b></summary>

It is a gym website plus a membership system that replaces a paper register. Members join with a QR code, get WhatsApp fee reminders, and are renewed when they pay. The owner uses WhatsApp commands and a dashboard. It uses React, n8n, Postgres and Caddy in Docker. It works end to end locally, with WhatsApp in dry run.
</details>

<details><summary><b>2. What was the hardest part?</b></summary>

Making payments correct. A webhook can arrive twice, two payments can arrive together, and the expiry date depends on early, late or first payment. I put all of this in one database function that uses a row lock and a unique payment reference.
</details>

<details><summary><b>3. Why n8n and not a normal backend?</b></summary>

Most of the work is "when this happens, call that service", which suits n8n, and a client can see the flow. The weak points are testing, code review and heavy traffic. To reduce that, the critical rules are in SQL and the workflows are generated from code. For a large product I would use a normal backend.
</details>

<details><summary><b>4. The brief suggested Google Sheets. Why did you use Postgres?</b></summary>

I needed unique rules, transactions and row locks. With a sheet, two runs can both read "not paid" and both renew the member. The trade-off is that the owner cannot edit rows directly, so I built a dashboard.
</details>

<details><summary><b>5. Is this production ready?</b></summary>

Not fully. The logic is tested, but it still needs live Meta and Razorpay testing, automatic backups, monitoring, retries for failed messages and stronger owner login.
</details>

<details><summary><b>6. You used AI to build this. What do you actually understand?</b></summary>

Be honest that AI helped. Then prove your understanding by explaining one flow deeply. For example, walk through `apply_payment`: lock the member, check the reference, choose the date, save both rows, and what breaks if each step is removed.
</details>

<details><summary><b>7. What would you change if you started again?</b></summary>

Save incoming WhatsApp events before answering 200, add retries from day one, use proper owner accounts, and store payment corrections as new records.
</details>

### B. Payments and correctness

<details><summary><b>8. Razorpay sends the same webhook twice. What happens?</b></summary>

The reference is `rzp:<payment id>` and is unique. The second call finds it and returns `duplicate: true`. The date does not change, no second message is sent, and Razorpay still gets 200 so it stops retrying.
</details>

<details><summary><b>9. Both copies arrive at the same millisecond. Is it still safe?</b></summary>

Yes. `SELECT ... FOR UPDATE` locks the member row, so the second call waits. When it continues, it sees the saved payment and stops. The unique rule on `provider_ref` is a second layer of safety.
</details>

<details><summary><b>10. Why does the lock come before the duplicate check?</b></summary>

If the check came first, both calls could see "no payment yet" before either one saved. This is called check-then-act. Taking the lock first means only one call checks at a time.
</details>

<details><summary><b>11. You already have a unique rule. Why lock at all?</b></summary>

The unique rule stops the *same* payment twice. The lock also protects against two *different* payments for one member. Without it, both could read the same old expiry date and one extension would be lost.
</details>

<details><summary><b>12. A member pays cash and online for the same month. What happens?</b></summary>

Both are real payments with different references, so the member is extended twice. Technically that is correct because the gym received money twice. A better version would warn the owner when two payments arrive close together.
</details>

<details><summary><b>13. The owner types <code>paid Rahul 1</code>. What happens?</b></summary>

The command pattern needs an amount of 2 to 6 digits, so `Rahul 1` is treated as a name and is not found. But `paid Rahul 10` would record ₹10 and renew the whole period. That is a known gap. I would ask for confirmation when the amount differs from the plan price.
</details>

<details><summary><b>14. What happens if someone joins on 31 January for one month?</b></summary>

Postgres gives the last valid day, 28 or 29 February. The next renewal starts from that date, so the 31st is not remembered. To fix this, I would store the original joining day.
</details>

<details><summary><b>15. Why is money stored as an integer?</b></summary>

Decimal floating-point numbers can create tiny errors. All plans here use whole rupees, so an integer works. Razorpay uses paise, so I multiply by 100 when sending and divide when receiving. If paise mattered, I would store paise.
</details>

<details><summary><b>16. Why check the signature on the raw body?</b></summary>

The signature was made from the exact bytes. Parsing JSON and writing it again can change spaces or number formats, and the signature would no longer match.
</details>

<details><summary><b>17. What if an attacker replays an old, valid webhook?</b></summary>

The signature is valid, but the payment reference is already saved, so nothing changes. Idempotency also protects against replay here.
</details>

### C. Database

<details><summary><b>18. Why put business logic in SQL functions?</b></summary>

Three workflows record payments. One function means one set of rules, in one transaction, close to the data. The downsides are harder debugging and being tied to Postgres.
</details>

<details><summary><b>19. Why not store the "expired" status?</b></summary>

It changes just because time passes. A stored value needs a nightly job and is wrong if that job fails. A view calculates it whenever it is read.
</details>

<details><summary><b>20. Will that view be slow with a million members?</b></summary>

Yes, reports would scan many rows. I would index `expiry_date` and filter on it directly, for example `expiry_date in (current_date, current_date + 1, current_date + 3)`. The current filter uses a calculated `days_left`, which cannot use a simple index on `expiry_date`.
</details>

<details><summary><b>21. Which indexes exist, and which is missing?</b></summary>

Primary keys and unique columns have indexes automatically. I added `payments.paid_at` and `enquiries.phone`. I would next add `members.expiry_date` and `payments.member_id`, because Postgres does not index foreign keys by itself.
</details>

<details><summary><b>22. Your code uses <code>paid_at::date = current_date</code>. What is the problem?</b></summary>

Converting the column stops the normal `paid_at` index from being used. A range is better: `paid_at >= current_date and paid_at < current_date + 1`. At this size the difference is tiny.
</details>

<details><summary><b>23. How are time zones handled?</b></summary>

Postgres, n8n and the containers are set to `Asia/Kolkata`, so "today" means today in India. Exact times use `timestamptz`. With gyms in several countries, each gym would need its own time zone.
</details>

<details><summary><b>24. Explain the <code>ON CONFLICT</code> in <code>queue_message</code>.</b></summary>

It tries to insert a message. If the key already exists, it updates the row only when the earlier try had `failed`. If it was sent, no row comes back and the workflow stops. Checking and reserving happen in one step, so two runs cannot both win.
</details>

<details><summary><b>25. Deleting a member also deletes payments. Is that good?</b></summary>

It is useful for clearing sample data but bad for real accounts, because old collection totals would change. For real use I would mark members as deleted and block deletion when payments exist.
</details>

<details><summary><b>26. How do you change the schema safely?</b></summary>

Today the file uses `create if not exists`, which is safe to run again but does not alter existing tables. A real product needs numbered migrations, using a tool such as Flyway or node-pg-migrate.
</details>

### D. WhatsApp and workflows

<details><summary><b>27. Why not use an unofficial WhatsApp library?</b></summary>

It breaks WhatsApp's rules and the gym's number could be banned. The official Cloud API costs money per template message but is supported.
</details>

<details><summary><b>28. Why does the report command use plain text, but the morning report uses a template?</b></summary>

When the owner sends `report`, that opens a 24-hour window in which free text is allowed. In the morning the business starts the conversation, so an approved template is needed.
</details>

<details><summary><b>29. How do you make sure people who sent STOP are not messaged?</b></summary>

Consent is checked in `queue_message` at the moment of sending, not only when choosing members. If someone sends STOP between those steps, the message is still blocked.
</details>

<details><summary><b>30. After STOP, you still send one reply. Is that allowed?</b></summary>

It answers a message they just sent and confirms the request. It uses the special `reply` type. No reminders follow.
</details>

<details><summary><b>31. n8n crashes after saving "queued" but before sending. What happens?</b></summary>

The message is stuck, because the key exists and only `failed` messages can be tried again. I chose a rare missed reminder over double messages. The fix is a job that checks old `queued` rows.
</details>

<details><summary><b>32. WhatsApp accepted the message, but your request timed out. What then?</b></summary>

It is marked `failed`, although it may have been delivered. A later retry could send it twice. True "exactly once" is not possible when the other system has no idempotency key. I would mark such cases as `unknown` and wait for the delivery status.
</details>

<details><summary><b>33. You answer Meta with 200 before processing. Is that a mistake?</b></summary>

It is a trade-off. It is fast, so Meta does not time out and resend. But if n8n stops right after, the event is lost. The better design is: verify, save the event, answer 200, then process the saved event.
</details>

<details><summary><b>34. Why does the Razorpay flow do the opposite?</b></summary>

Losing a payment is worse than a slightly slow answer. We save first, so if saving fails, Razorpay can try again.
</details>

<details><summary><b>35. Do failed reminders get retried?</b></summary>

Not automatically. If the workflow runs again on the same day, failed ones are tried again. The next day `days_left` has changed, so that reminder is gone. This needs a retry job.
</details>

<details><summary><b>36. Delivery updates arrive out of order. What do you do?</b></summary>

Once a message is `read`, a late `delivered` cannot replace it. It is only partly solved: a late `sent` could still replace `delivered`. Giving each status a rank and only moving up would fix it.
</details>

<details><summary><b>37. How do you handle two members named Rahul?</b></summary>

An exact full-name match wins. If several still match, nothing changes and the owner gets a list with phone numbers. The owner then sends `paid 9876543210`.
</details>

### E. Security

<details><summary><b>38. Can someone fake the owner's phone number?</b></summary>

Not by calling our webhook, once `WA_APP_SECRET` is set, because they cannot create Meta's signature. If the owner's phone is stolen, the thief could send commands. Large payments could ask for an extra PIN.
</details>

<details><summary><b>39. What is a timing attack, and why use <code>timingSafeEqual</code>?</b></summary>

A normal comparison may stop at the first wrong character, so tiny time differences can leak information. `timingSafeEqual` takes the same time either way. It needs equal lengths, so PINs are hashed first.
</details>

<details><summary><b>40. Is a six-digit PIN enough?</b></summary>

With only 5 tries per 15 minutes from one address, guessing is very slow. But it is one shared secret with no user history. For real use I would add owner accounts and a one-time code. The PIN is sent with each request, so HTTPS is essential.
</details>

<details><summary><b>41. Can an attacker lock the owner out?</b></summary>

Yes. Thirty wrong tries in total lock the dashboard for everyone. That limit stops attackers who use many addresses, but it allows this problem. WhatsApp commands would still work. A one-time code or a trusted device would be better.
</details>

<details><summary><b>42. Someone fakes the <code>X-Real-IP</code> header to avoid the limit. Does it work?</b></summary>

No. Caddy replaces that header with the real connection address, and n8n is not public. If another proxy such as Cloudflare is added in front, Caddy must be told to trust it, or every visitor may look like one address.
</details>

<details><summary><b>43. How is SQL injection prevented?</b></summary>

All input is sent as one JSON parameter, `$1`. The database treats it as data, never as SQL. Table rules also reject bad values.
</details>

<details><summary><b>44. The repository is public. Is that a risk?</b></summary>

The code is visible, but secrets are not in it. They are in `.env`, which Git ignores. Security should not depend on hidden code. If a secret were ever committed, I would replace it at once, because Git history keeps old versions.
</details>

### F. Frontend

<details><summary><b>45. How do you keep a 3D website fast?</b></summary>

The 3D code loads separately and only on capable devices. Drawing stops when it is off screen, and the drawing resolution has a limit. Images are WebP, and the main image is preloaded. I have not run a formal page-speed test, so I do not claim a score.
</details>

<details><summary><b>46. Why is scroll progress in a ref and not in React state?</b></summary>

It changes many times each second. State would redraw the component every time. A ref can be updated without redrawing, and the 3D loop simply reads the latest value.
</details>

<details><summary><b>47. This is a client-rendered React site. What about SEO?</b></summary>

The title, description, sharing tags and business schema are written into the HTML at build time. The page body still needs JavaScript. Google can usually run it, but other crawlers may not. Pre-rendering the home page is the best next step.
</details>

### G. Scale, operations and AI

<details><summary><b>48. How would you support 500 gyms?</b></summary>

Add `gym_id` to every table with row-level security, and store each gym's WhatsApp and Razorpay keys encrypted. Move sending to a queue with a limit per gym. Replace the 9 AM burst with spread-out jobs. Then add API servers behind a load balancer.
</details>

<details><summary><b>49. What would you monitor first?</b></summary>

Whether the daily jobs ran, the number of `failed` and old `queued` messages, webhook errors, disk space and backup success. The most dangerous failure is a silent one, such as reminders stopping without anyone noticing.
</details>

<details><summary><b>50. Would you let an LLM handle payment commands?</b></summary>

Not directly. It could turn natural language into a name and amount. Then fixed code checks it, the database finds the member, the owner confirms, and `apply_payment` saves it. The model must never write to the database, because a message could trick it or it could simply be wrong.
</details>

---

## 17. Glossary

| Word | Simple meaning |
| --- | --- |
| API | A way for two programs to talk |
| Container | A packed program that runs the same on any machine |
| Cron | A clock that starts jobs |
| Environment variable | A setting kept outside the code |
| HMAC | A stamp that proves who sent a message and that it was not changed |
| Idempotent | Safe to repeat |
| Lazy loading | Download only when needed |
| Race condition | A bug caused by two things happening at the same time |
| Shader | A small program that runs on the graphics card |
| Transaction | All changes succeed, or none do |
| View | A saved query that behaves like a table |
| Webhook | Another system calls us when something happens |
| WebGL | Browser technology for 3D graphics |

**Read next:** [README](../README.md) for setup and [owner checklist](owner-checklist.md) for launch.
