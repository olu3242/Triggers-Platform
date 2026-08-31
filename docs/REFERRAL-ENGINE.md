# Referral Engine

Referral URLs use `https://jointriggers.com/join?ref=TRG-…`. `/join` transfers the opaque code to the product signup URL; the browser retains one last-touch code for at most 30 days. After authentication, `attribute_referral` validates the active code, rejects self-referrals, and permits one attribution per referred account.

Qualification requires a confirmed account and its first valid submitted idea. The database creates one `referral_reward_entitlements` row and one 50-token ledger entry, idempotently. Durable events are `referral.attributed` and `referral.qualified`.
