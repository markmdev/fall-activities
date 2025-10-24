'use client'

import { useState, useEffect, useCallback } from 'react'
import type { Tables } from '@/types/database.types'

/**
 * Friend item with profile and friendship metadata
 */
export interface Friend {
  friendshipId: string
  status: 'pending' | 'accepted' | 'blocked'
  profile: {
    id: string
    username: string
    display_name: string
    avatar_url: string | null
  }
  isRequester: boolean // true if current user sent the request
  createdAt: string
}

type FriendStatus = 'pending' | 'accepted' | 'all'

/**
 * Hook to manage friends and friend requests
 *
 * @param statusFilter - Filter friends by status (default: 'accepted')
 *
 * @example
 * ```tsx
 * const { friends, loading, sendRequest, acceptRequest, removeFriend } = useFriends('accepted')
 *
 * // Send friend request
 * await sendRequest('user-id')
 *
 * // Accept request
 * await acceptRequest('friendship-id')
 *
 * // Remove friend
 * await removeFriend('friendship-id')
 * ```
 */
export function useFriends(statusFilter: FriendStatus = 'accepted') {
  const [friends, setFriends] = useState<Friend[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const fetchFriends = useCallback(async () => {
    try {
      setLoading(true)
      const response = await fetch(`/api/friends?status=${statusFilter}`)

      if (!response.ok) {
        throw new Error('Failed to fetch friends')
      }

      const data = await response.json()
      setFriends(data.friends)
      setError(null)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unknown error')
    } finally {
      setLoading(false)
    }
  }, [statusFilter])

  useEffect(() => {
    fetchFriends()
  }, [fetchFriends])

  const sendRequest = async (friendId: string) => {
    try {
      setLoading(true)
      const response = await fetch('/api/friends/request', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ friendId }),
      })

      if (!response.ok) {
        const errorData = await response.json()
        throw new Error(errorData.message || 'Failed to send friend request')
      }

      // Refresh friends list
      await fetchFriends()
      setError(null)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unknown error')
      throw err
    } finally {
      setLoading(false)
    }
  }

  const acceptRequest = async (friendshipId: string) => {
    try {
      setLoading(true)
      const response = await fetch('/api/friends/accept', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ friendshipId }),
      })

      if (!response.ok) {
        const errorData = await response.json()
        throw new Error(errorData.message || 'Failed to accept friend request')
      }

      // Refresh friends list
      await fetchFriends()
      setError(null)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unknown error')
      throw err
    } finally {
      setLoading(false)
    }
  }

  const removeFriend = async (friendshipId: string) => {
    try {
      setLoading(true)
      const response = await fetch(`/api/friends/${friendshipId}`, {
        method: 'DELETE',
      })

      if (!response.ok) {
        const errorData = await response.json()
        throw new Error(errorData.message || 'Failed to remove friend')
      }

      // Remove from local state
      setFriends((prev) => prev.filter((f) => f.friendshipId !== friendshipId))
      setError(null)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unknown error')
      throw err
    } finally {
      setLoading(false)
    }
  }

  return {
    friends,
    loading,
    error,
    sendRequest,
    acceptRequest,
    removeFriend,
    refetch: fetchFriends,
  }
}
