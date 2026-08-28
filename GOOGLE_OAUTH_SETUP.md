# Google OAuth Setup Guide

## Quick Setup Steps

### 1. Configure Google Cloud Console

1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Create a new project or select existing project
3. Navigate to **APIs & Services** → **Credentials**
4. Click **Create Credentials** → **OAuth 2.0 Client ID**
5. Configure OAuth consent screen if prompted:
   - User Type: External
   - App name: TRIGGERS
   - User support email: your email
   - Developer contact: your email
6. Create OAuth Client ID:
   - Application type: **Web application**
   - Name: TRIGGERS Web App
   - Authorized JavaScript origins:
     - `http://localhost:5173` (for local dev)
     - `https://your-domain.com` (for production)
   - Authorized redirect URIs:
     - `https://[YOUR-PROJECT-REF].supabase.co/auth/v1/callback`
7. Copy the **Client ID** and **Client Secret**

### 2. Configure Supabase

1. Open your Supabase project dashboard
2. Navigate to **Authentication** → **Providers**
3. Find **Google** in the provider list
4. Toggle it to **Enabled**
5. Paste your **Client ID** (from Google Console)
6. Paste your **Client Secret** (from Google Console)
7. Click **Save**

### 3. Verify Redirect URL

Make sure the redirect URL in Google Console matches exactly:
```
https://[YOUR-PROJECT-REF].supabase.co/auth/v1/callback
```

You can find your project ref in your Supabase project URL.

### 4. Test the Integration

1. Go to your login page
2. Click "Sign in with Google"
3. Authorize with Google
4. Should redirect back to your app
5. Legal acceptance modal should appear for new users

## Local Development

For local testing:
1. Add `http://localhost:5173` to authorized origins in Google Console
2. Add `https://[YOUR-PROJECT-REF].supabase.co/auth/v1/callback` to redirect URIs
3. The OAuth flow will redirect to Supabase, then back to your local app

## Troubleshooting

### Error: redirect_uri_mismatch
- Check that redirect URI in Google Console exactly matches Supabase callback URL
- No trailing slashes
- HTTPS required for production

### Error: invalid_client
- Verify Client ID and Secret are correct in Supabase
- Make sure OAuth consent screen is configured
- Check that OAuth client is enabled in Google Console

### OAuth flow completes but user not logged in
- Check browser console for errors
- Verify `/auth/callback` route is configured in your app
- Check Supabase logs for auth errors

### Legal modal not appearing for OAuth users
- Verify user doesn't already have acceptance records in database
- Check `useLegalAcceptance` hook is working correctly
- Ensure `hasAccepted` is being checked in App.tsx

## Security Best Practices

1. **Never commit** OAuth credentials to version control
2. **Use environment variables** for Client ID/Secret in production
3. **Rotate secrets** if compromised
4. **Monitor OAuth usage** in Google Console
5. **Limit scopes** to only what's needed (email, profile)

## Additional OAuth Providers

The same pattern can be extended to other providers:

### GitHub OAuth
- Similar setup in Supabase dashboard
- Add GitHub OAuth app in GitHub settings
- Update Login/Signup components with GitHub button

### Microsoft/Azure AD
- Configure in Azure AD
- Add Microsoft provider in Supabase
- Add Microsoft button to auth components

### Apple Sign In
- Configure Apple Sign In
- Add Apple provider in Supabase
- Add Apple button to auth components

All providers will use the same legal acceptance enforcement system automatically.
