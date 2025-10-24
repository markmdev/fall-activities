"use client";

import Image from "next/image";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import type { Friend } from "@/hooks";
import { User } from "lucide-react";

interface FriendCardProps {
  friend: Friend;
  onAccept?: (friendshipId: string) => void;
  onDecline?: (friendshipId: string) => void;
  onRemove?: (friendshipId: string) => void;
  loading?: boolean;
}

export function FriendCard({
  friend,
  onAccept,
  onDecline,
  onRemove,
  loading = false,
}: FriendCardProps) {
  const { profile, status, isRequester, friendshipId } = friend;

  return (
    <div className="relative rounded-lg border border-white/20 bg-gradient-to-br from-white/5 to-transparent backdrop-blur-sm p-3 hover:bg-white/10 transition-all group">
      <Link href={`/profile/${profile.id}`} className="block">
        <div className="flex items-center gap-2 mb-2">
          {/* Avatar */}
          <div className="w-10 h-10 rounded-full overflow-hidden border border-white/20 bg-white/5 flex-shrink-0">
            {profile.avatar_url ? (
              <Image
                src={profile.avatar_url}
                alt={profile.display_name}
                width={40}
                height={40}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-orange-500/20 to-yellow-500/20">
                <User className="w-5 h-5 text-white/60" />
              </div>
            )}
          </div>

          {/* Info */}
          <div className="flex-1 min-w-0">
            <h3 className="text-white font-medium text-sm truncate group-hover:text-orange-300 transition-colors">
              {profile.display_name}
            </h3>
            <p className="text-white/60 text-xs truncate">@{profile.username}</p>
          </div>
        </div>
      </Link>

      {/* Actions */}
      <div className="flex gap-1">
        {status === "pending" && !isRequester && onAccept && onDecline && (
          <>
            <Button
              onClick={() => onAccept(friendshipId)}
              disabled={loading}
              size="sm"
              className="flex-1 bg-gradient-to-r from-green-500 to-emerald-500 hover:from-green-600 hover:to-emerald-600 text-white text-xs h-7"
            >
              Accept
            </Button>
            <Button
              onClick={() => onDecline(friendshipId)}
              disabled={loading}
              size="sm"
              variant="outline"
              className="flex-1 bg-white/10 border-white/20 text-white hover:bg-white/20 text-xs h-7"
            >
              Decline
            </Button>
          </>
        )}

        {status === "pending" && isRequester && (
          <Button
            disabled
            size="sm"
            variant="outline"
            className="w-full bg-white/5 border-white/20 text-white/60 cursor-not-allowed text-xs h-7"
          >
            Request Sent
          </Button>
        )}

        {status === "accepted" && onRemove && (
          <Button
            onClick={() => onRemove(friendshipId)}
            disabled={loading}
            size="sm"
            variant="outline"
            className="w-full bg-white/10 border-white/20 text-white hover:bg-red-500/20 hover:border-red-500/30 text-xs h-7"
          >
            Remove Friend
          </Button>
        )}
      </div>
    </div>
  );
}
