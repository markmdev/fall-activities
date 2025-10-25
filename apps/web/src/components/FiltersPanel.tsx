'use client'

import { useState, useEffect } from 'react'
import { Search, Filter, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { createClient } from '@/lib/supabase/client'
import type { Tables } from '@fall-activities/types'
import type { GeneratedImagesFilters } from '@/types/api.types'

interface FiltersPanelProps {
  onFiltersChange: (filters: GeneratedImagesFilters) => void
  currentFilters: GeneratedImagesFilters
}

export default function FiltersPanel({ onFiltersChange, currentFilters }: FiltersPanelProps) {
  const [activities, setActivities] = useState<Tables<'activities'>[]>([])
  const [showFilters, setShowFilters] = useState(false)
  const [localFilters, setLocalFilters] = useState<GeneratedImagesFilters>(currentFilters)
  const supabase = createClient()

  // Fetch activities for filter dropdown
  useEffect(() => {
    const fetchActivities = async () => {
      const { data, error } = await supabase
        .from('activities')
        .select('*')
        .eq('is_active', true)
        .order('name')
      
      if (error) {
        console.error('Failed to load activities', error)
        return
      }

      if (data) {
        setActivities(data)
      }
    }
    
    fetchActivities()
  }, [supabase])

  const handleFilterChange = <K extends keyof GeneratedImagesFilters>(
    key: K,
    value: GeneratedImagesFilters[K]
  ) => {
    const newFilters = { ...localFilters, [key]: value }
    setLocalFilters(newFilters)
  }

  const handleApplyFilters = () => {
    onFiltersChange(localFilters)
    setShowFilters(false)
  }

  const handleClearFilters = () => {
    const clearedFilters: GeneratedImagesFilters = {}
    setLocalFilters(clearedFilters)
    onFiltersChange(clearedFilters)
  }

  const hasActiveFilters = Object.values(currentFilters).some(value => 
    value !== undefined && value !== null && value !== ''
  )

  return (
    <div className="bg-white/10 backdrop-blur-sm rounded-2xl p-6 border border-white/20">
      <div className="flex flex-col gap-4">
        {/* Search and Filter Toggle */}
        <div className="flex flex-col sm:flex-row gap-4">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-white/60 w-4 h-4" />
            <input
              type="text"
              placeholder="Search images by prompt or activity..."
              value={localFilters.search || ''}
              onChange={(e) => handleFilterChange('search', e.target.value)}
              className="w-full pl-10 pr-4 py-2 bg-white/10 border border-white/20 rounded-lg text-white placeholder-white/60 focus:outline-none focus:ring-2 focus:ring-orange-500/50 focus:border-orange-500/50"
            />
          </div>
          
          <div className="flex gap-2">
            <Button
              onClick={() => setShowFilters(!showFilters)}
              variant="outline"
              className="bg-white/10 border-white/20 text-white hover:bg-white/20"
            >
              <Filter className="w-4 h-4 mr-2" />
              Filters
              {hasActiveFilters && (
                <div className="w-2 h-2 bg-orange-500 rounded-full ml-2" />
              )}
            </Button>
            
            {hasActiveFilters && (
              <Button
                onClick={handleClearFilters}
                variant="outline"
                className="bg-red-500/20 border-red-500/50 text-red-300 hover:bg-red-500/30"
              >
                <X className="w-4 h-4 mr-2" />
                Clear
              </Button>
            )}
          </div>
        </div>

        {/* Advanced Filters */}
        {showFilters && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 pt-4 border-t border-white/20">
            {/* Activity Filter */}
            <div>
              <label className="block text-sm font-medium text-white/80 mb-2">
                Activity
              </label>
              <select
                value={localFilters.activityId || ''}
                onChange={(e) => handleFilterChange('activityId', e.target.value || undefined)}
                className="w-full px-3 py-2 bg-white/10 border border-white/20 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-orange-500/50"
              >
                <option value="">All Activities</option>
                {activities.map((activity) => (
                  <option key={activity.id} value={activity.id}>
                    {activity.emoji} {activity.name}
                  </option>
                ))}
              </select>
            </div>

            {/* Generation Type Filter */}
            <div>
              <label className="block text-sm font-medium text-white/80 mb-2">
                Type
              </label>
              <select
                value={localFilters.generationType || ''}
                onChange={(e) => {
                  const value = e.target.value
                  if (value === '') {
                    handleFilterChange('generationType', undefined)
                    return
                  }
                  if (value === 'manual' || value === 'suggested') {
                    handleFilterChange('generationType', value)
                  }
                }}
                className="w-full px-3 py-2 bg-white/10 border border-white/20 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-orange-500/50"
              >
                <option value="">All Types</option>
                <option value="manual">Manual</option>
                <option value="suggested">Suggested</option>
              </select>
            </div>

            {/* Sort By */}
            <div>
              <label className="block text-sm font-medium text-white/80 mb-2">
                Sort By
              </label>
              <select
                value={localFilters.sortBy || 'created_at'}
              onChange={(e) =>
                handleFilterChange('sortBy', e.target.value as GeneratedImagesFilters['sortBy'])
              }
                className="w-full px-3 py-2 bg-white/10 border border-white/20 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-orange-500/50"
              >
                <option value="created_at">Date Created</option>
                <option value="likes_count">Most Liked</option>
                <option value="comments_count">Most Commented</option>
              </select>
            </div>

            {/* Sort Order */}
            <div>
              <label className="block text-sm font-medium text-white/80 mb-2">
                Order
              </label>
              <select
                value={localFilters.sortOrder || 'desc'}
              onChange={(e) =>
                handleFilterChange(
                  'sortOrder',
                  e.target.value as GeneratedImagesFilters['sortOrder']
                )
              }
                className="w-full px-3 py-2 bg-white/10 border border-white/20 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-orange-500/50"
              >
                <option value="desc">Newest First</option>
                <option value="asc">Oldest First</option>
              </select>
            </div>
          </div>
        )}

        {/* Apply Filters Button */}
        {showFilters && (
          <div className="flex justify-end pt-4 border-t border-white/20">
            <Button
              onClick={handleApplyFilters}
              className="bg-orange-500 hover:bg-orange-600 text-white"
            >
              Apply Filters
            </Button>
          </div>
        )}

        {/* Active Filters Display */}
        {hasActiveFilters && (
          <div className="flex flex-wrap gap-2 pt-4 border-t border-white/20">
            <span className="text-sm text-white/60">Active filters:</span>
            
            {currentFilters.activityId && (
              <div className="flex items-center gap-1 bg-orange-500/20 text-orange-300 px-2 py-1 rounded-full text-sm">
                Activity: {activities.find(a => a.id === currentFilters.activityId)?.name}
                <button
                  onClick={() => handleFilterChange('activityId', undefined)}
                  className="ml-1 hover:text-orange-200"
                >
                  <X className="w-3 h-3" />
                </button>
              </div>
            )}
            
            {currentFilters.generationType && (
              <div className="flex items-center gap-1 bg-orange-500/20 text-orange-300 px-2 py-1 rounded-full text-sm">
                Type: {currentFilters.generationType}
                <button
                  onClick={() => handleFilterChange('generationType', undefined)}
                  className="ml-1 hover:text-orange-200"
                >
                  <X className="w-3 h-3" />
                </button>
              </div>
            )}
            
            {currentFilters.search && (
              <div className="flex items-center gap-1 bg-orange-500/20 text-orange-300 px-2 py-1 rounded-full text-sm">
                Search: &quot;{currentFilters.search}&quot;
                <button
                  onClick={() => handleFilterChange('search', undefined)}
                  className="ml-1 hover:text-orange-200"
                >
                  <X className="w-3 h-3" />
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
