import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@clerk/nextjs/server'
import { createClient } from '@/lib/supabase/server'
import { createServiceClient } from '@/lib/supabase/service'
import type { ErrorResponse } from '@/types/api.types'

/**
 * POST /api/images/[imageId]/like
 *
 * Like an image (idempotent)
 *
 * @returns Like record or existing like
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

    // Use service role client to bypass RLS for like operations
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

    // Check if already liked
    const { data: existing } = await supabase
      .from('likes')
      .select('*')
      .eq('image_id', imageId)
      .eq('profile_id', profile.id)
      .single()

    if (existing) {
      // Already liked - return existing (idempotent)
      return NextResponse.json({ like: existing }, { status: 200 })
    }

    // Create like
    const { data: like, error: insertError } = await supabase
      .from('likes')
      .insert({
        image_id: imageId,
        profile_id: profile.id,
      })
      .select()
      .single()

    if (insertError) {
      return NextResponse.json<ErrorResponse>(
        {
          error: 'INSERT_FAILED',
          message: 'Failed to like image',
          details: insertError.message,
        },
        { status: 500 }
      )
    }

    return NextResponse.json({ like }, { status: 201 })
  } catch (error) {
    console.error('Error in POST /api/images/[imageId]/like:', error)
    return NextResponse.json<ErrorResponse>(
      {
        error: 'INTERNAL_ERROR',
        message: 'Failed to like image',
        details: error instanceof Error ? error.message : String(error),
      },
      { status: 500 }
    )
  }
}

/**
 * DELETE /api/images/[imageId]/like
 *
 * Unlike an image
 *
 * @returns Success message
 */
export async function DELETE(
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

    // Use service role client to bypass RLS for like operations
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

    // Delete the like
    const { error: deleteError } = await supabase
      .from('likes')
      .delete()
      .eq('image_id', imageId)
      .eq('profile_id', profile.id)

    if (deleteError) {
      return NextResponse.json<ErrorResponse>(
        {
          error: 'DELETE_FAILED',
          message: 'Failed to unlike image',
          details: deleteError.message,
        },
        { status: 500 }
      )
    }

    return NextResponse.json({ message: 'Image unliked successfully' })
  } catch (error) {
    console.error('Error in DELETE /api/images/[imageId]/like:', error)
    return NextResponse.json<ErrorResponse>(
      {
        error: 'INTERNAL_ERROR',
        message: 'Failed to unlike image',
        details: error instanceof Error ? error.message : String(error),
      },
      { status: 500 }
    )
  }
}

/**
 * GET /api/images/[imageId]/like
 *
 * Get users who liked this image (paginated)
 *
 * Query params:
 * - limit: number (default 20)
 * - offset: number (default 0)
 *
 * @returns List of users who liked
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

    const { data: likes, error } = await supabase
      .from('likes')
      .select(`
        id,
        created_at,
        profile:profiles(id, username, display_name, avatar_url)
      `)
      .eq('image_id', imageId)
      .order('created_at', { ascending: false })
      .range(offset, offset + limit - 1)

    if (error) {
      return NextResponse.json<ErrorResponse>(
        {
          error: 'DATABASE_ERROR',
          message: 'Failed to fetch likes',
          details: error.message,
        },
        { status: 500 }
      )
    }

    return NextResponse.json({
      likes: likes || [],
      pagination: {
        limit,
        offset,
        hasMore: (likes || []).length === limit,
      },
    })
  } catch (error) {
    console.error('Error in GET /api/images/[imageId]/like:', error)
    return NextResponse.json<ErrorResponse>(
      {
        error: 'INTERNAL_ERROR',
        message: 'Failed to fetch likes',
        details: error instanceof Error ? error.message : String(error),
      },
      { status: 500 }
    )
  }
}
