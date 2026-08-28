# Legal Acceptance Enforcement System

## Overview

This document describes the comprehensive legal acceptance enforcement system that ensures **all users**, regardless of authentication method (email/password or Google OAuth), must explicitly accept the platform's legal policies before accessing any features.

## Key Features

### 1. Universal Enforcement
- **Email/Password Users**: Must accept terms during signup OR on first login if missing
- **Google OAuth Users**: Must accept terms immediately after OAuth authentication
- **Existing Users**: Will be prompted to accept terms if they haven't already
- **Blocking Modal**: Users cannot dismiss the legal acceptance modal without accepting or signing out

### 2. Required Policies

All users must accept the following policies:

1. **Terms of Service** (`terms_of_service`)
2. **Community Guidelines** (`community_guidelines`)
3. **Non-Violence Disclosure** (`non_violence_disclosure`)
4. **Warranty Disclaimer** (`warranty_disclaimer`)
5. **Lawful Use Only** (`lawful_use_only`)

### 3. Authentication Provider Support

#### Email/Password Authentication
- **Signup Flow**: Checkboxes on signup form (existing behavior maintained)
- **Login Flow**: Post-authentication check, shows modal if acceptance missing
- Records acceptance with `auth_provider: 'email'`

#### Google OAuth Authentication
- **Sign In Button**: Available on both Login and Signup pages
- **Signup Flow**: Must check policy boxes before clicking "Sign up with Google"
- **Post-Auth Check**: Legal acceptance modal appears if policies not yet recorded
- Records acceptance with `auth_provider: 'google'`
- **Callback Handling**: `/auth/callback` route processes OAuth redirects

## Technical Implementation

### Database Layer

#### Tables Used
- `legal_policy_acknowledgements`: Stores individual policy acceptances
  - Indexed on `user_id` for fast lookups
  - Composite index on `(user_id, policy_key, accepted)`

#### Helper Functions
- `check_user_legal_acceptance(user_id, required_policies[])`: Returns boolean if all accepted
- `get_missing_policies(user_id, required_policies[])`: Returns array of missing policies

### Frontend Components

#### Hook: `useLegalAcceptance`
Located: `src/hooks/useLegalAcceptance.ts`

```typescript
const { hasAccepted, loading, recordAcceptance, checkLegalAcceptance } = useLegalAcceptance(userId);
```

- Automatically checks user's acceptance status
- Returns `null` when no user, `true`/`false` based on acceptance
- Provides methods to re-check and trigger acceptance recording

#### Component: `LegalAcceptanceModal`
Located: `src/components/legal/LegalAcceptanceModal.tsx`

- **Blocking UI**: Cannot be dismissed without accepting or signing out
- **Context Aware**: Records different contexts (signup, post-authentication, etc.)
- **Provider Tracking**: Records which auth provider was used
- **All-or-Nothing**: Users must accept ALL policies to proceed

#### Updated Components

**AuthContext** (`src/contexts/AuthContext.tsx`)
- Added `signInWithGoogle()` method for OAuth
- Integrated with Supabase OAuth provider

**App.tsx** (`src/App.tsx`)
- Post-authentication legal check for all users
- Shows blocking modal if acceptance missing
- Forces sign out if user closes modal without accepting

**Login** (`src/components/Auth/Login.tsx`)
- Google sign-in button added
- Styled with official Google branding

**Signup** (`src/components/Auth/Signup.tsx`)
- Google sign-up button added
- Requires policy checkboxes before Google OAuth
- Clear messaging about policy acceptance

**AuthCallback** (`src/pages/AuthCallback.tsx`)
- Handles OAuth redirect from Google
- Shows loading state while processing
- Redirects to home or login based on auth status

### Edge Function

**record-legal-acceptance** (`supabase/functions/record-legal-acceptance/index.ts`)

Enhanced to accept `metadata` field:
- Records auth provider (email, google, etc.)
- Records user agent
- Records IP address (if available)
- Maintains full audit trail

## User Flows

### New Email/Password Signup
1. User fills out signup form
2. User checks all required policy boxes
3. User submits form
4. Account created with policies recorded
5. User gains access to platform

### Email/Password Login (Existing User Without Acceptance)
1. User enters credentials and signs in
2. System detects missing legal acceptance
3. Legal acceptance modal appears (blocking)
4. User must accept all policies or sign out
5. Once accepted, user gains access

### Google OAuth Signup (New User)
1. User clicks "Sign up with Google" (requires policy checkboxes)
2. Redirects to Google OAuth
3. User authorizes with Google
4. Returns to `/auth/callback`
5. Legal acceptance modal appears (blocking)
6. User accepts all policies
7. User gains access to platform

### Google OAuth Login (Existing User)
1. User clicks "Sign in with Google"
2. Redirects to Google OAuth
3. User authorizes with Google
4. Returns to `/auth/callback`
5. If acceptance missing: Legal modal appears
6. If acceptance exists: Direct access granted

## Security Considerations

### Row Level Security (RLS)
- All legal acceptance tables have RLS enabled
- Users can only read their own acceptance records
- Admins can view all acceptance records

### Audit Trail
Every acceptance includes:
- User ID
- Policy key and version
- Timestamp (accepted_at)
- Acceptance source (ui, api, etc.)
- Acceptance context (signup, post-authentication, etc.)
- Metadata (auth provider, user agent, IP)

### Cannot Be Bypassed
- Frontend enforces blocking modal
- Backend edge function requires authentication
- Database RLS prevents unauthorized access
- No access to Dashboard without acceptance

## Configuration

### Supabase Auth Settings

To enable Google OAuth, configure in Supabase Dashboard:
1. Go to Authentication → Providers
2. Enable Google provider
3. Add OAuth credentials from Google Cloud Console
4. Set redirect URL: `https://your-project.supabase.co/auth/v1/callback`

### Environment Variables

Required in `.env`:
- `VITE_SUPABASE_URL`: Your Supabase project URL
- `VITE_SUPABASE_ANON_KEY`: Your Supabase anon key

## Testing Checklist

### Email/Password Tests
- [ ] New signup requires all checkboxes
- [ ] Login without acceptance shows modal
- [ ] Modal cannot be dismissed without accepting
- [ ] Closing modal signs user out
- [ ] Acceptance is recorded in database
- [ ] Accepted users can access platform

### Google OAuth Tests
- [ ] Signup requires policy checkboxes first
- [ ] Google button redirects to OAuth
- [ ] Callback page handles redirect
- [ ] New users see legal modal
- [ ] Existing users with acceptance get direct access
- [ ] Acceptance recorded with correct provider

### Edge Cases
- [ ] User refreshes during OAuth flow
- [ ] User closes browser during OAuth
- [ ] Network error during acceptance recording
- [ ] Multiple tabs/sessions
- [ ] User changes email after signup

## Monitoring

### Key Metrics to Track
- Legal acceptance rate
- Time to accept after signup
- Auth provider distribution
- Users blocked by legal gate
- Failed acceptance attempts

### Database Queries

Check acceptance status:
```sql
SELECT
  u.email,
  COUNT(DISTINCT lpa.policy_key) as policies_accepted,
  MAX(lpa.accepted_at) as last_acceptance
FROM auth.users u
LEFT JOIN legal_policy_acknowledgements lpa ON lpa.user_id = u.id
GROUP BY u.id, u.email;
```

Check acceptance by provider:
```sql
SELECT
  lpa.metadata->>'auth_provider' as provider,
  COUNT(DISTINCT lpa.user_id) as users,
  COUNT(*) as total_acceptances
FROM legal_policy_acknowledgements lpa
GROUP BY lpa.metadata->>'auth_provider';
```

## Maintenance

### Adding New Policies
1. Add policy key to `REQUIRED_POLICY_KEYS` in `useLegalAcceptance.ts`
2. Add policy to `REQUIRED_POLICIES` in `LegalAcceptanceModal.tsx`
3. Deploy updated code
4. All users will be prompted to accept new policy on next login

### Updating Policy Versions
1. Update version in `LegalAcceptanceModal.tsx`
2. Optionally force re-acceptance by clearing old records
3. Users will see modal on next login if version changed

## Support

### Common Issues

**Q: User accepted policies but still sees modal**
A: Check database for acceptance records. May need to clear cache/localStorage.

**Q: Google OAuth not working**
A: Verify Supabase Auth provider is configured correctly and credentials are valid.

**Q: Modal appears every time**
A: Check if edge function is recording acceptances correctly. Verify network calls.

**Q: User can't complete OAuth flow**
A: Check redirect URLs match in Google Console and Supabase settings.
