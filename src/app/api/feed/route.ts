import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import type { ErrorResponse } from '@/types/api.types'

/**
 * GET /api/feed?limit=20&offset=0
 *
 * Get public feed of generated images with pagination
 * Includes creator profile, activity, participants, and engagement counts
 *
 * Query params:
 * - limit: number (default 20, max 100)
 * - offset: number (default 0)
 *
 * @returns Paginated feed items
 */
export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams
    const requestedLimit = Number(searchParams.get('limit') ?? 20)
    const offset = Number(searchParams.get('offset') ?? 0)
    const limit = Math.min(requestedLimit, 100)
    if (!Number.isSafeInteger(requestedLimit) || limit < 1 || !Number.isSafeInteger(offset) ||
        offset < 0 || !Number.isSafeInteger(offset + limit)) {
      return NextResponse.json({ error: 'INVALID_PAGINATION', message: 'Use a positive limit and a nonnegative offset.' }, { status: 400 })
    }

    const supabase = await createClient()

    // Fetch generated images with all related data
    const { data: images, error: imagesError } = await supabase
      .from('generated_images')
      .select(`
        *,
        creator:profiles!creator_id(id, username, display_name, avatar_url),
        activity:activities!activity_id(id, name, emoji),
        participants:image_participants(
          profile:profiles(id, username, display_name, avatar_url)
        )
      `)
      .eq('is_public', true)
      .order('created_at', { ascending: false })
      .order('id', { ascending: false })
      .range(offset, offset + limit)

    if (imagesError) {
      return NextResponse.json<ErrorResponse>(
        {
          error: 'DATABASE_ERROR',
          message: 'Failed to fetch feed',
          details: imagesError.message,
        },
        { status: 500 }
      )
    }

    // For each image, fetch like and comment counts
    const feedItems = await Promise.all(
      (images || []).slice(0, limit).map(async (image) => {
        // Get like count
        const { count: likeCount } = await supabase
          .from('likes')
          .select('*', { count: 'exact', head: true })
          .eq('image_id', image.id)

        // Get comment count
        const { count: commentCount } = await supabase
          .from('comments')
          .select('*', { count: 'exact', head: true })
          .eq('image_id', image.id)

        // Format participants (flatten the nested structure)
        const participants = (image.participants || [])
          .map((p: any) => p.profile)
          .filter(Boolean)

        return {
          id: image.id,
          imageUrl: image.image_url,
          prompt: image.prompt,
          generationType: image.generation_type,
          createdAt: image.created_at,
          creator: image.creator,
          activity: image.activity,
          participants,
          likeCount: likeCount || 0,
          commentCount: commentCount || 0,
        }
      })
    )

    return NextResponse.json({
      items: feedItems,
      pagination: {
        limit,
        offset,
        hasMore: (images?.length ?? 0) > limit,
      },
    })
  } catch (error) {
    console.error('Error in GET /api/feed:', error)
    return NextResponse.json<ErrorResponse>(
      {
        error: 'INTERNAL_ERROR',
        message: 'Failed to fetch feed',
        details: error instanceof Error ? error.message : String(error),
      },
      { status: 500 }
    )
  }
}
