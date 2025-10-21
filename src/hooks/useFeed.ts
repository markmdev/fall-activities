'use client'

import { useState, useEffect, useCallback } from 'react'

/**
 * Feed item type with all related data
 */
export interface FeedItem {
  id: string
  imageUrl: string
  prompt: string
  generationType: 'manual' | 'suggested'
  createdAt: string
  creator: {
    id: string
    username: string
    display_name: string
    avatar_url: string | null
  }
  activity: {
    id: string
    name: string
    emoji: string
  }
  participants: Array<{
    id: string
    username: string
    display_name: string
    avatar_url: string | null
  }>
  likeCount: number
  commentCount: number
}

interface UseFeedOptions {
  limit?: number
  autoLoad?: boolean
}

/**
 * Hook to fetch and paginate the public feed
 *
 * @example
 * ```tsx
 * const { items, loading, loadMore, hasMore } = useFeed({ limit: 20 })
 *
 * return (
 *   <div>
 *     {items.map(item => <FeedCard key={item.id} item={item} />)}
 *     {hasMore && <button onClick={loadMore}>Load More</button>}
 *   </div>
 * )
 * ```
 */
export function useFeed(options: UseFeedOptions = {}) {
  const { limit = 20, autoLoad = true } = options

  const [items, setItems] = useState<FeedItem[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [hasMore, setHasMore] = useState(true)
  const [offset, setOffset] = useState(0)

  const fetchFeed = useCallback(async (currentOffset: number, append: boolean = false) => {
    try {
      setLoading(true)
      const response = await fetch(
        `/api/feed?limit=${limit}&offset=${currentOffset}`
      )

      if (!response.ok) {
        throw new Error('Failed to fetch feed')
      }

      const data = await response.json()

      if (append) {
        setItems((prev) => [...prev, ...data.items])
      } else {
        setItems(data.items)
      }

      setHasMore(data.pagination.hasMore)
      setError(null)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unknown error')
    } finally {
      setLoading(false)
    }
  }, [limit])

  useEffect(() => {
    if (autoLoad) {
      fetchFeed(0)
    }
  }, [autoLoad, fetchFeed])

  const loadMore = () => {
    if (!loading && hasMore) {
      const newOffset = offset + limit
      setOffset(newOffset)
      fetchFeed(newOffset, true)
    }
  }

  const refetch = () => {
    setOffset(0)
    fetchFeed(0, false)
  }

  return {
    items,
    loading,
    error,
    hasMore,
    loadMore,
    refetch,
  }
}
