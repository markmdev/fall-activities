'use client'

import { useState, useEffect, useCallback } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import type { GeneratedImageWithRelations, GeneratedImagesFilters } from '@/types/api.types'
import type { Database } from '@fall-activities/types'
import ImageCard from '@/components/ImageCard'
import FiltersPanel from '@/components/FiltersPanel'
import Pagination from '@/components/Pagination'
import { Button } from '@/components/ui/button'
import { RefreshCw, Grid, List } from 'lucide-react'

interface GeneratedImagesClientProps {
  searchParams: {
    page?: string
    activity?: string
    type?: 'manual' | 'suggested'
    search?: string
    sort?: 'created_at' | 'likes_count' | 'comments_count'
    order?: 'asc' | 'desc'
  }
}

export default function GeneratedImagesClient({ searchParams }: GeneratedImagesClientProps) {
  const router = useRouter()
  const urlSearchParams = useSearchParams()
  const supabase = createClient()

  const [images, setImages] = useState<GeneratedImageWithRelations[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [totalCount, setTotalCount] = useState(0)
  const [currentPage, setCurrentPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid')
  const [refreshing, setRefreshing] = useState(false)
  
  const itemsPerPage = 12

  type ProfilePreview = Pick<
    Database['public']['Tables']['profiles']['Row'],
    'id' | 'username' | 'display_name' | 'avatar_url'
  >

  type ActivityPreview = Pick<
    Database['public']['Tables']['activities']['Row'],
    'id' | 'name' | 'emoji'
  >

  type CountRecord = { count: number | null }

  type ParticipantRecord = {
    profile: ProfilePreview | null
  }

  type GeneratedImageQueryResult = Pick<
    Database['public']['Tables']['generated_images']['Row'],
    | 'id'
    | 'image_url'
    | 'prompt'
    | 'generation_type'
    | 'is_public'
    | 'created_at'
  > & {
    creator: ProfilePreview | null
    activity: ActivityPreview | null
    likes_count: CountRecord[] | null
    comments_count: CountRecord[] | null
    participants: ParticipantRecord[] | null
  }

  const fetchImages = useCallback(async (page: number = 1, filters: GeneratedImagesFilters = {}) => {
    try {
      setLoading(true)
      setError(null)

      // Build the query with filters
      let query = supabase
        .from('generated_images')
        .select(`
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
          likes_count:likes(count),
          comments_count:comments(count),
          participants:image_participants(
            profile:profiles!image_participants_profile_id_fkey(
              id,
              username,
              display_name,
              avatar_url
            )
          )
        `)
        .eq('is_public', true)
        .order(filters.sortBy || 'created_at', { ascending: filters.sortOrder === 'asc' })

      // Apply filters
      if (filters.activityId) {
        query = query.eq('activity_id', filters.activityId)
      }
      
      if (filters.generationType) {
        query = query.eq('generation_type', filters.generationType)
      }
      
      if (filters.search) {
        query = query.or(`prompt.ilike.%${filters.search}%,activity.name.ilike.%${filters.search}%`)
      }

      // Apply pagination
      const from = (page - 1) * itemsPerPage
      const to = from + itemsPerPage - 1
      query = query.range(from, to)

      const { data, error: queryError, count } = await query

      if (queryError) {
        throw new Error(queryError.message)
      }

      // Transform the data to match our interface
      const rawImages = (data ?? []) as GeneratedImageQueryResult[]

      const transformedImages = rawImages.reduce<GeneratedImageWithRelations[]>(
        (acc, image) => {
          if (!image.creator || !image.activity) {
            return acc
          }

          const participantProfiles = (image.participants ?? [])
            .map((participant) => participant.profile)
            .filter(
              (
                profile
              ): profile is NonNullable<ParticipantRecord['profile']> => profile != null
            )

          acc.push({
            id: image.id,
            image_url: image.image_url,
            prompt: image.prompt,
            generation_type: image.generation_type,
            is_public: image.is_public,
            created_at: image.created_at,
            creator: image.creator,
            activity: image.activity,
            likes_count: image.likes_count?.[0]?.count ?? 0,
            comments_count: image.comments_count?.[0]?.count ?? 0,
            participants: participantProfiles,
            user_has_liked: false, // TODO: Implement user like status
          })

          return acc
        },
        []
      )

      setImages(transformedImages)
      setTotalCount(count || 0)
      setTotalPages(Math.ceil((count || 0) / itemsPerPage))
      setCurrentPage(page)

    } catch (err) {
      console.error('Error fetching images:', err)
      setError(err instanceof Error ? err.message : 'Failed to fetch images')
    } finally {
      setLoading(false)
      setRefreshing(false)
    }
  }, [supabase, itemsPerPage])

  const handleRefresh = useCallback(async () => {
    setRefreshing(true)
    const filters: GeneratedImagesFilters = {
      activityId: searchParams.activity,
      generationType: searchParams.type,
      search: searchParams.search,
      sortBy: searchParams.sort || 'created_at',
      sortOrder: searchParams.order || 'desc'
    }
    await fetchImages(parseInt(searchParams.page || '1'), filters)
  }, [fetchImages, searchParams])

  const handlePageChange = useCallback((page: number) => {
    const params = new URLSearchParams(urlSearchParams.toString())
    params.set('page', page.toString())
    router.push(`/generated-images?${params.toString()}`)
  }, [router, urlSearchParams])

  const handleFiltersChange = useCallback((filters: GeneratedImagesFilters) => {
    const params = new URLSearchParams()
    
    if (filters.activityId) params.set('activity', filters.activityId)
    if (filters.generationType) params.set('type', filters.generationType)
    if (filters.search) params.set('search', filters.search)
    if (filters.sortBy) params.set('sort', filters.sortBy)
    if (filters.sortOrder) params.set('order', filters.sortOrder)
    
    // Reset to first page when filters change
    params.set('page', '1')
    
    router.push(`/generated-images?${params.toString()}`)
  }, [router])

  // Initial load
  useEffect(() => {
    const filters: GeneratedImagesFilters = {
      activityId: searchParams.activity,
      generationType: searchParams.type,
      search: searchParams.search,
      sortBy: searchParams.sort || 'created_at',
      sortOrder: searchParams.order || 'desc'
    }
    
    fetchImages(parseInt(searchParams.page || '1'), filters)
  }, [fetchImages, searchParams])

  if (loading && images.length === 0) {
    return (
      <div className="space-y-8">
        {/* Filters skeleton */}
        <div className="bg-white/10 backdrop-blur-sm rounded-2xl p-6 border border-white/20">
          <div className="flex flex-wrap gap-4">
            <div className="h-10 bg-white/20 rounded-lg w-32 animate-pulse"></div>
            <div className="h-10 bg-white/20 rounded-lg w-24 animate-pulse"></div>
            <div className="h-10 bg-white/20 rounded-lg w-28 animate-pulse"></div>
            <div className="h-10 bg-white/20 rounded-lg w-36 animate-pulse"></div>
          </div>
        </div>
        
        {/* Grid skeleton */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="bg-white/10 backdrop-blur-sm rounded-2xl p-4 border border-white/20 animate-pulse">
              <div className="aspect-square bg-white/20 rounded-xl mb-4"></div>
              <div className="space-y-2">
                <div className="h-4 bg-white/20 rounded w-3/4"></div>
                <div className="h-3 bg-white/20 rounded w-1/2"></div>
                <div className="h-3 bg-white/20 rounded w-2/3"></div>
              </div>
            </div>
          ))}
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="text-center py-16">
        <div className="bg-red-500/20 backdrop-blur-sm rounded-2xl p-8 border border-red-500/30 max-w-md mx-auto">
          <h3 className="text-xl font-semibold text-red-400 mb-2">Error Loading Images</h3>
          <p className="text-red-300 mb-4">{error}</p>
          <Button 
            onClick={handleRefresh}
            variant="outline"
            className="bg-red-500/20 border-red-500/50 text-red-300 hover:bg-red-500/30"
          >
            <RefreshCw className="w-4 h-4 mr-2" />
            Try Again
          </Button>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-8">
      {/* Header with controls */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h2 className="text-2xl font-bold text-white">
            {totalCount} Generated Images
          </h2>
          <p className="text-white/70">
            Showing {images.length} of {totalCount} images
          </p>
        </div>
        
        <div className="flex items-center gap-2">
          <Button
            onClick={handleRefresh}
            disabled={refreshing}
            variant="outline"
            size="sm"
            className="bg-white/10 border-white/20 text-white hover:bg-white/20"
          >
            <RefreshCw className={`w-4 h-4 mr-2 ${refreshing ? 'animate-spin' : ''}`} />
            Refresh
          </Button>
          
          <div className="flex bg-white/10 rounded-lg p-1 border border-white/20">
            <Button
              onClick={() => setViewMode('grid')}
              variant={viewMode === 'grid' ? 'default' : 'ghost'}
              size="sm"
              className="text-white"
            >
              <Grid className="w-4 h-4" />
            </Button>
            <Button
              onClick={() => setViewMode('list')}
              variant={viewMode === 'list' ? 'default' : 'ghost'}
              size="sm"
              className="text-white"
            >
              <List className="w-4 h-4" />
            </Button>
          </div>
        </div>
      </div>

      {/* Filters */}
      <FiltersPanel
        onFiltersChange={handleFiltersChange}
        currentFilters={{
          activityId: searchParams.activity,
          generationType: searchParams.type,
          search: searchParams.search,
          sortBy: searchParams.sort || 'created_at',
          sortOrder: searchParams.order || 'desc'
        }}
      />

      {/* Images Grid/List */}
      {images.length === 0 ? (
        <div className="text-center py-16">
          <div className="bg-white/10 backdrop-blur-sm rounded-2xl p-8 border border-white/20 max-w-md mx-auto">
            <h3 className="text-xl font-semibold text-white mb-2">No Images Found</h3>
            <p className="text-white/70 mb-4">
              Try adjusting your filters or check back later for new content.
            </p>
            <Button 
              onClick={() => router.push('/generated-images')}
              variant="outline"
              className="bg-white/10 border-white/20 text-white hover:bg-white/20"
            >
              Clear Filters
            </Button>
          </div>
        </div>
      ) : (
        <div className={
          viewMode === 'grid' 
            ? "grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6"
            : "space-y-4"
        }>
          {images.map((image) => (
            <ImageCard
              key={image.id}
              image={image}
              viewMode={viewMode}
            />
          ))}
        </div>
      )}

      {/* Pagination */}
      {totalPages > 1 && (
        <Pagination
          currentPage={currentPage}
          totalPages={totalPages}
          onPageChange={handlePageChange}
        />
      )}
    </div>
  )
}
