import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@clerk/nextjs/server'
import { createServiceClient } from '@/lib/supabase/service'
import type { ErrorResponse } from '@/types/api.types'

/**
 * PATCH /api/comments/[id]
 *
 * Edit a comment (must be owner)
 *
 * Request body:
 * - content: string
 *
 * @returns Updated comment
 */
export async function PATCH(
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

    const { id: commentId } = await params

    // Use service role client to bypass RLS for comment operations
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

    // Get the comment to verify ownership
    const { data: comment, error: fetchError } = await supabase
      .from('comments')
      .select('*')
      .eq('id', commentId)
      .single()

    if (fetchError || !comment) {
      return NextResponse.json<ErrorResponse>(
        {
          error: 'COMMENT_NOT_FOUND',
          message: 'Comment not found',
          details: fetchError?.message,
        },
        { status: 404 }
      )
    }

    // Verify ownership
    if (comment.profile_id !== profile.id) {
      return NextResponse.json<ErrorResponse>(
        {
          error: 'FORBIDDEN',
          message: 'You can only edit your own comments',
        },
        { status: 403 }
      )
    }

    // Parse request body
    const body = await request.json()
    const { content } = body

    if (!content || content.trim().length === 0) {
      return NextResponse.json<ErrorResponse>(
        {
          error: 'INVALID_REQUEST',
          message: 'Comment content is required',
        },
        { status: 400 }
      )
    }

    // Update comment
    const { data: updatedComment, error: updateError } = await supabase
      .from('comments')
      .update({
        content: content.trim(),
        updated_at: new Date().toISOString(),
      })
      .eq('id', commentId)
      .select(`
        *,
        profile:profiles(id, username, display_name, avatar_url)
      `)
      .single()

    if (updateError) {
      return NextResponse.json<ErrorResponse>(
        {
          error: 'UPDATE_FAILED',
          message: 'Failed to update comment',
          details: updateError.message,
        },
        { status: 500 }
      )
    }

    return NextResponse.json({ comment: updatedComment })
  } catch (error) {
    console.error('Error in PATCH /api/comments/[id]:', error)
    return NextResponse.json<ErrorResponse>(
      {
        error: 'INTERNAL_ERROR',
        message: 'Failed to update comment',
        details: error instanceof Error ? error.message : String(error),
      },
      { status: 500 }
    )
  }
}

/**
 * DELETE /api/comments/[id]
 *
 * Delete a comment (must be owner)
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

    const { id: commentId } = await params

    // Use service role client to bypass RLS for comment operations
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

    // Get the comment to verify ownership
    const { data: comment, error: fetchError } = await supabase
      .from('comments')
      .select('*')
      .eq('id', commentId)
      .single()

    if (fetchError || !comment) {
      return NextResponse.json<ErrorResponse>(
        {
          error: 'COMMENT_NOT_FOUND',
          message: 'Comment not found',
          details: fetchError?.message,
        },
        { status: 404 }
      )
    }

    // Verify ownership
    if (comment.profile_id !== profile.id) {
      return NextResponse.json<ErrorResponse>(
        {
          error: 'FORBIDDEN',
          message: 'You can only delete your own comments',
        },
        { status: 403 }
      )
    }

    // Delete comment
    const { error: deleteError } = await supabase
      .from('comments')
      .delete()
      .eq('id', commentId)

    if (deleteError) {
      return NextResponse.json<ErrorResponse>(
        {
          error: 'DELETE_FAILED',
          message: 'Failed to delete comment',
          details: deleteError.message,
        },
        { status: 500 }
      )
    }

    return NextResponse.json({ message: 'Comment deleted successfully' })
  } catch (error) {
    console.error('Error in DELETE /api/comments/[id]:', error)
    return NextResponse.json<ErrorResponse>(
      {
        error: 'INTERNAL_ERROR',
        message: 'Failed to delete comment',
        details: error instanceof Error ? error.message : String(error),
      },
      { status: 500 }
    )
  }
}
