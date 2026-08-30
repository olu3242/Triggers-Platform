# Production environment contract

Configuration is classified by consumer. Browser values are visible by design; Supabase secrets never enter Vite; hosted E2E credentials exist only in the GitHub `e2e` environment.

| Variables | Consumer | Location | Required |
|---|---|---|---|
| `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` | Vite browser | Vercel | Yes |
| `VITE_PUBLIC_SITE_URL`, `VITE_APP_URL`, `VITE_DEVELOPER_URL`, `VITE_API_URL` | Vite domain contract | Vercel | Yes |
| `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY` | Edge Functions | Supabase secrets | Yes |
| `OPENAI_API_KEY` | AI Edge Functions | Supabase secrets | Yes when AI enabled |
| `RESEND_API_KEY`, `EMAIL_FROM`, `EMAIL_REPLY_TO` | email Edge Function | Supabase secrets | Yes; reply-to optional |
| `PUBLIC_SITE_URL`, `APP_URL`, `DEVELOPER_URL`, `TRIGGERS_API_URL` | server-generated links | Supabase secrets | Yes |
| `CRON_SECRET`, `WEBHOOK_SIGNING_SECRET` | protected runtime/integrations | Supabase secrets | Only when consumed |
| `E2E_*` | hosted Playwright | GitHub `e2e` environment | Hosted certification only |

`npm run env:check` checks the declared contract without requiring production secrets in PR CI. Context commands validate actual local/process configuration. `npm run secret:scan` checks tracked env files and prohibited frontend secret access without printing values.

The Agentic runtime currently uses the Vercel AI Gateway credential convention (`AI_GATEWAY_API_KEY` or `VERCEL_OIDC_TOKEN`) and `AGENT_AI_MODEL`. Proposed generic AI tuning values are intentionally omitted because they are not consistently consumed. Existing OpenAI-based Edge Functions still consume `OPENAI_API_KEY` directly on the server.

The API custom domain is `PARTIAL`; `VITE_API_URL` is a canonical boundary and must not be interpreted as proof that public endpoints exist.
