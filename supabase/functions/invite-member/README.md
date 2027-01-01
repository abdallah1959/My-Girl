# invite-member Edge Function

This function is the supported path for provisioning the two private Daftarna accounts. It never exposes the Supabase secret key to browser code.

## Security model

- The platform JWT gateway check is disabled only because the first administrator must be created before a member JWT exists. The function verifies all normal callers itself with Supabase Auth getUser().
- Normal invitations require a valid signed-in user whose membership role is admin in the private space.
- Initial bootstrap requires a high-entropy one-time secret in the x-daftarna-bootstrap-secret header. It is accepted only while the private space has zero members.
- The first invitation receives the admin role. The second receives member. The database trigger is the final concurrency-safe two-member limit.
- If the database membership or profile insert fails, the function attempts to delete the Auth user it just invited.
- Supabase injects its secret key into the Edge Function runtime. It is never returned to the browser.
- No credentials, email addresses, bootstrap secret, or service secret belong in Git.

## Auth access restrictions before deployment

In Supabase Dashboard → Authentication → Settings → General, verify **Allow new users to sign up** is OFF and **Allow anonymous sign-ins** is OFF before opening the invitation path. The sign-in-only application UI is not itself a signup restriction: the public publishable key can still be used by external clients if project Auth settings allow signups. Supabase documents that disabling new-user signups allows only existing users to sign in: https://supabase.com/docs/guides/auth/general-configuration.

This project has no accounts yet, and the connected project tools do not expose the current Auth general-settings values. Treat both toggles as unverified until checked in the Dashboard. Do not mark account provisioning ready based only on the membership cap: that cap limits space members, not Auth users.

## Required Edge Function configuration

Set these in Supabase Dashboard → Edge Functions → Secrets:

- DAFTARNA_BOOTSTRAP_SECRET: a long random one-time secret (at least 32 random bytes encoded as hex).
- DAFTARNA_AUTH_REDIRECT_URL: the exact deployed Daftarna URL where invitation links should return.
- DAFTARNA_ALLOWED_ORIGIN: the exact browser origin that will call the function, e.g. https://abdallah1959.github.io.

Supabase injects SUPABASE_URL, SUPABASE_PUBLISHABLE_KEYS, and SUPABASE_SECRET_KEYS into the Edge Function runtime. Do not create SUPABASE_* secrets manually.

After the first account is successfully invited, remove DAFTARNA_BOOTSTRAP_SECRET immediately. Subsequent invitations require the authenticated admin session and no bootstrap secret.

## Deployment

Deploy with platform JWT verification disabled only because the handler performs its own JWT verification for normal calls and the one-time bootstrap check:

    supabase functions deploy invite-member --no-verify-jwt

Before deploying, inspect the current Supabase CLI version and confirm it supports the injected publishable/secret key environment variables.

## Bootstrap the first account

Call the function from a trusted terminal only, never from the public browser. The function has to be deployed and the Dashboard secrets must be set first. Do not save the command with the real bootstrap value in a script or terminal transcript.

Example PowerShell outline:

    $bootstrap = Read-Host "Paste the one-time bootstrap secret" -AsSecureString
    $ptr = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($bootstrap)
    try {
      $secret = [Runtime.InteropServices.Marshal]::PtrToStringBSTR($ptr)
      $body = @{
        email = Read-Host "First account email"
        display_name = Read-Host "Display name"
      } | ConvertTo-Json

      Invoke-RestMethod -Method Post -Uri "https://YOUR_PROJECT_REF.supabase.co/functions/v1/invite-member" -Headers @{ apikey = "YOUR_PUBLISHABLE_KEY"; "x-daftarna-bootstrap-secret" = $secret } -ContentType "application/json" -Body $body
    }
    finally {
      [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($ptr)
      $secret = $null
      if ($bootstrap) { $bootstrap.Dispose() }
    }

Replace the project ref and publishable key locally. Never send the real bootstrap secret or account email into this chat or commit them.

## Invite the second account

After the first invited user accepts the email and sets a password, the invitation UI can call the same function using the logged-in administrator's Supabase session. No bootstrap header is sent. Only the current space admin can invite, and the database trigger rejects any third member.

## Local validation

Run the pure helper tests without project credentials or network access:

    deno test supabase/functions/invite-member/helpers_test.ts

The tests cover email normalization, display-name fallback and length limits, malformed payload rejection, exact bootstrap-secret comparison, and strict Bearer-token parsing. The function passes the request's access token explicitly to `auth.getUser(accessToken)` before checking the administrator membership. The function itself can be type-checked with:

    deno check supabase/functions/invite-member/index.ts

GitHub Actions runs both checks on Windows and Ubuntu for relevant branch pushes and pull requests.

## Important

- No invitation has been sent and no account has been created by adding this source file.
- Default Supabase email delivery limits and redirect settings must be checked before the first real invite.
- Test the function with a disposable test email and confirm third-user rejection before trusting the production invitation path.
