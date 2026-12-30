# KadeLink
**Problem:** small Sri Lankan shops take orders by phone and paper, and have no website in their customers' language.
**Solution:** describe the shop or photograph its price list. AI builds a Sinhala, Tamil and English shop page with a QR code, WhatsApp orders and an owner dashboard.
**Built with:** React, Vite, Cloudflare Pages Functions, Supabase (Postgres, row level security, Google sign-in, MFA), Gemini with a Groq backup.
**Decisions:** prices come from the database, not the browser. AI output is clamped. Busy models are retried and replaced, and each step streams to the build page.

## Setup
1. `npm install`
2. Supabase: run schema.sql then migration2.sql, migration3_security.sql migration4.sql, migration5.sql, migration6.sql, migration7.sql, migration9.sql, migration10.sql, migration11.sql and migration12.sql, in that order; enable Google sign-in and Auth > MFA (TOTP); add your site URLs to redirects.
3. Copy .env.example to .env (VITE_ lines) and .dev.vars (the rest).
4. `npm run build` then `npx wrangler pages dev dist` (runs the photo reader too).
5. Background builds: in `jobs/`, run `npx wrangler deploy`, then `npx wrangler secret put` for SUPABASE_URL, SUPABASE_KEY, GEMINI_API_KEY and GROQ_API_KEY. In Pages > Settings > Bindings add a Durable Object named JOBS (worker kadelink-jobs, class Job), then redeploy. Run migration13.sql, migration14.sql and migration15.sql too (15 only after deploying).
   Locally: `npx wrangler dev -c jobs/wrangler.toml`, and add `--do JOBS=Job@kadelink-jobs` to the pages dev command.
6. Cloudflare Pages: build `npm run build`, output `dist`, add all variables.

## AI use
- In the product: Google Gemini (Groq as backup) reads menus and designs shop pages.
- In development: Claude was used to write and review code.

## Prior work
TODO before submitting: say what existed before 19 December 2026, or "none".

## Credits
Photos from Unsplash: Jakob Owens, Thilina Alagiyawanna, Vadim Sherbakov, Sean Pollock, Microsoft 365. Brand icons: Simple Icons.
