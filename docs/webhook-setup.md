# Clerk Webhook Setup Guide

This guide will help you configure Clerk webhooks to automatically sync user profiles with Supabase when users sign up.

---

## Why Use Webhooks?

Webhooks allow your app to:
- **Auto-create profiles** when users sign up (no manual sync needed)
- **Keep profiles updated** when users change their Clerk data
- **Handle user deletion** gracefully

Without webhooks, you'd need to manually call `/api/profile/sync` after every sign-up, which is error-prone.

---

## Setup Steps

### 1. Get Your Webhook Secret

1. Go to [Clerk Dashboard](https://dashboard.clerk.com)
2. Select your application
3. Navigate to **Webhooks** in the sidebar
4. Click **Add Endpoint**
5. For **Endpoint URL**, enter:
   ```
   https://your-domain.com/api/webhooks/clerk
   ```
   - For local development: `http://localhost:3000/api/webhooks/clerk`
   - For production: `https://your-production-url.com/api/webhooks/clerk`

6. Subscribe to these events:
   - ✅ `user.created`
   - ✅ `user.updated`
   - ✅ `user.deleted` (optional)

7. Click **Create**
8. Copy the **Signing Secret** (starts with `whsec_...`)

### 2. Add Secret to Environment Variables

Add the signing secret to your `.env.local`:

```bash
CLERK_WEBHOOK_SECRET=whsec_your_signing_secret_here
```

**Important**: Never commit this secret to version control!

### 3. Verify It Works

1. **Test locally** (requires exposing localhost):
   ```bash
   # Install ngrok or use Clerk's test feature
   ngrok http 3000
   ```
   Update your Clerk webhook URL to the ngrok URL.

2. **Create a new user** in your app (sign up)

3. **Check the console logs**:
   ```
   ✅ Created new profile for user: user_abc123
   ```

4. **Verify in Supabase**:
   - Open your Supabase dashboard
   - Go to Table Editor → `profiles`
   - You should see the new user profile

### 4. Deploy to Production

When deploying:
1. Add `CLERK_WEBHOOK_SECRET` to your production environment variables
2. Update the webhook endpoint URL in Clerk Dashboard to your production URL
3. Test by creating a new account in production

---

## How It Works

When a user signs up in Clerk, the webhook:

1. **Receives the event** (`user.created`)
2. **Verifies the signature** (using Svix)
3. **Creates a Supabase profile**:
   ```typescript
   {
     clerk_user_id: user.id,
     username: user.username || user.id.slice(0, 12),
     display_name: user.firstName + ' ' + user.lastName,
     avatar_url: user.imageUrl
   }
   ```
4. **Returns 200 OK** to Clerk

---

## Troubleshooting

### Webhook not firing?
- Check that events are subscribed in Clerk Dashboard
- Verify the endpoint URL is correct
- Check your server logs for errors

### "Invalid signature" error?
- Ensure `CLERK_WEBHOOK_SECRET` matches the signing secret in Clerk Dashboard
- Check for extra whitespace in the secret

### Profile not created?
- Check Supabase logs (Settings → Logs → Postgres Logs)
- Verify RLS policies allow inserts on `profiles` table
- Check console logs: look for error messages

### Duplicate profile error?
- The webhook handler automatically handles this by updating the existing profile
- Look for: `✅ Updated existing profile for user: user_abc123`

---

## Events Handled

| Event | Action |
|-------|--------|
| `user.created` | Create new profile in Supabase |
| `user.updated` | Update existing profile (username, display_name, avatar) |
| `user.deleted` | Log deletion (manual cleanup may be needed) |

---

## Security Notes

- ✅ All webhooks are **signature-verified** using Svix
- ✅ Invalid signatures return `400 Bad Request`
- ✅ Webhook secret is **server-side only** (never exposed to client)
- ⚠️ For `user.deleted`, consider soft-delete rather than hard-delete to preserve data integrity

---

## Next Steps

Once webhooks are set up:
1. Users are automatically synced on sign-up
2. You can remove manual `/api/profile/sync` calls
3. Focus on building your app features!
