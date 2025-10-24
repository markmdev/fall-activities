import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@clerk/nextjs/server'
import { createClient } from '@/lib/supabase/server'
import { createServiceClient } from '@/lib/supabase/service'
import type { ErrorResponse } from '@/types/api.types'

/**
 * POST /api/images/[imageId]/comments
 *
 * Add a comment to an image
 *
 * Request body:
 * - content: string (comment text)
 *
 * @returns Created comment with author profile
 */
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ imageId: string }> }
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

    const { imageId } = await params

    // Use service role client to bypass RLS for comment insert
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

    // Create comment
    const { data: comment, error: insertError } = await supabase
      .from('comments')
      .insert({
        image_id: imageId,
        profile_id: profile.id,
        content: content.trim(),
      })
      .select(`
        *,
        profile:profiles(id, username, display_name, avatar_url)
      `)
      .single()

    if (insertError) {
      return NextResponse.json<ErrorResponse>(
        {
          error: 'INSERT_FAILED',
          message: 'Failed to create comment',
          details: insertError.message,
        },
        { status: 500 }
      )
    }

    return NextResponse.json({ comment }, { status: 201 })
  } catch (error) {
    console.error('Error in POST /api/images/[imageId]/comments:', error)
    return NextResponse.json<ErrorResponse>(
      {
        error: 'INTERNAL_ERROR',
        message: 'Failed to create comment',
        details: error instanceof Error ? error.message : String(error),
      },
      { status: 500 }
    )
  }
}

/**
 * GET /api/images/[imageId]/comments?limit=20&offset=0
 *
 * Get comments for an image (paginated, newest first)
 *
 * Query params:
 * - limit: number (default 20, max 100)
 * - offset: number (default 0)
 *
 * @returns List of comments with author profiles
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ imageId: string }> }
) {
  try {
    const { imageId } = await params
    const searchParams = request.nextUrl.searchParams
    const limit = Math.min(parseInt(searchParams.get('limit') || '20'), 100)
    const offset = parseInt(searchParams.get('offset') || '0')

    const supabase = await createClient()

    const { data: comments, error } = await supabase
      .from('comments')
      .select(`
        *,
        profile:profiles(id, username, display_name, avatar_url)
      `)
      .eq('image_id', imageId)
      .order('created_at', { ascending: false })
      .range(offset, offset + limit - 1)

    if (error) {
      return NextResponse.json<ErrorResponse>(
        {
          error: 'DATABASE_ERROR',
          message: 'Failed to fetch comments',
          details: error.message,
        },
        { status: 500 }
      )
    }

    return NextResponse.json({
      comments: comments || [],
      pagination: {
        limit,
        offset,
        hasMore: (comments || []).length === limit,
      },
    })
  } catch (error) {
    console.error('Error in GET /api/images/[imageId]/comments:', error)
    return NextResponse.json<ErrorResponse>(
      {
        error: 'INTERNAL_ERROR',
        message: 'Failed to fetch comments',
        details: error instanceof Error ? error.message : String(error),
      },
      { status: 500 }
    )
  }
}
