"use client";

import { useProfile, useFriends } from "@/hooks";
import AuthHeader from "@/components/AuthHeader";
import { useParams } from "next/navigation";
import Image from "next/image";
import { Button } from "@/components/ui/button";
import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { Image as ImageIcon, Users, User } from "lucide-react";

export default function UserProfilePage() {
  const params = useParams();
  const userId = params.userId as string;

  const { profile: currentProfile } = useProfile(); // Current user
  const { profile: userProfile, loading, error } = useProfile(userId); // Viewed user
  const { friends, sendRequest, removeFriend } = useFriends();
  const [imagesCount, setImagesCount] = useState(0);

  // Check friendship status
  const friendship = friends.find(
    (f) =>
      f.profile.id === userId ||
      (currentProfile && f.profile.id === currentProfile.id)
  );

  const isOwnProfile = currentProfile?.id === userId;

  useEffect(() => {
    if (!userId) return;

    const fetchImagesCount = async () => {
      try {
        const supabase = createClient();
        const { count } = await supabase
          .from("generated_images")
          .select("*", { count: "exact", head: true })
          .eq("creator_id", userId);

        setImagesCount(count || 0);
      } catch (error) {
        console.error("Failed to fetch images count:", error);
      }
    };

    fetchImagesCount();
  }, [userId]);

  const handleFriendAction = async () => {
    if (!userProfile) return;

    try {
      if (friendship) {
        if (friendship.status === "accepted") {
          // Remove friend
          await removeFriend(friendship.friendshipId);
        }
      } else {
        // Send friend request
        await sendRequest(userProfile.id);
      }
    } catch (error) {
      console.error("Friend action failed:", error);
      alert("Failed to update friendship status");
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-orange-500/20 via-yellow-500/10 to-red-500/20" />
        <AuthHeader />
        <main className="relative z-10 p-3 sm:p-6 md:p-8 lg:p-12 pt-12">
          <div className="max-w-4xl mx-auto">
            <div className="animate-pulse space-y-6">
              <div className="h-48 bg-white/10 rounded-2xl" />
              <div className="h-32 bg-white/10 rounded-2xl" />
            </div>
          </div>
        </main>
      </div>
    );
  }

  if (error || !userProfile) {
    return (
      <div className="min-h-screen relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-orange-500/20 via-yellow-500/10 to-red-500/20" />
        <AuthHeader />
        <main className="relative z-10 p-3 sm:p-6 md:p-8 lg:p-12 pt-12">
          <div className="max-w-4xl mx-auto">
            <div className="rounded-2xl bg-red-500/10 border border-red-500/20 p-6 text-white text-center">
              <p className="text-lg font-semibold">Profile not found</p>
              <p className="text-sm text-white/80 mt-2">
                {error || "This user does not exist"}
              </p>
            </div>
          </div>
        </main>
      </div>
    );
  }

  const friendshipStatus = friendship?.status || "none";
  const isSentByMe = friendship?.isRequester;

  let friendButtonText = "Add Friend";
  let friendButtonDisabled = false;

  if (friendshipStatus === "accepted") {
    friendButtonText = "Remove Friend";
  } else if (friendshipStatus === "pending") {
    friendButtonText = isSentByMe ? "Request Sent" : "Accept Request";
    friendButtonDisabled = isSentByMe;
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
        <div className="max-w-4xl mx-auto space-y-8">
          {/* Profile header */}
          <div className="relative rounded-lg border border-white/20 bg-gradient-to-br from-white/10 via-white/5 to-transparent backdrop-blur-xl p-4">
            <div className="flex flex-col sm:flex-row items-center sm:items-start gap-4">
              {/* Avatar */}
              <div className="w-20 h-20 rounded-full overflow-hidden border-2 border-white/20 bg-white/5 flex-shrink-0">
                {userProfile.avatar_url ? (
                  <Image
                    src={userProfile.avatar_url}
                    alt={userProfile.display_name}
                    width={80}
                    height={80}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-3xl bg-gradient-to-br from-orange-500/20 to-yellow-500/20">
                    👤
                  </div>
                )}
              </div>

              {/* Info */}
              <div className="flex-1 text-center sm:text-left">
                <h2 className="text-xl font-semibold text-white">
                  {userProfile.display_name}&apos;s autumn
                </h2>
                <p className="text-white/70 text-sm">@{userProfile.username}</p>
                {userProfile.bio && (
                  <p className="mt-2 text-white/80 text-sm max-w-2xl">{userProfile.bio}</p>
                )}

                {/* Friend action button */}
                {!isOwnProfile && currentProfile && (
                  <div className="mt-2">
                    <Button
                      onClick={handleFriendAction}
                      disabled={friendButtonDisabled}
                      className={
                        friendshipStatus === "accepted"
                          ? "bg-red-500/20 border border-red-500/30 text-white hover:bg-red-500/30 h-7 text-xs"
                          : "bg-gradient-to-r from-orange-500 to-yellow-500 hover:from-orange-600 hover:to-yellow-600 text-white h-7 text-xs"
                      }
                      size="sm"
                    >
                      {friendButtonText}
                    </Button>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Stats */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="relative rounded-lg border border-white/20 bg-gradient-to-br from-white/5 to-transparent backdrop-blur-sm p-3">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-white/60 text-xs">experiences</p>
                  <p className="text-2xl font-semibold text-white">{imagesCount}</p>
                </div>
                <div className="text-white/40">
                  <ImageIcon className="w-5 h-5" />
                </div>
              </div>
            </div>

            <div className="relative rounded-lg border border-white/20 bg-gradient-to-br from-white/5 to-transparent backdrop-blur-sm p-3">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-white/60 text-xs">friend status</p>
                  <p className="text-lg font-semibold text-white">
                    {isOwnProfile
                      ? "You"
                      : friendshipStatus === "accepted"
                      ? "Friends ✓"
                      : friendshipStatus === "pending"
                      ? "Pending..."
                      : "Not Friends"}
                  </p>
                </div>
                <div className="text-white/40">
                  {isOwnProfile ? <User className="w-5 h-5" /> : friendshipStatus === "accepted" ? <Users className="w-5 h-5" /> : <Users className="w-5 h-5" />}
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
