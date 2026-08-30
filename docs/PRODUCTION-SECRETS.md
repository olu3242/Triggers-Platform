# Production secrets and rotation

Never paste secret values into tickets, chat, logs, tracked files, Vite variables, or error responses. Configure Supabase consumers with `supabase secrets set` and Vercel browser configuration in the project environment UI/CLI.

- Rotate `SUPABASE_SERVICE_ROLE_KEY` in Supabase, update Edge secrets, redeploy affected functions, then invalidate the old key.
- Revoke and recreate `OPENAI_API_KEY`, update Supabase, and run a governed AI smoke check. A key exposed in editor/chat context must be treated as compromised.
- Rotate `RESEND_API_KEY`, update Supabase, and send a controlled delivery check from the verified `jointriggers.com` sending domain.
- Rotate `CRON_SECRET` and `WEBHOOK_SIGNING_SECRET` with an overlap window only when their consumers support dual-key verification; otherwise coordinate an atomic producer/consumer update.

Provider dashboard work not represented by `.env`: Supabase Auth URLs and OAuth provider credentials; Resend domain verification; Vercel custom domains; registrar DNS; GitHub environment protection and secrets.
