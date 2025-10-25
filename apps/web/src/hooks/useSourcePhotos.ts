'use client'

import { useState, useEffect, useCallback } from 'react'
import type { Tables } from '@fall-activities/types'

/**
 * Hook to fetch and manage source photos
 *
 * @param userId - Optional user ID. If not provided, fetches current user's photos
 *
 * @example
 * ```tsx
 * const { photos, loading, uploadPhoto, deletePhoto, setPrimary } = useSourcePhotos()
 *
 * // Upload new photo
 * await uploadPhoto(file, true) // isPrimary = true
 *
 * // Delete photo
 * await deletePhoto('photo-id')
 *
 * // Set as primary
 * await setPrimary('photo-id')
 * ```
 */
export function useSourcePhotos(userId?: string) {
  const [photos, setPhotos] = useState<Tables<'source_photos'>[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const fetchPhotos = useCallback(async () => {
    try {
      setLoading(true)
      const url = userId ? `/api/source-photos?userId=${userId}` : '/api/source-photos'
      const response = await fetch(url)

      if (!response.ok) {
        throw new Error('Failed to fetch photos')
      }

      const data = await response.json()
      setPhotos(data.photos)
      setError(null)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unknown error')
    } finally {
      setLoading(false)
    }
  }, [userId])

  useEffect(() => {
    fetchPhotos()
  }, [fetchPhotos])

  const uploadPhoto = async (file: File, isPrimary: boolean = false) => {
    try {
      setLoading(true)
      const formData = new FormData()
      formData.append('file', file)
      formData.append('isPrimary', String(isPrimary))

      const response = await fetch('/api/source-photos/upload', {
        method: 'POST',
        body: formData,
      })

      if (!response.ok) {
        const errorData = await response.json()
        throw new Error(errorData.message || 'Failed to upload photo')
      }

      const data = await response.json()
      setPhotos((prev) => [data.photo, ...prev])
      setError(null)

      return data.photo
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unknown error')
      throw err
    } finally {
      setLoading(false)
    }
  }

  const deletePhoto = async (photoId: string) => {
    try {
      setLoading(true)
      const response = await fetch(`/api/source-photos/${photoId}`, {
        method: 'DELETE',
      })

      if (!response.ok) {
        throw new Error('Failed to delete photo')
      }

      setPhotos((prev) => prev.filter((p) => p.id !== photoId))
      setError(null)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unknown error')
      throw err
    } finally {
      setLoading(false)
    }
  }

  const setPrimary = async (photoId: string) => {
    try {
      setLoading(true)
      const response = await fetch(`/api/source-photos/${photoId}`, {
        method: 'PATCH',
      })

      if (!response.ok) {
        throw new Error('Failed to set primary photo')
      }

      const data = await response.json()

      // Update photos: set all to non-primary, then set the selected one as primary
      setPhotos((prev) =>
        prev.map((p) => ({
          ...p,
          is_primary: p.id === photoId,
        }))
      )
      setError(null)

      return data.photo
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unknown error')
      throw err
    } finally {
      setLoading(false)
    }
  }

  return {
    photos,
    loading,
    error,
    uploadPhoto,
    deletePhoto,
    setPrimary,
    refetch: fetchPhotos,
  }
}
