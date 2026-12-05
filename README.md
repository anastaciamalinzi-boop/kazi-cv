# Pata Kazi: AI CV generator for Tanzanian job seekers

*Pata kazi nzuri, kwa kutumia CV sahihi.*

Customers upload or type their CV, choose a target industry/company, pay by mobile money,
and get a polished CV + cover letter (Kiswahili, English or both) to download as PDF or Word.

| Product | Price |
|---|---|
| Kiswahili CV | TZS 10,000 |
| English CV | TZS 20,000 |
| Both languages (2 CVs) | TZS 15,000 |
| 10-CV package (10 targets, any language choice) | TZS 50,000 |

Prices live in `src/lib/pricing.ts`. All website text (both languages) lives in `src/lib/i18n.ts`.
The instructions Claude follows when writing CVs live in `src/lib/generate.ts`.

## How the pieces fit together

- **Website**: Next.js (this folder). Home page: `src/app/page.tsx`. Builder: `src/app/tengeneza/Builder.tsx`.
- **Claude**: writes each CV (`src/lib/generate.ts`).
- **ClickPesa**: sends the M-Pesa / Mixx by Yas / Airtel Money / HaloPesa payment prompt (`src/lib/clickpesa.ts`).
- **Upstash Redis**: a small database that remembers orders and finished CVs for 30 days (`src/lib/store.ts`).
- **Vercel**: hosts the website online.

## Accounts you need

1. **Anthropic (Claude)**: console.anthropic.com → add credit → create API key.
2. **GitHub**: github.com (free) stores the code.
3. **Vercel**: vercel.com (free, sign in with GitHub) puts the site online.
4. **ClickPesa**: clickpesa.com → business account. Needs business documents, takes a few days.
   In the dashboard create an *Application* to get a **Client ID** and **API key**.
   Leave "checksum" turned off for this application.

## Going live (summary)

1. Put the code on GitHub.
2. In Vercel: **Add New → Project → import the GitHub repo → Deploy**.
3. In Vercel project: **Storage → Create → Upstash (Redis) → connect** (adds the database settings automatically).
4. In Vercel project: **Settings → Environment Variables** → add `ANTHROPIC_API_KEY`, `CLICKPESA_CLIENT_ID`, `CLICKPESA_API_KEY` (see `.env.example`).
5. **Deployments → ⋯ → Redeploy** so the new settings take effect.

## Running it on your own computer (optional)

Install Node.js (nodejs.org, LTS), then in this folder:

```bash
npm install
```

```bash
npm run dev
```

Open http://localhost:3000. Without ClickPesa keys it runs in **demo mode** (payments are simulated).
To make real CVs locally, create a file named `.env.local` with `ANTHROPIC_API_KEY=your-key`.

## Job listings

The home page and `/kazi` show recent job adverts collected from the public RSS feeds of
JobWebTanzania and AjiraYako (both allow automated access in their robots.txt). Claude sorts each
new advert by industry and region (`src/lib/jobs.ts`); only new adverts are processed, so the cost
stays small. Listings refresh at most every 6 hours, triggered by visitors, and old or expired
adverts are removed after 45 days. Every listing links back to the original advert.
To add or remove a source, edit `SOURCES` in `src/lib/jobs.ts`, and check that site's robots.txt and terms first.

## Payments (Snippe)

Set `SNIPPE_API_KEY` and `SNIPPE_WEBHOOK_SECRET` in Vercel. Snippe is then used automatically
(`src/lib/payments.ts`); ClickPesa remains as an alternative if only its keys are set.

## Partners (affiliates)

Partners are listed in `src/lib/affiliates-config.ts` (e.g. Hamasika TV, 50%). Each gets a short link
(`/hamasika`) that tags visitors for 30 days; paid orders from tagged visitors earn the partner's commission.
Set `ADMIN_SECRET` in Vercel, then open `/admin?key=<ADMIN_SECRET>` to see all partners, their links and
sales per month, plus a private report link to give each partner.
