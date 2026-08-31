# Growth Integrity

Growth commands apply deterministic outcomes: `allow`, `rate_limit`, `review`, or `block`. Each decision records a stable rule ID, reason code, correlation ID, actor, target, and minimal metadata in `growth_integrity_events`.

Initial rules block self-referral and invitation recipient mismatch, reject unauthorized roles and invalid purposes, and cap community-signal commands at 30 per actor per hour. The model intentionally avoids device fingerprinting and invasive tracking. Admins can inspect decisions; ordinary users cannot enumerate them or secret tokens.
