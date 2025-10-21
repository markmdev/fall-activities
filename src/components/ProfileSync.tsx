'use client'

import { useEffect, useState } from 'react'
import { useUser } from '@clerk/nextjs'
import { useProfile } from '@/hooks'

/**
 * ProfileSync Component
 *
 * Automatically syncs Clerk user to Supabase profile when user signs in.
 * This is a fallback for when webhooks are not set up.
 *
 * How it works:
 * 1. Checks if user is signed in (Clerk)
 * 2. Checks if user has a Supabase profile
 * 3. If signed in but no profile, calls /api/profile/sync
 * 4. Invisible component (returns null)
 *
 * Note: Once webhooks are set up, this becomes redundant but harmless.
 */
export function ProfileSync() {
  const { isSignedIn, isLoaded: clerkLoaded } = useUser()
  const { profile, loading: profileLoading, syncProfile } = useProfile()
  const [syncing, setSyncing] = useState(false)
  const [syncAttempted, setSyncAttempted] = useState(false)

  useEffect(() => {
    // Wait for Clerk to load
    if (!clerkLoaded) return

    // Only sync if:
    // 1. User is signed in
    // 2. Profile is not loading
    // 3. No profile exists
    // 4. We haven't already attempted sync
    // 5. Not currently syncing
    if (isSignedIn && !profileLoading && !profile && !syncAttempted && !syncing) {
      setSyncing(true)

      syncProfile()
        .then(() => {
          console.log('✅ Profile synced successfully')
        })
        .catch((error) => {
          console.error('❌ Failed to sync profile:', error)
          // Don't retry on error - user can refresh page if needed
        })
        .finally(() => {
          setSyncing(false)
          setSyncAttempted(true)
        })
    }
  }, [clerkLoaded, isSignedIn, profileLoading, profile, syncAttempted, syncing, syncProfile])

  // Invisible component
  return null
}
