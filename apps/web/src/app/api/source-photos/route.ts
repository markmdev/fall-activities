import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@clerk/nextjs/server'
import { createClient } from '@/lib/supabase/server'
import type { ErrorResponse } from '@/types/api.types'

/**
 * GET /api/source-photos?userId=xxx (optional)
 *
 * Get source photos for current user or specific user
 *
 * @returns Array of source photos
 */
export async function GET(request: NextRequest) {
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

    const supabase = await createClient()

    // Check if requesting specific user's photos
    const searchParams = request.nextUrl.searchParams
    const requestedUserId = searchParams.get('userId')

    let profileId: string

    if (requestedUserId) {
      // Get specific user's photos
      profileId = requestedUserId
    } else {
      // Get current user's profile first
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

      profileId = profile.id
    }

    // Fetch source photos
    const { data: photos, error } = await supabase
      .from('source_photos')
      .select('*')
      .eq('profile_id', profileId)
      .order('is_primary', { ascending: false })
      .order('uploaded_at', { ascending: false })

    if (error) {
      return NextResponse.json<ErrorResponse>(
        {
          error: 'DATABASE_ERROR',
          message: 'Failed to fetch source photos',
          details: error.message,
        },
        { status: 500 }
      )
    }

    return NextResponse.json({ photos: photos || [] })
  } catch (error) {
    console.error('Error in GET /api/source-photos:', error)
    return NextResponse.json<ErrorResponse>(
      {
        error: 'INTERNAL_ERROR',
        message: 'Failed to fetch source photos',
        details: error instanceof Error ? error.message : String(error),
      },
      { status: 500 }
    )
  }
}
