import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@clerk/nextjs/server'
import { createServiceClient } from '@/lib/supabase/service'
import type { ErrorResponse } from '@/types/api.types'

/**
 * POST /api/friends/accept
 *
 * Accept a pending friend request
 *
 * Request body:
 * - friendshipId: string (friendship record ID)
 *
 * @returns Updated friendship record
 */
export async function POST(request: NextRequest) {
  try {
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

    // Use service role client to bypass RLS for friendship operations
    const supabase = createServiceClient()

    // Get current user's profile
    const { data: profile, error: profileError } = await supabase
      .from('profiles')
      .select('id')
      .eq('clerk_user_id', clerkUserId)
      .single()

    if (profileError || !profile) {
      return NextResponse.json<ErrorResponse>(
        {
          error: 'PROFILE_NOT_FOUND',
          message: 'Profile not found',
          details: profileError?.message,
        },
        { status: 404 }
      )
    }

    // Parse request body
    const body = await request.json()
    const { friendshipId } = body

    if (!friendshipId) {
      return NextResponse.json<ErrorResponse>(
        {
          error: 'INVALID_REQUEST',
          message: 'friendshipId is required',
        },
        { status: 400 }
      )
    }

    // Get the friendship request
    const { data: friendship, error: fetchError } = await supabase
      .from('friendships')
      .select('*')
      .eq('id', friendshipId)
      .single()

    if (fetchError || !friendship) {
      return NextResponse.json<ErrorResponse>(
        {
          error: 'FRIENDSHIP_NOT_FOUND',
          message: 'Friend request not found',
          details: fetchError?.message,
        },
        { status: 404 }
      )
    }

    // Verify current user is the recipient (friend_id)
    if (friendship.friend_id !== profile.id) {
      return NextResponse.json<ErrorResponse>(
        {
          error: 'FORBIDDEN',
          message: 'You can only accept requests sent to you',
        },
        { status: 403 }
      )
    }

    // Verify it's still pending
    if (friendship.status !== 'pending') {
      return NextResponse.json<ErrorResponse>(
        {
          error: 'INVALID_STATUS',
          message: `Cannot accept: friendship status is ${friendship.status}`,
        },
        { status: 400 }
      )
    }

    // Update to accepted
    const { data: updatedFriendship, error: updateError } = await supabase
      .from('friendships')
      .update({ status: 'accepted' })
      .eq('id', friendshipId)
      .select()
      .single()

    if (updateError) {
      return NextResponse.json<ErrorResponse>(
        {
          error: 'UPDATE_FAILED',
          message: 'Failed to accept friend request',
          details: updateError.message,
        },
        { status: 500 }
      )
    }

    return NextResponse.json({ friendship: updatedFriendship })
  } catch (error) {
    console.error('Error in POST /api/friends/accept:', error)
    return NextResponse.json<ErrorResponse>(
      {
        error: 'INTERNAL_ERROR',
        message: 'Failed to accept friend request',
        details: error instanceof Error ? error.message : String(error),
      },
      { status: 500 }
    )
  }
}
