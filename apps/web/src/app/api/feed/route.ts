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
    const limit = Math.min(parseInt(searchParams.get('limit') || '20'), 100)
    const offset = parseInt(searchParams.get('offset') || '0')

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
      .range(offset, offset + limit - 1)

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

    type ParticipantProfile = {
      id: string
      username: string | null
      display_name: string | null
      avatar_url: string | null
    }

    type ParticipantRecord = {
      profile: ParticipantProfile | null
    }

    const toParticipantProfiles = (rawParticipants: unknown): ParticipantProfile[] => {
      if (!Array.isArray(rawParticipants)) {
        return []
      }

      return (rawParticipants as ParticipantRecord[])
        .map((participant) => participant.profile)
        .filter(
          (
            profile
          ): profile is NonNullable<ParticipantRecord['profile']> => profile != null
        )
    }

    // For each image, fetch like and comment counts
    const feedItems = await Promise.all(
      (images || []).map(async (image) => {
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
        const participants = toParticipantProfiles(image.participants)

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
        hasMore: feedItems.length === limit,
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
