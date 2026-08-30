# Triggers domain architecture

## Canonical ownership

| Surface | Canonical host | Responsibility | Indexing |
|---|---|---|---|
| Public | `jointriggers.com` | Brand, movement, public content | Allowed |
| Product | `app.triggersplatform.com` | Authentication, dashboard, workflows, admin | No index |
| API | `api.triggersplatform.com` | Governed partner API boundary | **PARTIAL — no public gateway deployed** |
| Developer | `jointriggers.io` | Technical ecosystem and truthful capability docs | Allowed |

The public and product sites are separate registrable-domain session boundaries. They navigate explicitly and never share cookies. Authentication intent is a fixed allowlist, not an arbitrary return URL.

## Current Vercel state (2026-08-30)

The repository is linked to `eduradiusllc/triggers-platform`. Production is `triggers-platform.vercel.app`; preview deployments use unique Vercel hostnames. The account does not currently contain any of the three target domains, and Vercel currently contains only the two Supabase browser variables. No custom-domain or DNS mutation was performed.

Before production promotion, add the domains to the project/provider and follow the exact verification records Vercel reports. Do not change registrar nameservers unless domain ownership explicitly chooses Vercel DNS. Assign the frontend surfaces to this host-aware project; do not assign `api.triggersplatform.com` until a real gateway exists.

## Authentication dashboard contract

- Supabase Site URL: `https://app.triggersplatform.com`
- Production callback: `https://app.triggersplatform.com/auth/callback`
- Password recovery: `https://app.triggersplatform.com/reset-password`
- Development callback: `http://localhost:5173/auth/callback`
- Add only explicit preview callbacks needed for certification.
- Google OAuth credentials remain `PROVIDER_DASHBOARD_ONLY` because Supabase owns the provider exchange.

## API inventory

The existing Supabase Edge Functions are implementation infrastructure, not a stable public v1 contract. Authenticated product operations are `INTERNAL` or `RESTRICTED`; admin/service-role workers are `ADMIN_ONLY`; the custom API gateway is `PARTIAL`; proposed `/v1/*` groups are `PLANNED`. Developer pages must retain these labels until gateway authentication, idempotency, rate limiting, versioning, and support guarantees are implemented.

## CORS review

The shared CORS policy allowlists the three canonical browser origins and localhost development. It has been applied to the privileged Workflow OS runtime and email provider boundary. A legacy inventory still contains wildcard policies and must be classified/migrated endpoint by endpoint before production readiness; wildcard removal must not be claimed complete.
