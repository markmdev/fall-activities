"use client";

import { useEffect, useRef, useCallback } from "react";
import { useUser } from "@clerk/nextjs";
import { useRouter } from "next/navigation";
import AuthHeader from "@/components/AuthHeader";
import { useFeed } from "@/hooks";
import { FeedCard } from "@/components/feed/FeedCard";
import { Newspaper, Camera, PartyPopper, User, Heart, MessageCircle } from "lucide-react";

export default function FeedPage() {
  const { isSignedIn, isLoaded } = useUser();
  const router = useRouter();
  const { items, loading, hasMore, loadMore } = useFeed({ limit: 12, autoLoad: true });
  const observerRef = useRef<IntersectionObserver | null>(null);
  const loadMoreRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (isLoaded && !isSignedIn) {
      router.push("/");
    }
  }, [isSignedIn, isLoaded, router]);

  // Infinite scroll
  const handleObserver = useCallback(
    (entries: IntersectionObserverEntry[]) => {
      const [entry] = entries;
      if (entry.isIntersecting && hasMore && !loading) {
        loadMore();
      }
    },
    [hasMore, loading, loadMore]
  );

  useEffect(() => {
    const element = loadMoreRef.current;
    if (!element) return;

    observerRef.current = new IntersectionObserver(handleObserver, {
      root: null,
      rootMargin: "200px",
      threshold: 0.1,
    });

    observerRef.current.observe(element);

    return () => {
      if (observerRef.current && element) {
        observerRef.current.unobserve(element);
      }
    };
  }, [handleObserver]);

  if (!isLoaded) {
    return (
      <div className="min-h-screen relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-orange-500/20 via-yellow-500/10 to-red-500/20" />
        <AuthHeader />
        <main className="relative z-10 p-8 sm:p-16 md:p-24 lg:p-32 pt-28">
          <div className="max-w-7xl mx-auto">
            <div className="animate-pulse space-y-6">
              <div className="h-16 bg-white/10 rounded-2xl w-1/3" />
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {[1, 2, 3, 4, 5, 6].map((i) => (
                  <div key={i} className="aspect-square bg-white/10 rounded-2xl" />
                ))}
              </div>
            </div>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen relative overflow-hidden">
      {/* Background */}
      <div className="absolute inset-0 z-0">
        <div
          className="absolute inset-0 opacity-60"
          style={{
            background: `
              radial-gradient(circle at 20% 80%, rgba(255, 107, 53, 0.3) 0%, transparent 50%),
              radial-gradient(circle at 80% 20%, rgba(255, 193, 7, 0.25) 0%, transparent 50%),
              linear-gradient(135deg, rgba(255, 152, 0, 0.1) 0%, rgba(255, 107, 53, 0.15) 100%)
            `,
          }}
        />
      </div>

      <AuthHeader />

      <main className="relative z-10 p-8 sm:p-16 md:p-24 lg:p-32 space-y-8 pt-28">
        <div className="max-w-7xl mx-auto space-y-8">
          {/* Header */}
          <div>
            <h1 className="text-4xl sm:text-5xl font-bold bg-gradient-to-r from-orange-400 via-yellow-400 to-red-400 bg-clip-text text-transparent">
              Feed
            </h1>
            <p className="text-white/80 mt-2 text-lg">
              Discover amazing fall memories from the community
            </p>
          </div>

          {/* Feed grid */}
          {items.length === 0 && !loading ? (
            <div className="relative rounded-lg border border-white/20 bg-gradient-to-br from-white/10 via-white/5 to-transparent backdrop-blur-xl p-8">
              <div className="text-center">
                <div className="text-white/40 mb-4">
                  <Camera className="w-12 h-12 mx-auto" />
                </div>
                <h2 className="text-xl font-semibold text-white mb-3">No posts yet</h2>
                <p className="text-white/80 mb-4 text-sm">
                  Be the first to share a fall memory!
                </p>
                <a
                  href="/generate"
                  className="inline-block px-4 py-2 bg-gradient-to-r from-orange-500 to-yellow-500 hover:from-orange-600 hover:to-yellow-600 text-white font-medium rounded text-sm transition-all"
                >
                  Generate Image
                </a>
              </div>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {items.map((item) => (
                  <FeedCard key={item.id} item={item} />
                ))}
              </div>

              {/* Loading more indicator */}
              {loading && (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {[1, 2, 3].map((i) => (
                    <div
                      key={i}
                      className="aspect-square bg-white/5 rounded-lg animate-pulse"
                    />
                  ))}
                </div>
              )}

              {/* Intersection observer target */}
              <div ref={loadMoreRef} className="h-10" />

              {/* End of feed */}
              {!hasMore && items.length > 0 && (
                <div className="text-center py-6">
                  <p className="text-white/60 text-sm flex items-center justify-center gap-2">
                    <PartyPopper className="w-4 h-4" />
                    You've reached the end of the feed
                  </p>
                </div>
              )}
            </>
          )}
        </div>
      </main>
    </div>
  );
}
