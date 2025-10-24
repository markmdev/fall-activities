'use client'

import { useState } from 'react'
import type { GenerateImageRequest, GenerateImageResponse } from '@/types/api.types'

/**
 * Hook to generate AI images
 *
 * @example
 * ```tsx
 * const { generateImage, loading, error } = useGenerateImage()
 *
 * // Single-stage generation (legacy, faster)
 * const result = await generateImage({
 *   activityId: 'uuid',
 *   participantIds: ['uuid1', 'uuid2'],
 *   generationType: 'manual'
 * })
 *
 * // Two-stage generation (Imagen + Nano Banana, photorealistic)
 * const result = await generateImage({
 *   activityId: 'uuid',
 *   participantIds: ['uuid1', 'uuid2'],
 *   generationType: 'manual',
 *   generationMethod: 'two-stage',
 *   sceneReferenceId: 15 // Optional: force specific scene (1-30)
 * })
 *
 * console.log(result.imageUrl) // Generated image URL
 * console.log(result.sceneImageUrl) // Scene image URL (two-stage only)
 * ```
 */
export function useGenerateImage() {
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const generateImage = async (
    request: GenerateImageRequest
  ): Promise<GenerateImageResponse> => {
    try {
      setLoading(true)
      setError(null)

      const response = await fetch('/api/generate-image', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(request),
      })

      if (!response.ok) {
        const errorData = await response.json()
        throw new Error(errorData.message || 'Failed to generate image')
      }

      const data: GenerateImageResponse = await response.json()
      return data
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Unknown error'
      setError(errorMessage)
      throw err
    } finally {
      setLoading(false)
    }
  }

  return {
    generateImage,
    loading,
    error,
  }
}
