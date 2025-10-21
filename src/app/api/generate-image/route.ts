import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@clerk/nextjs/server'
import { createClient } from '@/lib/supabase/server'
import { generateImageWithParticipants } from '@/lib/services/nano-banana.service'
import type {
  GenerateImageRequest,
  GenerateImageResponse,
  ErrorResponse,
  Participant,
  Activity,
} from '@/types/api.types'

/**
 * POST /api/generate-image
 *
 * Generates an AI image of participants doing a fall activity
 *
 * Request body:
 * - activityId: UUID of the activity
 * - participantIds: Array of profile UUIDs to include in the image
 * - generationType: 'manual' or 'suggested'
 *
 * @returns Generated image URL and metadata
 */
export async function POST(request: NextRequest) {
  try {
    // 1. Authenticate user with Clerk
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

    // 2. Get user's profile from Supabase
    const supabase = await createClient()

    const { data: profile, error: profileError } = await supabase
      .from('profiles')
      .select('*')
      .eq('clerk_user_id', clerkUserId)
      .single()

    if (profileError || !profile) {
      return NextResponse.json<ErrorResponse>(
        {
          error: 'PROFILE_NOT_FOUND',
          message: 'User profile not found in database',
          details: profileError?.message,
        },
        { status: 404 }
      )
    }

    // 3. Parse and validate request body
    const body: GenerateImageRequest = await request.json()

    const { activityId, participantIds, generationType } = body

    if (!activityId || !participantIds || !Array.isArray(participantIds)) {
      return NextResponse.json<ErrorResponse>(
        {
          error: 'INVALID_REQUEST',
          message: 'Missing or invalid required fields: activityId, participantIds',
        },
        { status: 400 }
      )
    }

    if (participantIds.length === 0) {
      return NextResponse.json<ErrorResponse>(
        {
          error: 'INVALID_REQUEST',
          message: 'At least one participant is required',
        },
        { status: 400 }
      )
    }

    if (!['manual', 'suggested'].includes(generationType)) {
      return NextResponse.json<ErrorResponse>(
        {
          error: 'INVALID_REQUEST',
          message: 'generationType must be "manual" or "suggested"',
        },
        { status: 400 }
      )
    }

    // 4. Verify user is one of the participants (optional validation)
    // For now, we'll allow anyone to create images with any participants
    // You can uncomment this if you want stricter validation:
    //
    // if (!participantIds.includes(profile.id)) {
    //   return NextResponse.json<ErrorResponse>(
    //     {
    //       error: 'FORBIDDEN',
    //       message: 'You must be one of the participants to generate an image',
    //     },
    //     { status: 403 }
    //   )
    // }

    // 5. Generate the image
    const result = await generateImageWithParticipants({
      activityId,
      participantIds,
      creatorId: profile.id,
      generationType,
    })

    // 6. Format response
    const participants: Participant[] = result.participants.map((p) => ({
      id: p.id,
      username: p.username,
      displayName: p.display_name,
      avatarUrl: p.avatar_url,
    }))

    const activity: Activity = {
      id: result.activity.id,
      name: result.activity.name,
      emoji: result.activity.emoji,
    }

    const response: GenerateImageResponse = {
      imageId: result.imageId,
      imageUrl: result.imageUrl,
      prompt: result.prompt,
      participants,
      activity,
    }

    return NextResponse.json(response, { status: 201 })
  } catch (error) {
    console.error('Error in /api/generate-image:', error)

    // Check for specific error types
    if (error instanceof Error) {
      if (error.message.includes('Activity not found')) {
        return NextResponse.json<ErrorResponse>(
          {
            error: 'ACTIVITY_NOT_FOUND',
            message: 'The specified activity was not found',
            details: error.message,
          },
          { status: 404 }
        )
      }

      if (error.message.includes('Participants not found')) {
        return NextResponse.json<ErrorResponse>(
          {
            error: 'PARTICIPANTS_NOT_FOUND',
            message: 'One or more participants were not found',
            details: error.message,
          },
          { status: 404 }
        )
      }

      if (error.message.includes('No source photos')) {
        return NextResponse.json<ErrorResponse>(
          {
            error: 'NO_SOURCE_PHOTOS',
            message: 'Participants must have source photos uploaded',
            details: error.message,
          },
          { status: 400 }
        )
      }
    }

    // Generic error response
    return NextResponse.json<ErrorResponse>(
      {
        error: 'GENERATION_FAILED',
        message: 'Failed to generate image',
        details: error instanceof Error ? error.message : String(error),
      },
      { status: 500 }
    )
  }
}
