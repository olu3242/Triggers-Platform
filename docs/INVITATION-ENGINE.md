# Invitation Engine

Trigger owners call `create_growth_invitation`. The command permits only `member` or `contributor`, binds the invitation to `squad_membership`, recipient email/account, expiry, and use limit. It returns 256 bits of random token material once; only a SHA-256 hash is stored in `invites`.

Recipients explicitly accept through `redeem_growth_invitation`. Validation uses `auth.uid()` and the authenticated email, returns the same safe error for unavailable tokens, and inserts at most one `(trigger_id, user_id)` membership. Revocation is owner-only. Tokens never appear in events, analytics, or audit metadata.
