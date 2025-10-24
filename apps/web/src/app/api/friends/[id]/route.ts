import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@clerk/nextjs/server'
import { createServiceClient } from '@/lib/supabase/service'
import type { ErrorResponse } from '@/types/api.types'

/**
 * DELETE /api/friends/[id]
 *
 * Remove a friend or decline a friend request
 *
 * @returns Success message
 */
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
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

    const { id: friendshipId } = await params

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

    // Get the friendship
    const { data: friendship, error: fetchError } = await supabase
      .from('friendships')
      .select('*')
      .eq('id', friendshipId)
      .single()

    if (fetchError || !friendship) {
      return NextResponse.json<ErrorResponse>(
        {
          error: 'FRIENDSHIP_NOT_FOUND',
          message: 'Friendship not found',
          details: fetchError?.message,
        },
        { status: 404 }
      )
    }

    // Verify current user is part of this friendship
    if (friendship.user_id !== profile.id && friendship.friend_id !== profile.id) {
      return NextResponse.json<ErrorResponse>(
        {
          error: 'FORBIDDEN',
          message: 'You can only remove your own friendships',
        },
        { status: 403 }
      )
    }

    // Delete the friendship
    const { error: deleteError } = await supabase
      .from('friendships')
      .delete()
      .eq('id', friendshipId)

    if (deleteError) {
      return NextResponse.json<ErrorResponse>(
        {
          error: 'DELETE_FAILED',
          message: 'Failed to remove friend',
          details: deleteError.message,
        },
        { status: 500 }
      )
    }

    return NextResponse.json({ message: 'Friend removed successfully' })
  } catch (error) {
    console.error('Error in DELETE /api/friends/[id]:', error)
    return NextResponse.json<ErrorResponse>(
      {
        error: 'INTERNAL_ERROR',
        message: 'Failed to remove friend',
        details: error instanceof Error ? error.message : String(error),
      },
      { status: 500 }
    )
  }
}
