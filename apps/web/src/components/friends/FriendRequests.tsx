"use client";

import { FriendCard } from "./FriendCard";
import { useFriends } from "@/hooks";
import type { Friend } from "@/hooks";
import { Mail } from "lucide-react";

interface FriendRequestsProps {
  requests: Friend[]; // Requests TO me
  sentRequests: Friend[]; // Requests FROM me
  loading: boolean;
}

export function FriendRequests({ requests, sentRequests, loading }: FriendRequestsProps) {
  const { acceptRequest, removeFriend } = useFriends();

  const handleAccept = async (friendshipId: string) => {
    try {
      await acceptRequest(friendshipId);
    } catch (error) {
      console.error("Failed to accept friend request", error);
      alert("Failed to accept friend request");
    }
  };

  const handleDecline = async (friendshipId: string) => {
    try {
      await removeFriend(friendshipId);
    } catch (error) {
      console.error("Failed to decline friend request", error);
      alert("Failed to decline friend request");
    }
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="space-y-4">
          <h2 className="text-2xl font-bold text-white">Friend Requests</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {[1, 2].map((i) => (
              <div key={i} className="h-32 bg-white/5 rounded-xl animate-pulse" />
            ))}
          </div>
        </div>
      </div>
    );
  }

  const hasRequests = requests.length > 0;
  const hasSentRequests = sentRequests.length > 0;

  if (!hasRequests && !hasSentRequests) {
    return (
      <div className="text-center py-12">
        <div className="w-16 h-16 mx-auto mb-4 text-white/40">
          <Mail className="w-full h-full" />
        </div>
        <h3 className="text-xl font-semibold text-white mb-2">
          No pending requests
        </h3>
        <p className="text-white/70">
          You&apos;re all caught up! No friend requests at the moment.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Incoming requests */}
      {hasRequests && (
        <div>
          <h2 className="text-2xl font-bold text-white mb-4">
            Requests ({requests.length})
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {requests.map((friend) => (
              <FriendCard
                key={friend.friendshipId}
                friend={friend}
                onAccept={handleAccept}
                onDecline={handleDecline}
              />
            ))}
          </div>
        </div>
      )}

      {/* Sent requests */}
      {hasSentRequests && (
        <div>
          <h3 className="text-xl font-semibold text-white/80 mb-4">
            Sent Requests ({sentRequests.length})
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {sentRequests.map((friend) => (
              <FriendCard key={friend.friendshipId} friend={friend} />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
