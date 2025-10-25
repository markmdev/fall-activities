"use client";

import AuthHeader from "@/components/AuthHeader";
import { useProfile, useFriends } from "@/hooks";
import { useUser } from "@clerk/nextjs";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import Link from "next/link";
import Image from "next/image";
import { Button } from "@/components/ui/button";
import { Sparkles, Images, Users, Bell, User } from "lucide-react";

export default function Dashboard() {
  const { isSignedIn, isLoaded } = useUser();
  const router = useRouter();
  const { profile, loading: profileLoading } = useProfile();
  const { friends, loading: friendsLoading } = useFriends("pending");

  const pendingRequests = friends.filter((f) => !f.isRequester);

  useEffect(() => {
    if (isLoaded && !isSignedIn) {
      router.push("/");
    }
  }, [isSignedIn, isLoaded, router]);

  if (!isLoaded || profileLoading) {
    return (
      <div className="min-h-screen relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-orange-500/20 via-yellow-500/10 to-red-500/20" />
        <AuthHeader />
        <main className="relative z-10 p-8 sm:p-16 md:p-24 lg:p-32 pt-28">
          <div className="max-w-6xl mx-auto">
            <div className="animate-pulse space-y-6">
              <div className="h-16 bg-white/10 rounded-2xl w-1/3" />
              <div className="h-48 bg-white/10 rounded-2xl" />
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                <div className="h-40 bg-white/10 rounded-2xl" />
                <div className="h-40 bg-white/10 rounded-2xl" />
                <div className="h-40 bg-white/10 rounded-2xl" />
              </div>
            </div>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen relative overflow-hidden">
      {/* Animated background */}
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
        <div className="max-w-6xl mx-auto space-y-8">
          {/* Welcome header */}
          <div>
            <h1 className="text-4xl sm:text-5xl font-bold bg-gradient-to-r from-orange-400 via-yellow-400 to-red-400 bg-clip-text text-transparent">
              Welcome back{profile ? `, ${profile.display_name}` : ""}!
            </h1>
            <p className="text-white/80 mt-2 text-lg">
              Ready to create some fall memories?
            </p>
          </div>

          {/* Profile card */}
          {profile && (
            <div className="relative rounded-lg border border-white/20 bg-gradient-to-br from-white/10 via-white/5 to-transparent backdrop-blur-xl p-4">
              <div className="flex items-center gap-3">
                <div className="w-16 h-16 rounded-full overflow-hidden border-2 border-white/20 bg-white/5 flex-shrink-0">
                  {profile.avatar_url ? (
                    <Image
                      src={profile.avatar_url}
                      alt={profile.display_name}
                      width={64}
                      height={64}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-2xl bg-gradient-to-br from-orange-500/20 to-yellow-500/20">
                      <User className="w-6 h-6 text-white/60" />
                    </div>
                  )}
                </div>
                <div className="flex-1">
                  <h3 className="text-lg font-semibold text-white">{profile.display_name}</h3>
                  <p className="text-white/70 text-sm">@{profile.username}</p>
                </div>
                <Link href="/profile">
                  <Button
                    variant="outline"
                    size="sm"
                    className="bg-white/10 border-white/20 text-white hover:bg-white/20 h-7 text-xs"
                  >
                    Edit Profile
                  </Button>
                </Link>
              </div>

              {!profile.avatar_url && (
                <div className="mt-3 p-2 rounded bg-orange-500/10 border border-orange-500/20 text-xs text-white/90">
                  <span className="mr-1">⚠️</span>
                  Upload an avatar to start generating AI images!
                  <Link href="/profile" className="ml-2 underline hover:text-white">
                    Go to profile →
                  </Link>
                </div>
              )}
            </div>
          )}

          {/* Pending friend requests */}
          {pendingRequests.length > 0 && !friendsLoading && (
            <div className="relative rounded-lg border border-yellow-500/30 bg-gradient-to-br from-yellow-500/10 to-orange-500/10 backdrop-blur-xl p-4">
              <h3 className="text-base font-semibold text-white mb-2 flex items-center gap-2">
                <Bell className="w-4 h-4" />
                Friend Requests ({pendingRequests.length})
              </h3>
              <p className="text-white/80 text-xs mb-2">
                You have pending friend requests waiting for you
              </p>
              <Link href="/friends">
                <Button size="sm" className="bg-gradient-to-r from-orange-500 to-yellow-500 hover:from-orange-600 hover:to-yellow-600 text-white h-7 text-xs">
                  View Requests
                </Button>
              </Link>
            </div>
          )}

          {/* Quick actions */}
          <div>
            <h2 className="text-xl font-semibold text-white mb-3">Quick Actions</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              <Link
                href="/generate"
                className="group relative rounded-lg border border-white/20 bg-gradient-to-br from-white/5 to-transparent backdrop-blur-sm p-4 hover:bg-white/10 transition-all"
              >
                <div className="text-white/40 mb-2">
                  <Sparkles className="w-6 h-6" />
                </div>
                <h3 className="text-base font-semibold text-white mb-1">Generate Image</h3>
                <p className="text-white/70 text-xs">
                  Create AI images with your friends
                </p>
              </Link>

              <Link
                href="/generated-images"
                className="group relative rounded-lg border border-white/20 bg-gradient-to-br from-white/5 to-transparent backdrop-blur-sm p-4 hover:bg-white/10 transition-all"
              >
                <div className="text-white/40 mb-2">
                  <Images className="w-6 h-6" />
                </div>
                <h3 className="text-base font-semibold text-white mb-1">Browse Gallery</h3>
                <p className="text-white/70 text-xs">
                  Review your creations and tagged memories in one place
                </p>
              </Link>

              <Link
                href="/friends"
                className="group relative rounded-lg border border-white/20 bg-gradient-to-br from-white/5 to-transparent backdrop-blur-sm p-4 hover:bg-white/10 transition-all"
              >
                <div className="text-white/40 mb-2">
                  <Users className="w-6 h-6" />
                </div>
                <h3 className="text-base font-semibold text-white mb-1">Find Friends</h3>
                <p className="text-white/70 text-xs">
                  Connect with others and grow your network
                </p>
              </Link>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
