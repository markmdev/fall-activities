import { NextRequest } from 'next/server'
import { auth } from '@clerk/nextjs/server'
import { createClient } from '@/lib/supabase/server'

/**
 * User Search API
 *
 * Search for users by username or display name.
 * Excludes current user and already-connected friends from results.
 *
 * GET /api/users/search?q=john&limit=20
 *
 * Query Parameters:
 * - q: Search query (required, min 2 characters)
 * - limit: Results per page (default: 20, max: 50)
 * - excludeFriends: Exclude existing friends (default: true)
 *
 * Returns:
 * {
 *   users: Array<{
 *     id: string
 *     username: string
 *     display_name: string
 *     avatar_url: string | null
 *     friendshipStatus: 'none' | 'pending_sent' | 'pending_received' | 'accepted'
 *   }>
 * }
 */

export async function GET(req: NextRequest) {
  try {
    const { userId: clerkUserId } = await auth()

    if (!clerkUserId) {
      return Response.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // Get current user's profile
    const supabase = await createClient()
    const { data: currentProfile, error: profileError } = await supabase
      .from('profiles')
      .select('id')
      .eq('clerk_user_id', clerkUserId)
      .single()

    if (profileError || !currentProfile) {
      return Response.json(
        { error: 'Profile not found' },
        { status: 404 }
      )
    }

    // Parse query parameters
    const searchParams = req.nextUrl.searchParams
    const query = searchParams.get('q')
    const limit = Math.min(parseInt(searchParams.get('limit') || '20'), 50)
    const excludeFriends = searchParams.get('excludeFriends') !== 'false'

    // Validate search query
    if (!query || query.trim().length < 2) {
      return Response.json(
        { error: 'Search query must be at least 2 characters' },
        { status: 400 }
      )
    }

    // Search users by username or display_name
    // Use case-insensitive ILIKE for partial matching
    const searchPattern = `%${query.trim()}%`

    const usersQuery = supabase
      .from('profiles')
      .select('id, username, display_name, avatar_url')
      .neq('id', currentProfile.id) // Exclude current user
      .or(`username.ilike.${searchPattern},display_name.ilike.${searchPattern}`)
      .order('username')
      .limit(limit)

    const { data: users, error: searchError } = await usersQuery

    if (searchError) {
      console.error('User search error:', searchError)
      return Response.json(
        { error: 'Failed to search users' },
        { status: 500 }
      )
    }

    // Get friendship status for each user
    const userIds = users.map((u) => u.id)

    const { data: friendships, error: friendshipsError } = await supabase
      .from('friendships')
      .select('user_id, friend_id, status')
      .or(
        `and(user_id.eq.${currentProfile.id},friend_id.in.(${userIds.join(',')})),` +
        `and(friend_id.eq.${currentProfile.id},user_id.in.(${userIds.join(',')}))`
      )

    if (friendshipsError) {
      console.error('Friendships query error:', friendshipsError)
      // Continue without friendship status rather than failing
    }

    // Build friendship status map
    const friendshipMap = new Map<string, 'pending_sent' | 'pending_received' | 'accepted'>()

    friendships?.forEach((f) => {
      const otherUserId = f.user_id === currentProfile.id ? f.friend_id : f.user_id
      const isSent = f.user_id === currentProfile.id

      if (f.status === 'accepted') {
        friendshipMap.set(otherUserId, 'accepted')
      } else if (f.status === 'pending') {
        friendshipMap.set(otherUserId, isSent ? 'pending_sent' : 'pending_received')
      }
    })

    // Attach friendship status to users
    const usersWithStatus = users.map((user) => ({
      ...user,
      friendshipStatus: friendshipMap.get(user.id) || 'none',
    }))

    // Filter out friends if requested
    const filteredUsers = excludeFriends
      ? usersWithStatus.filter((u) => u.friendshipStatus === 'none')
      : usersWithStatus

    return Response.json({ users: filteredUsers })
  } catch (error) {
    console.error('User search error:', error)
    return Response.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}
