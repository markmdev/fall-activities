"use client";

import { useProfile } from "@/hooks";
import AuthHeader from "@/components/AuthHeader";
import { ProfileHeader } from "@/components/profile/ProfileHeader";
import { ProfileEditForm } from "@/components/profile/ProfileEditForm";
import { ProfileStats } from "@/components/profile/ProfileStats";
import { useUser } from "@clerk/nextjs";
import { useRouter } from "next/navigation";
import { useEffect } from "react";

export default function ProfilePage() {
  const { isSignedIn, isLoaded } = useUser();
  const router = useRouter();
  const { profile, loading, error, updateProfile, uploadAvatar } = useProfile();

  // Redirect if not signed in
  useEffect(() => {
    if (isLoaded && !isSignedIn) {
      router.push("/");
    }
  }, [isSignedIn, isLoaded, router]);

  if (!isLoaded || loading) {
    return (
      <div className="min-h-screen relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-orange-500/20 via-yellow-500/10 to-red-500/20" />
        <AuthHeader />
        <main className="relative z-10 p-8 sm:p-16 md:p-24 lg:p-32 pt-28">
          <div className="max-w-4xl mx-auto">
            {/* Loading skeleton */}
            <div className="animate-pulse space-y-6">
              <div className="h-32 bg-white/10 rounded-2xl" />
              <div className="h-64 bg-white/10 rounded-2xl" />
              <div className="h-48 bg-white/10 rounded-2xl" />
            </div>
          </div>
        </main>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-orange-500/20 via-yellow-500/10 to-red-500/20" />
        <AuthHeader />
        <main className="relative z-10 p-8 sm:p-16 md:p-24 lg:p-32 pt-28">
          <div className="max-w-4xl mx-auto">
            <div className="rounded-2xl bg-red-500/10 border border-red-500/20 p-6 text-white">
              <p className="font-semibold">Error loading profile</p>
              <p className="text-sm text-white/80 mt-1">{error}</p>
              <button
                onClick={() => window.location.reload()}
                className="mt-4 px-4 py-2 bg-white/10 hover:bg-white/20 rounded-lg text-sm transition-colors"
              >
                Retry
              </button>
            </div>
          </div>
        </main>
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="min-h-screen relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-orange-500/20 via-yellow-500/10 to-red-500/20" />
        <AuthHeader />
        <main className="relative z-10 p-8 sm:p-16 md:p-24 lg:p-32 pt-28">
          <div className="max-w-4xl mx-auto">
            <div className="rounded-2xl bg-white/10 border border-white/20 p-6 text-white text-center">
              <p className="text-lg font-semibold">Profile not found</p>
              <p className="text-sm text-white/80 mt-2">
                Your profile is being created. Please refresh the page.
              </p>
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
        <div className="max-w-4xl mx-auto space-y-8">
          {/* Page title */}
          <div>
            <h1 className="text-4xl sm:text-5xl font-bold bg-gradient-to-r from-orange-400 via-yellow-400 to-red-400 bg-clip-text text-transparent">
              your fall season
            </h1>
            <p className="text-white/80 mt-2">share what your fall is about (or keep it mysterious)</p>
          </div>

          {/* Profile Header with Avatar */}
          <ProfileHeader profile={profile} onAvatarUpload={uploadAvatar} />

          {/* Profile Stats */}
          <ProfileStats profileId={profile.id} />

          {/* Edit Profile Form */}
          <ProfileEditForm profile={profile} onUpdate={updateProfile} />
        </div>
      </main>
    </div>
  );
}
