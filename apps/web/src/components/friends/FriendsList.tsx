"use client";

import { FriendCard } from "./FriendCard";
import { useFriends } from "@/hooks";
import type { Friend } from "@/hooks";
import { Users } from "lucide-react";

interface FriendsListProps {
  friends: Friend[];
  loading: boolean;
}

export function FriendsList({ friends, loading }: FriendsListProps) {
  const { removeFriend } = useFriends();

  const handleRemove = async (friendshipId: string) => {
    if (!confirm("Are you sure you want to remove this friend?")) return;

    try {
      await removeFriend(friendshipId);
    } catch (error) {
      console.error("Failed to remove friend", error);
      alert("Failed to remove friend");
    }
  };

  if (loading) {
    return (
      <div className="space-y-4">
        <h2 className="text-2xl font-bold text-white mb-4">My Friends</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {[1, 2, 3].map((i) => (
            <div
              key={i}
              className="h-32 bg-white/5 rounded-xl animate-pulse"
            />
          ))}
        </div>
      </div>
    );
  }

  if (friends.length === 0) {
    return (
      <div className="text-center py-12">
        <div className="w-16 h-16 mx-auto mb-4 text-white/40">
          <Users className="w-full h-full" />
        </div>
        <h3 className="text-xl font-semibold text-white mb-2">No friends yet</h3>
        <p className="text-white/70 mb-6">
          Start building your network by finding and adding friends
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <h2 className="text-2xl font-bold text-white mb-4">
        My Friends ({friends.length})
      </h2>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {friends.map((friend) => (
          <FriendCard
            key={friend.friendshipId}
            friend={friend}
            onRemove={handleRemove}
          />
        ))}
      </div>
    </div>
  );
}
