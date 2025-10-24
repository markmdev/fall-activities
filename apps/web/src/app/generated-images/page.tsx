import { Suspense } from 'react'
import { Metadata } from 'next'
import GeneratedImagesClient from './GeneratedImagesClient'

export const metadata: Metadata = {
  title: 'Generated Images | Fall Activities',
  description: 'Browse all generated fall activity images from the community',
}

interface GeneratedImagesPageProps {
  searchParams: Promise<{
    page?: string
    activity?: string
    type?: 'manual' | 'suggested'
    search?: string
    sort?: 'created_at' | 'likes_count' | 'comments_count'
    order?: 'asc' | 'desc'
  }>
}

export default async function GeneratedImagesPage({ searchParams }: GeneratedImagesPageProps) {
  // Authentication is handled by Clerk middleware
  const resolvedSearchParams = await searchParams

  return (
    <div className="min-h-screen relative overflow-hidden">
      {/* Animated background layers */}
      <div className="absolute inset-0 z-0">
        {/* Primary animated gradient background */}
        <div 
          className="absolute inset-0 opacity-60"
          style={{
            background: `
              radial-gradient(circle at 20% 80%, rgba(255, 107, 53, 0.3) 0%, transparent 50%),
              radial-gradient(circle at 80% 20%, rgba(255, 193, 7, 0.25) 0%, transparent 50%),
              radial-gradient(circle at 40% 40%, rgba(255, 87, 34, 0.2) 0%, transparent 50%),
              linear-gradient(135deg, rgba(255, 152, 0, 0.1) 0%, rgba(255, 107, 53, 0.15) 100%)
            `,
            backgroundSize: '400% 400%, 300% 300%, 500% 500%, 100% 100%',
            animation: 'backgroundShift 20s ease-in-out infinite, gradientPulse 15s ease-in-out infinite'
          }}
        />
        
        {/* Floating orbs */}
        <div className="absolute inset-0">
          <div 
            className="absolute w-96 h-96 rounded-full opacity-20 blur-3xl"
            style={{
              background: 'linear-gradient(45deg, #ff6b35, #ffc107)',
              top: '10%',
              left: '10%',
              animation: 'floatOrb1 25s ease-in-out infinite'
            }}
          />
          <div 
            className="absolute w-80 h-80 rounded-full opacity-15 blur-3xl"
            style={{
              background: 'linear-gradient(135deg, #ff5722, #ff9800)',
              top: '60%',
              right: '15%',
              animation: 'floatOrb2 30s ease-in-out infinite'
            }}
          />
          <div 
            className="absolute w-64 h-64 rounded-full opacity-25 blur-2xl"
            style={{
              background: 'linear-gradient(225deg, #ffc107, #ff6b35)',
              bottom: '20%',
              left: '30%',
              animation: 'floatOrb3 35s ease-in-out infinite'
            }}
          />
        </div>
        
        {/* Animated mesh gradient overlay */}
        <div 
          className="absolute inset-0 opacity-30"
          style={{
            background: `
              conic-gradient(from 0deg at 50% 50%, 
                rgba(255, 107, 53, 0.1) 0deg,
                rgba(255, 193, 7, 0.1) 60deg,
                rgba(255, 87, 34, 0.1) 120deg,
                rgba(255, 152, 0, 0.1) 180deg,
                rgba(255, 107, 53, 0.1) 240deg,
                rgba(255, 193, 7, 0.1) 300deg,
                rgba(255, 107, 53, 0.1) 360deg
              )
            `,
            animation: 'meshRotate 40s linear infinite'
          }}
        />
      </div>
      
      <main className="relative z-10 p-8 sm:p-16 md:p-24 lg:p-32 space-y-10 pt-20">
        <div className="relative">
          {/* Text glow effect */}
          <div 
            className="absolute -inset-4 bg-linear-to-r from-orange-500/20 via-yellow-500/20 to-red-500/20 blur-xl rounded-lg opacity-0 animate-pulse"
            style={{ animation: 'textGlow 3s ease-in-out infinite' }}
          />
          
          <h1 
            className="relative text-5xl sm:text-6xl font-bold bg-linear-to-r from-orange-400 via-yellow-400 to-red-400 bg-clip-text text-transparent drop-shadow-2xl animate-fadeInUp"
            style={{
              textShadow: '0 0 30px rgba(255, 107, 53, 0.5), 0 0 60px rgba(255, 193, 7, 0.3)',
              animation: 'textFloat 6s ease-in-out infinite'
            }}
          >
            Generated Images
          </h1>
          
          <p 
            className="text-white/90 drop-shadow-lg mt-3 text-lg sm:text-xl font-medium animate-fadeInUp"
            style={{ 
              animationDelay: '0.5s',
              textShadow: '0 2px 10px rgba(0,0,0,0.3)'
            }}
          >
            Discover amazing fall activity images created by our community
          </p>
        </div>

        <Suspense fallback={<GeneratedImagesLoading />}>
          <GeneratedImagesClient searchParams={resolvedSearchParams} />
        </Suspense>
      </main>
    </div>
  )
}

function GeneratedImagesLoading() {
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
