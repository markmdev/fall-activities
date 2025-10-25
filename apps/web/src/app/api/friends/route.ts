import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@clerk/nextjs/server'
import { createClient } from '@/lib/supabase/server'
import type { ErrorResponse } from '@/types/api.types'
import type { Database } from '@fall-activities/types'

const STATUS_FILTERS = ['pending', 'accepted', 'blocked', 'all'] as const
type StatusFilter = (typeof STATUS_FILTERS)[number]

const isStatusFilter = (value: string | null): value is StatusFilter =>
  value !== null && STATUS_FILTERS.includes(value as StatusFilter)

/**
 * GET /api/friends?status=accepted
 *
 * Get user's friends
 *
 * Query params:
 * - status: 'pending' | 'accepted' | 'all' (default: 'accepted')
 *
 * @returns List of friends with their profiles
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

    // Get filter
    const searchParams = request.nextUrl.searchParams
    const rawStatus = searchParams.get('status')
    const statusFilter: StatusFilter = isStatusFilter(rawStatus)
      ? rawStatus
      : 'accepted'

    // Build query for friendships where user is either user_id or friend_id
    let query = supabase
      .from('friendships')
      .select(`
        id,
        status,
        created_at,
        user:profiles!user_id(id, username, display_name, avatar_url),
        friend:profiles!friend_id(id, username, display_name, avatar_url)
      `)
      .or(`user_id.eq.${profile.id},friend_id.eq.${profile.id}`)

    // Apply status filter
    if (statusFilter !== 'all') {
      query = query.eq('status', statusFilter)
    }

    const { data: friendships, error: friendshipsError } = await query

    if (friendshipsError) {
      return NextResponse.json<ErrorResponse>(
        {
          error: 'DATABASE_ERROR',
          message: 'Failed to fetch friends',
          details: friendshipsError.message,
        },
        { status: 500 }
      )
    }

    // Format response: return the "other" person in the friendship
    type FriendProfile = Pick<
      Database['public']['Tables']['profiles']['Row'],
      'id' | 'username' | 'display_name' | 'avatar_url'
    >

    type FriendshipRecord = {
      id: string
      status: Database['public']['Enums']['friendship_status']
      created_at: string
      user: FriendProfile | null
      friend: FriendProfile | null
    }

    const formattedFriendships = (friendships ?? []) as FriendshipRecord[]

    const friends = formattedFriendships
      .filter(
        (
          friendship
        ): friendship is FriendshipRecord & {
          user: FriendProfile
          friend: FriendProfile
        } => friendship.user !== null && friendship.friend !== null
      )
      .map((friendship) => {
        const isRequester = friendship.user.id === profile.id
        const friendProfile = isRequester ? friendship.friend : friendship.user

        return {
          friendshipId: friendship.id,
          status: friendship.status,
          profile: friendProfile,
          isRequester, // true if current user sent the request
          createdAt: friendship.created_at,
        }
      })

    return NextResponse.json({ friends })
  } catch (error) {
    console.error('Error in GET /api/friends:', error)
    return NextResponse.json<ErrorResponse>(
      {
        error: 'INTERNAL_ERROR',
        message: 'Failed to fetch friends',
        details: error instanceof Error ? error.message : String(error),
      },
      { status: 500 }
    )
  }
}
