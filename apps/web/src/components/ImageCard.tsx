'use client'

import { useState } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { Heart, MessageCircle, Users, Calendar, Sparkles } from 'lucide-react'
import { Button } from '@/components/ui/button'
import type { GeneratedImageWithRelations } from '@/types/api.types'

interface ImageCardProps {
  image: GeneratedImageWithRelations
  viewMode: 'grid' | 'list'
}

export default function ImageCard({ image, viewMode }: ImageCardProps) {
  const [imageLoading, setImageLoading] = useState(true)
  const [liked, setLiked] = useState(image.user_has_liked)

  const handleLike = async (e: React.MouseEvent) => {
    e.preventDefault()
    e.stopPropagation()
    
    // TODO: Implement like functionality
    setLiked(!liked)
  }

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric'
    })
  }

  const getGenerationTypeIcon = (type: string) => {
    return type === 'manual' ? <Sparkles className="w-3 h-3" /> : <Users className="w-3 h-3" />
  }

  if (viewMode === 'list') {
    return (
      <Link href={`/images/${image.id}`} className="block">
        <div className="rounded-lg p-3 border border-white/20 bg-gradient-to-br from-white/5 to-transparent backdrop-blur-sm hover:bg-white/10 transition-all duration-300 group">
          <div className="flex gap-3">
            {/* Image */}
            <div className="relative w-24 h-24 shrink-0">
              <Image
                src={image.image_url}
                alt={image.prompt}
                fill
                className={`object-cover rounded-lg transition-opacity duration-300 ${
                  imageLoading ? 'opacity-0' : 'opacity-100'
                }`}
                onLoad={() => setImageLoading(false)}
                onError={() => setImageLoading(false)}
              />
              {imageLoading && (
                <div className="absolute inset-0 bg-white/20 rounded-lg animate-pulse" />
              )}
            </div>
            
            {/* Content */}
            <div className="flex-1 min-w-0">
              <div className="flex items-start justify-between mb-1">
                <div className="flex items-center gap-1">
                  <h3 className="font-medium text-white text-sm truncate">{image.activity.name}</h3>
                  <div className="flex items-center gap-1 text-white/60 text-xs">
                    {getGenerationTypeIcon(image.generation_type)}
                    <span className="capitalize">{image.generation_type}</span>
                  </div>
                </div>
              </div>
              
              <p className="text-white/70 text-xs line-clamp-2 mb-2">
                {image.prompt}
              </p>
              
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3 text-xs text-white/60">
                  <div className="flex items-center gap-1">
                    <Calendar className="w-3 h-3" />
                    <span>{formatDate(image.created_at)}</span>
                  </div>
                  
                  {image.participants.length > 0 && (
                    <div className="flex items-center gap-1">
                      <Users className="w-3 h-3" />
                      <span>{image.participants.length}</span>
                    </div>
                  )}
                </div>
                
                <div className="flex items-center gap-2">
                  <Button
                    onClick={handleLike}
                    variant="ghost"
                    size="sm"
                    className={`text-white/60 hover:text-white hover:bg-white/10 h-6 px-2 ${
                      liked ? 'text-red-400 hover:text-red-300' : ''
                    }`}
                  >
                    <Heart className={`w-3 h-3 ${liked ? 'fill-current' : ''}`} />
                    <span className="ml-1 text-xs">{image.likes_count + (liked && !image.user_has_liked ? 1 : 0)}</span>
                  </Button>
                  
                  <Button
                    variant="ghost"
                    size="sm"
                    className="text-white/60 hover:text-white hover:bg-white/10 h-6 px-2"
                  >
                    <MessageCircle className="w-3 h-3" />
                    <span className="ml-1 text-xs">{image.comments_count}</span>
                  </Button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </Link>
    )
  }

  return (
    <Link href={`/images/${image.id}`} className="block">
      <div className="rounded-lg p-3 border border-white/20 bg-gradient-to-br from-white/5 to-transparent backdrop-blur-sm hover:bg-white/10 transition-all duration-300 group">
        {/* Image */}
        <div className="relative aspect-square mb-3">
          <Image
            src={image.image_url}
            alt={image.prompt}
            fill
            className={`object-cover rounded-lg transition-opacity duration-300 ${
              imageLoading ? 'opacity-0' : 'opacity-100'
            }`}
            onLoad={() => setImageLoading(false)}
            onError={() => setImageLoading(false)}
          />
          {imageLoading && (
            <div className="absolute inset-0 bg-white/20 rounded-lg animate-pulse" />
          )}
          
          {/* Overlay on hover */}
          <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity duration-300 rounded-lg flex items-center justify-center">
            <div className="flex gap-2">
              <Button
                onClick={handleLike}
                variant="secondary"
                size="sm"
                className={`${
                  liked ? 'bg-red-500 hover:bg-red-600 text-white' : 'bg-white/90 hover:bg-white text-black'
                }`}
              >
                <Heart className={`w-4 h-4 ${liked ? 'fill-current' : ''}`} />
              </Button>
              <Button
                variant="secondary"
                size="sm"
                className="bg-white/90 hover:bg-white text-black"
              >
                <MessageCircle className="w-4 h-4" />
              </Button>
            </div>
          </div>
        </div>
        
        {/* Content */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1">
              <h3 className="font-medium text-white text-sm truncate">{image.activity.name}</h3>
            </div>
            <div className="flex items-center gap-1 text-white/60 text-xs">
              {getGenerationTypeIcon(image.generation_type)}
            </div>
          </div>
          
          <p className="text-white/70 text-xs line-clamp-2">
            {image.prompt}
          </p>
          
          <div className="flex items-center justify-between text-xs text-white/60">
            <div className="flex items-center gap-1">
              <Calendar className="w-3 h-3" />
              <span>{formatDate(image.created_at)}</span>
            </div>
            
            {image.participants.length > 0 && (
              <div className="flex items-center gap-1">
                <Users className="w-3 h-3" />
                <span>{image.participants.length}</span>
              </div>
            )}
          </div>
          
          <div className="flex items-center justify-between pt-1 border-t border-white/20">
            <div className="flex items-center gap-2">
              <Button
                onClick={handleLike}
                variant="ghost"
                size="sm"
                className={`text-white/60 hover:text-white hover:bg-white/10 h-6 px-2 ${
                  liked ? 'text-red-400 hover:text-red-300' : ''
                }`}
              >
                <Heart className={`w-3 h-3 ${liked ? 'fill-current' : ''}`} />
                <span className="ml-1 text-xs">{image.likes_count + (liked && !image.user_has_liked ? 1 : 0)}</span>
              </Button>
              
              <Button
                variant="ghost"
                size="sm"
                className="text-white/60 hover:text-white hover:bg-white/10 h-6 px-2"
              >
                <MessageCircle className="w-3 h-3" />
                <span className="ml-1 text-xs">{image.comments_count}</span>
              </Button>
            </div>
            
            <div className="text-xs text-white/50 capitalize">
              {image.generation_type}
            </div>
          </div>
        </div>
      </div>
    </Link>
  )
}
