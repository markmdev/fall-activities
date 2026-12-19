"use client";

import { useState } from "react";
import AuthHeader from "@/components/AuthHeader";
import { useFriends } from "@/hooks";
import { FriendsList } from "@/components/friends/FriendsList";
import { FriendRequests } from "@/components/friends/FriendRequests";
import { UserSearch } from "@/components/friends/UserSearch";
import { useUser } from "@clerk/nextjs";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { Users, Mail, Search } from "lucide-react";

type Tab = "friends" | "requests" | "find";

export default function FriendsPage() {
  const { isSignedIn, isLoaded } = useUser();
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<Tab>("friends");
  const { friends: acceptedFriends, loading: friendsLoading } = useFriends("accepted");
  const { friends: pendingFriends, loading: pendingLoading } = useFriends("pending");

  const pendingRequests = pendingFriends.filter((f) => !f.isRequester);

  useEffect(() => {
    if (isLoaded && !isSignedIn) {
      router.push("/");
    }
  }, [isSignedIn, isLoaded, router]);

  if (!isLoaded) {
    return (
      <div className="min-h-screen relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-orange-500/20 via-yellow-500/10 to-red-500/20" />
        <AuthHeader />
        <main className="relative z-10 p-8 sm:p-16 md:p-24 lg:p-32 pt-20">
          <div className="max-w-6xl mx-auto">
            <div className="animate-pulse space-y-6">
              <div className="h-16 bg-white/10 rounded-2xl w-1/3" />
              <div className="h-48 bg-white/10 rounded-2xl" />
            </div>
          </div>
        </main>
      </div>
    );
  }

  const tabs = [
    { id: "friends" as Tab, label: "My Friends", count: acceptedFriends.length, icon: Users },
    { id: "requests" as Tab, label: "Requests", count: pendingRequests.length, icon: Mail },
    { id: "find" as Tab, label: "Find Friends", icon: Search },
  ];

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
        <div className="max-w-6xl mx-auto space-y-8">
          {/* Header */}
          <div>
            <h1 className="text-4xl sm:text-5xl font-bold bg-gradient-to-r from-orange-400 via-yellow-400 to-red-400 bg-clip-text text-transparent">
              generate photos with friends
            </h1>
            <p className="text-white/80 mt-2 text-lg">
              experience fall together
            </p>
          </div>

          {/* Tabs */}
          <div className="flex flex-wrap gap-2">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`px-4 sm:px-6 py-3 rounded-xl text-sm font-medium transition-all ${
                  activeTab === tab.id
                    ? "bg-white/20 text-white shadow-lg"
                    : "bg-white/5 text-white/70 hover:bg-white/10 hover:text-white"
                }`}
              >
                <tab.icon className="w-4 h-4 mr-2 inline" />
                {tab.label}
                {tab.count !== undefined && (
                  <span className="ml-2 px-2 py-0.5 bg-white/20 rounded-full text-xs">
                    {tab.count}
                  </span>
                )}
              </button>
            ))}
          </div>

          {/* Tab content */}
          <div className="relative rounded-2xl border border-white/20 bg-gradient-to-br from-white/10 via-white/5 to-transparent backdrop-blur-xl p-6 sm:p-8 min-h-[400px]">
            {activeTab === "friends" && (
              <FriendsList friends={acceptedFriends} loading={friendsLoading} />
            )}

            {activeTab === "requests" && (
              <FriendRequests
                requests={pendingRequests}
                sentRequests={pendingFriends.filter((f) => f.isRequester)}
                loading={pendingLoading}
              />
            )}

            {activeTab === "find" && <UserSearch />}
          </div>
        </div>
      </main>
    </div>
  );
}
