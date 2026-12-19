'use client'

import { useState, useCallback, useRef } from 'react'

/**
 * User search result with friendship status
 */
export interface UserSearchResult {
  id: string
  username: string
  display_name: string
  avatar_url: string | null
  friendshipStatus: 'none' | 'pending_sent' | 'pending_received' | 'accepted'
}

interface UseUserSearchOptions {
  limit?: number
  excludeFriends?: boolean
}

/**
 * Hook to search for users by username or display name
 *
 * @param options - Search configuration
 * @param options.limit - Max results to return (default: 20)
 * @param options.excludeFriends - Exclude existing friends from results (default: true)
 *
 * @example
 * ```tsx
 * const { results, loading, error, search, clear } = useUserSearch()
 *
 * const handleSearch = async (query: string) => {
 *   await search(query)
 * }
 *
 * return (
 *   <div>
 *     <input onChange={(e) => handleSearch(e.target.value)} />
 *     {loading && <p>Searching...</p>}
 *     {results.map(user => (
 *       <div key={user.id}>
 *         <p>{user.display_name} (@{user.username})</p>
 *         <p>Status: {user.friendshipStatus}</p>
 *       </div>
 *     ))}
 *   </div>
 * )
 * ```
 */
export function useUserSearch(options: UseUserSearchOptions = {}) {
  const { limit = 20, excludeFriends = true } = options

  const [results, setResults] = useState<UserSearchResult[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [lastQuery, setLastQuery] = useState<string>('')

  const latestRequest = useRef(0)

  const search = useCallback(async (query: string) => {
    const request = ++latestRequest.current
    // Clear results if query is too short
    if (!query || query.trim().length < 2) {
      setResults([])
      setLoading(false)
      setLastQuery('')
      setError(null)
      return
    }

    try {
      setLoading(true)
      setLastQuery(query)

      const params = new URLSearchParams({
        q: query.trim(),
        limit: limit.toString(),
        excludeFriends: excludeFriends.toString(),
      })

      const response = await fetch(`/api/users/search?${params}`)

      if (!response.ok) {
        const errorData = await response.json()
        throw new Error(errorData.message || 'Failed to search users')
      }

      const data = await response.json()
      if (request !== latestRequest.current) return
      setResults(data.users)
      setError(null)
    } catch (err) {
      if (request !== latestRequest.current) return
      setError(err instanceof Error ? err.message : 'Unknown error')
      setResults([])
    } finally {
      if (request === latestRequest.current) setLoading(false)
    }
  }, [limit, excludeFriends])

  const clear = useCallback(() => {
    ++latestRequest.current
    setLoading(false)
    setResults([])
    setLastQuery('')
    setError(null)
  }, [])

  return {
    results,
    loading,
    error,
    lastQuery,
    search,
    clear,
  }
}
