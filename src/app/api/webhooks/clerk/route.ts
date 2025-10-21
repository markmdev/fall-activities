import { Webhook } from 'svix'
import { headers } from 'next/headers'
import { WebhookEvent } from '@clerk/nextjs/server'
import { createServiceClient } from '@/lib/supabase/service'

/**
 * Clerk Webhook Handler
 *
 * Listens for Clerk events and syncs user data to Supabase.
 * Primary use: Auto-create profile when user signs up.
 *
 * Setup:
 * 1. Add CLERK_WEBHOOK_SECRET to .env.local
 * 2. Configure endpoint in Clerk Dashboard: https://dashboard.clerk.com
 * 3. Subscribe to: user.created, user.updated, user.deleted
 */

export async function POST(req: Request) {
  const WEBHOOK_SECRET = process.env.CLERK_WEBHOOK_SECRET

  if (!WEBHOOK_SECRET) {
    console.error('Missing CLERK_WEBHOOK_SECRET')
    return Response.json(
      { error: 'Webhook secret not configured' },
      { status: 500 }
    )
  }

  // Get headers for webhook verification
  const headerPayload = await headers()
  const svix_id = headerPayload.get('svix-id')
  const svix_timestamp = headerPayload.get('svix-timestamp')
  const svix_signature = headerPayload.get('svix-signature')

  if (!svix_id || !svix_timestamp || !svix_signature) {
    return Response.json(
      { error: 'Missing svix headers' },
      { status: 400 }
    )
  }

  // Get raw body
  const payload = await req.json()
  const body = JSON.stringify(payload)

  // Verify webhook signature
  const wh = new Webhook(WEBHOOK_SECRET)
  let evt: WebhookEvent

  try {
    evt = wh.verify(body, {
      'svix-id': svix_id,
      'svix-timestamp': svix_timestamp,
      'svix-signature': svix_signature,
    }) as WebhookEvent
  } catch (err) {
    console.error('Webhook verification failed:', err)
    return Response.json(
      { error: 'Invalid signature' },
      { status: 400 }
    )
  }

  // Handle different event types
  const eventType = evt.type
  // Use service role client to bypass RLS for system operations
  const supabase = createServiceClient()

  try {
    switch (eventType) {
      case 'user.created': {
        const { id, username, first_name, last_name, image_url, email_addresses } = evt.data

        // Create display name from available data
        const displayName = [first_name, last_name].filter(Boolean).join(' ') ||
          username ||
          email_addresses[0]?.email_address.split('@')[0] ||
          'User'

        // Create Supabase profile
        const { data: profile, error } = await supabase
          .from('profiles')
          .insert({
            clerk_user_id: id,
            username: username || id.slice(0, 12),
            display_name: displayName,
            avatar_url: image_url || null,
          })
          .select()
          .single()

        if (error) {
          // If profile already exists, update it
          if (error.code === '23505') {
            const { error: updateError } = await supabase
              .from('profiles')
              .update({
                username: username || id.slice(0, 12),
                display_name: displayName,
                avatar_url: image_url || null,
              })
              .eq('clerk_user_id', id)

            if (updateError) {
              console.error('Failed to update existing profile:', updateError)
              return Response.json(
                { error: 'Failed to update profile' },
                { status: 500 }
              )
            }

            console.log(`✅ Updated existing profile for user: ${id}`)
          } else {
            console.error('Failed to create profile:', error)
            return Response.json(
              { error: 'Failed to create profile' },
              { status: 500 }
            )
          }
        } else {
          console.log(`✅ Created new profile for user: ${id}`)
        }

        break
      }

      case 'user.updated': {
        const { id, username, first_name, last_name, image_url, email_addresses } = evt.data

        const displayName = [first_name, last_name].filter(Boolean).join(' ') ||
          username ||
          email_addresses[0]?.email_address.split('@')[0] ||
          'User'

        // Update Supabase profile
        const { error } = await supabase
          .from('profiles')
          .update({
            username: username || id.slice(0, 12),
            display_name: displayName,
            avatar_url: image_url || null,
          })
          .eq('clerk_user_id', id)

        if (error) {
          console.error('Failed to update profile:', error)
          return Response.json(
            { error: 'Failed to update profile' },
            { status: 500 }
          )
        }

        console.log(`✅ Updated profile for user: ${id}`)
        break
      }

      case 'user.deleted': {
        const { id } = evt.data

        // Soft delete: You might want to keep the profile but mark as deleted
        // Or hard delete: Remove the profile completely
        // For now, we'll keep it simple and just log it
        // In production, you'd want to handle cleanup of user data (images, comments, etc.)

        console.log(`⚠️ User deleted: ${id}. Manual cleanup may be required.`)
        break
      }

      default:
        console.log(`Unhandled event type: ${eventType}`)
    }

    return Response.json({ received: true }, { status: 200 })
  } catch (error) {
    console.error('Webhook handler error:', error)
    return Response.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}
