import { NextRequest, NextResponse } from 'next/server'
import { auth, currentUser } from '@clerk/nextjs/server'
import { createServiceClient } from '@/lib/supabase/service'
import type { ErrorResponse } from '@/types/api.types'

/**
 * POST /api/profile/sync
 *
 * Syncs the current Clerk user to Supabase profiles table
 * Called after sign-up or when user needs profile creation
 *
 * @returns The created/updated profile
 */
export async function POST(request: NextRequest) {
  try {
    // 1. Authenticate with Clerk
    const { userId: clerkUserId } = await auth()

    if (!clerkUserId) {
      return NextResponse.json<ErrorResponse>(
        {
          error: 'UNAUTHORIZED',
          message: 'Authentication required',
        },
        { status: 401 }
      )
    }

    // 2. Get full user details from Clerk
    const user = await currentUser()

    if (!user) {
      return NextResponse.json<ErrorResponse>(
        {
          error: 'USER_NOT_FOUND',
          message: 'Clerk user not found',
        },
        { status: 404 }
      )
    }

    // Use service role client to bypass RLS for profile creation
    const supabase = createServiceClient()

    // 3. Check if profile already exists
    const { data: existingProfile } = await supabase
      .from('profiles')
      .select('*')
      .eq('clerk_user_id', clerkUserId)
      .single()

    if (existingProfile) {
      // Profile exists, update it
      const { data: updatedProfile, error: updateError } = await supabase
        .from('profiles')
        .update({
          username: user.username || user.id,
          display_name: user.fullName || user.firstName || user.username || 'User',
          avatar_url: user.imageUrl,
          updated_at: new Date().toISOString(),
        })
        .eq('clerk_user_id', clerkUserId)
        .select()
        .single()

      if (updateError) {
        return NextResponse.json<ErrorResponse>(
          {
            error: 'UPDATE_FAILED',
            message: 'Failed to update profile',
            details: updateError.message,
          },
          { status: 500 }
        )
      }

      return NextResponse.json({ profile: updatedProfile }, { status: 200 })
    }

    // 4. Create new profile
    const { data: newProfile, error: insertError } = await supabase
      .from('profiles')
      .insert({
        clerk_user_id: clerkUserId,
        username: user.username || user.id,
        display_name: user.fullName || user.firstName || user.username || 'User',
        avatar_url: user.imageUrl,
      })
      .select()
      .single()

    if (insertError) {
      return NextResponse.json<ErrorResponse>(
        {
          error: 'INSERT_FAILED',
          message: 'Failed to create profile',
          details: insertError.message,
        },
        { status: 500 }
      )
    }

    return NextResponse.json({ profile: newProfile }, { status: 201 })
  } catch (error) {
    console.error('Error in /api/profile/sync:', error)
    return NextResponse.json<ErrorResponse>(
      {
        error: 'INTERNAL_ERROR',
        message: 'Failed to sync profile',
        details: error instanceof Error ? error.message : String(error),
      },
      { status: 500 }
    )
  }
}
