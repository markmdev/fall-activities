'use client'

import { useState, useEffect, useCallback, useMemo } from 'react'
import { createClient } from '@/lib/supabase/client'
import type { Database } from '@fall-activities/types'
import type { GeneratedImageWithRelations } from '@/types/api.types'

type ProfilePreview = Pick<
  Database['public']['Tables']['profiles']['Row'],
  'id' | 'username' | 'display_name' | 'avatar_url'
>

type ActivityPreview = Pick<
  Database['public']['Tables']['activities']['Row'],
  'id' | 'name' | 'emoji'
>

type ParticipantRecord = {
  profile: ProfilePreview | null
}

type GeneratedImageQueryResult = Pick<
  Database['public']['Tables']['generated_images']['Row'],
  'id' | 'image_url' | 'prompt' | 'generation_type' | 'is_public' | 'created_at'
> & {
  creator: ProfilePreview | null
  activity: ActivityPreview | null
  participants: ParticipantRecord[] | null
}

/**
 * Hook to fetch details for a single generated image
 *
 * @example
 * ```tsx
 * const { image, loading, error, refetch } = useImageDetails(imageId)
 * ```
 */
export function useImageDetails(imageId: string | null) {
  const [image, setImage] = useState<GeneratedImageWithRelations | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const supabase = useMemo(() => createClient(), [])

  const fetchImage = useCallback(async () => {
    if (!imageId) {
      setImage(null)
      setError('Image not found')
      setLoading(false)
      return
    }

    try {
      setLoading(true)
      setError(null)

      const { data, error: queryError } = await supabase
        .from('generated_images')
        .select(
          `
            id,
            image_url,
            prompt,
            generation_type,
            is_public,
            created_at,
            creator:profiles!generated_images_creator_id_fkey(
              id,
              username,
              display_name,
              avatar_url
            ),
            activity:activities!generated_images_activity_id_fkey(
              id,
              name,
              emoji
            ),
            participants:image_participants(
              profile:profiles!image_participants_profile_id_fkey(
                id,
                username,
                display_name,
                avatar_url
              )
            )
          `
        )
        .eq('id', imageId)
        .maybeSingle()

      if (queryError) {
        throw new Error(queryError.message)
      }

      if (!data || !data.creator || !data.activity) {
        setImage(null)
        setError('Image not found')
        return
      }

      const rawImage = data as GeneratedImageQueryResult

      const participantProfiles = (rawImage.participants ?? [])
        .map((participant) => participant.profile)
        .filter(
          (
            profile
          ): profile is NonNullable<ParticipantRecord['profile']> => profile != null
        )

      setImage({
        id: rawImage.id,
        image_url: rawImage.image_url,
        prompt: rawImage.prompt,
        generation_type: rawImage.generation_type,
        is_public: rawImage.is_public,
        created_at: rawImage.created_at,
        creator: rawImage.creator!,
        activity: rawImage.activity!,
        participants: participantProfiles,
      })
    } catch (err) {
      setImage(null)
      setError(err instanceof Error ? err.message : 'Failed to fetch image')
    } finally {
      setLoading(false)
    }
  }, [imageId, supabase])

  useEffect(() => {
    void fetchImage()
  }, [fetchImage])

  return {
    image,
    loading,
    error,
    refetch: fetchImage,
  }
}
