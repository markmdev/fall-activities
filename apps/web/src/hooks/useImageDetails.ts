'use client'

import { useState, useEffect, useCallback } from 'react'
import type { FeedItem } from './useFeed'

/**
 * Hook to fetch details for a single image
 *
 * @example
 * ```tsx
 * const { image, loading, error, refetch } = useImageDetails(imageId)
 * ```
 */
export function useImageDetails(imageId: string | null) {
  const [image, setImage] = useState<FeedItem | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const fetchImage = useCallback(async () => {
    if (!imageId) {
      setLoading(false)
      return
    }

    try {
      setLoading(true)
      const response = await fetch(`/api/feed/${imageId}`)

      if (!response.ok) {
        throw new Error('Failed to fetch image details')
      }

      const data = await response.json()
      setImage(data)
      setError(null)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unknown error')
    } finally {
      setLoading(false)
    }
  }, [imageId])

  useEffect(() => {
    fetchImage()
  }, [fetchImage])

  return {
    image,
    loading,
    error,
    refetch: fetchImage,
  }
}
