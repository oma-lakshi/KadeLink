# KadeLink
1. `npm install`
2. Supabase: run schema.sql then migration2.sql; enable Google sign-in and Auth > MFA (TOTP); add your site URLs to redirects.
3. Copy .env.example to .env (VITE_ lines) and .dev.vars (the rest).
4. `npm run build` then `npx wrangler pages dev dist` (runs the photo reader too).
5. Cloudflare Pages: build `npm run build`, output `dist`, add all variables.
