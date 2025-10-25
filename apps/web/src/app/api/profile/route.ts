import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@clerk/nextjs/server'
import { createClient } from '@/lib/supabase/server'
import { createServiceClient } from '@/lib/supabase/service'
import type { ErrorResponse } from '@/types/api.types'
import type { Database } from '@/types/database.types'

/**
 * GET /api/profile?userId=xxx (optional)
 *
 * Get profile for current user or specific user
 *
 * @returns Profile data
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

    // Check if requesting specific user profile
    const searchParams = request.nextUrl.searchParams
    const requestedUserId = searchParams.get('userId')

    let profile

    if (requestedUserId) {
      // Get specific user's profile
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', requestedUserId)
        .single()

      if (error) {
        return NextResponse.json<ErrorResponse>(
          {
            error: 'PROFILE_NOT_FOUND',
            message: 'Profile not found',
            details: error.message,
          },
          { status: 404 }
        )
      }

      profile = data
    } else {
      // Get current user's profile
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('clerk_user_id', clerkUserId)
        .single()

      if (error) {
        return NextResponse.json<ErrorResponse>(
          {
            error: 'PROFILE_NOT_FOUND',
            message: 'Profile not found. Try syncing your profile first.',
            details: error.message,
          },
          { status: 404 }
        )
      }

      profile = data
    }

    return NextResponse.json({ profile })
  } catch (error) {
    console.error('Error in GET /api/profile:', error)
    return NextResponse.json<ErrorResponse>(
      {
        error: 'INTERNAL_ERROR',
        message: 'Failed to fetch profile',
        details: error instanceof Error ? error.message : String(error),
      },
      { status: 500 }
    )
  }
}

/**
 * PATCH /api/profile
 *
 * Update current user's profile
 *
 * Request body:
 * - username?: string
 * - display_name?: string
 * - bio?: string
 *
 * @returns Updated profile
 */
export async function PATCH(request: NextRequest) {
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

    const body = await request.json()
    const { username, display_name, bio } = body as {
      username?: string
      display_name?: string
      bio?: string
    }

    // Build update object (only include provided fields)
    type ProfileRow = Database['public']['Tables']['profiles']['Row']

    const updates: Partial<Pick<ProfileRow, 'username' | 'display_name' | 'bio'>> & {
      updated_at: string
    } = {
      updated_at: new Date().toISOString(),
    }

    if (username !== undefined) updates.username = username
    if (display_name !== undefined) updates.display_name = display_name
    if (bio !== undefined) updates.bio = bio

    // Use service role client to bypass RLS for profile update
    const supabase = createServiceClient()

    const { data: profile, error } = await supabase
      .from('profiles')
      .update(updates)
      .eq('clerk_user_id', clerkUserId)
      .select()
      .single()

    if (error) {
      return NextResponse.json<ErrorResponse>(
        {
          error: 'UPDATE_FAILED',
          message: 'Failed to update profile',
          details: error.message,
        },
        { status: 500 }
      )
    }

    return NextResponse.json({ profile })
  } catch (error) {
    console.error('Error in PATCH /api/profile:', error)
    return NextResponse.json<ErrorResponse>(
      {
        error: 'INTERNAL_ERROR',
        message: 'Failed to update profile',
        details: error instanceof Error ? error.message : String(error),
      },
      { status: 500 }
    )
  }
}
