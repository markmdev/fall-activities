import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import type { ErrorResponse } from '@/types/api.types'

/**
 * GET /api/feed/[id]
 *
 * Get details for a single generated image
 *
 * @returns Full image details with creator, activity, participants, and engagement
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: imageId } = await params
    const supabase = await createClient()

    // Fetch image with all related data
    const { data: image, error: imageError } = await supabase
      .from('generated_images')
      .select(`
        *,
        creator:profiles!creator_id(id, username, display_name, avatar_url),
        activity:activities!activity_id(id, name, emoji, prompt_template),
        participants:image_participants(
          profile:profiles(id, username, display_name, avatar_url)
        )
      `)
      .eq('id', imageId)
      .single()

    if (imageError || !image) {
      return NextResponse.json<ErrorResponse>(
        {
          error: 'IMAGE_NOT_FOUND',
          message: 'Generated image not found',
          details: imageError?.message,
        },
        { status: 404 }
      )
    }

    // Get like count
    const { count: likeCount } = await supabase
      .from('likes')
      .select('*', { count: 'exact', head: true })
      .eq('image_id', imageId)

    // Get comment count
    const { count: commentCount } = await supabase
      .from('comments')
      .select('*', { count: 'exact', head: true })
      .eq('image_id', imageId)

    type ParticipantProfile = {
      id: string
      username: string | null
      display_name: string | null
      avatar_url: string | null
    }

    type ParticipantRecord = {
      profile: ParticipantProfile | null
    }

    // Format participants while filtering out null joins from Supabase
    const participants = Array.isArray(image.participants)
      ? (image.participants as ParticipantRecord[])
          .map((participant) => participant.profile)
          .filter(
            (
              profile
            ): profile is NonNullable<ParticipantRecord['profile']> => Boolean(profile)
          )
      : []

    const response = {
      id: image.id,
      imageUrl: image.image_url,
      prompt: image.prompt,
      generationType: image.generation_type,
      isPublic: image.is_public,
      createdAt: image.created_at,
      creator: image.creator,
      activity: image.activity,
      participants,
      likeCount: likeCount || 0,
      commentCount: commentCount || 0,
    }

    return NextResponse.json(response)
  } catch (error) {
    console.error('Error in GET /api/feed/[id]:', error)
    return NextResponse.json<ErrorResponse>(
      {
        error: 'INTERNAL_ERROR',
        message: 'Failed to fetch image details',
        details: error instanceof Error ? error.message : String(error),
      },
      { status: 500 }
    )
  }
}
