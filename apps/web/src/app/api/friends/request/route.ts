import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@clerk/nextjs/server'
import { createServiceClient } from '@/lib/supabase/service'
import type { ErrorResponse } from '@/types/api.types'

/**
 * POST /api/friends/request
 *
 * Send a friend request to another user
 *
 * Request body:
 * - friendId: string (profile ID to send request to)
 *
 * @returns Created friendship record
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
    const { friendId } = body

    if (!friendId) {
      return NextResponse.json<ErrorResponse>(
        {
          error: 'INVALID_REQUEST',
          message: 'friendId is required',
        },
        { status: 400 }
      )
    }

    // Prevent self-friending
    if (friendId === profile.id) {
      return NextResponse.json<ErrorResponse>(
        {
          error: 'INVALID_REQUEST',
          message: 'Cannot send friend request to yourself',
        },
        { status: 400 }
      )
    }

    // Check if friendship already exists (in either direction)
    const { data: existing } = await supabase
      .from('friendships')
      .select('*')
      .or(`user_id.eq.${profile.id},user_id.eq.${friendId}`)
      .or(`friend_id.eq.${profile.id},friend_id.eq.${friendId}`)
      .single()

    if (existing) {
      return NextResponse.json<ErrorResponse>(
        {
          error: 'FRIENDSHIP_EXISTS',
          message: 'Friendship request already exists or you are already friends',
        },
        { status: 409 }
      )
    }

    // Create friendship request
    const { data: friendship, error: insertError } = await supabase
      .from('friendships')
      .insert({
        user_id: profile.id,
        friend_id: friendId,
        status: 'pending',
      })
      .select()
      .single()

    if (insertError) {
      return NextResponse.json<ErrorResponse>(
        {
          error: 'INSERT_FAILED',
          message: 'Failed to create friend request',
          details: insertError.message,
        },
        { status: 500 }
      )
    }

    return NextResponse.json({ friendship }, { status: 201 })
  } catch (error) {
    console.error('Error in POST /api/friends/request:', error)
    return NextResponse.json<ErrorResponse>(
      {
        error: 'INTERNAL_ERROR',
        message: 'Failed to send friend request',
        details: error instanceof Error ? error.message : String(error),
      },
      { status: 500 }
    )
  }
}
