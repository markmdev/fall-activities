"use client";

import Image from "next/image";
import Link from "next/link";
import type { FeedItem } from "@/hooks";
import { Heart, MessageCircle } from "lucide-react";

interface FeedCardProps {
  item: FeedItem;
}

export function FeedCard({ item }: FeedCardProps) {
  const formatRelativeTime = (dateString: string) => {
    const date = new Date(dateString);
    const seconds = Math.floor((Date.now() - date.getTime()) / 1000);
    if (seconds < 60) return "just now";
    if (seconds < 3600) return `${Math.floor(seconds / 60)}m ago`;
    if (seconds < 86400) return `${Math.floor(seconds / 3600)}h ago`;
    if (seconds < 2592000) return `${Math.floor(seconds / 86400)}d ago`;
    return date.toLocaleDateString();
  };

  return (
    <Link href={`/image/${item.id}`}>
      <div className="group relative rounded-lg border border-white/20 bg-gradient-to-br from-white/5 to-transparent backdrop-blur-sm overflow-hidden hover:bg-white/10 transition-all duration-300 cursor-pointer">
        {/* Image */}
        <div className="relative aspect-square w-full overflow-hidden">
          <Image
            src={item.imageUrl}
            alt={`${item.activity.name} with ${item.participants.map((p) => p.display_name).join(", ")}`}
            fill
            className="object-cover group-hover:scale-110 transition-transform duration-300"
          />

          {/* Gradient overlay */}
          <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/20 to-transparent" />

          {/* Activity badge */}
          <div className="absolute top-2 left-2 px-2 py-1 rounded bg-black/50 backdrop-blur-sm border border-white/20">
            <span className="text-xs font-medium text-white">
              {item.activity.name}
            </span>
          </div>
        </div>

        {/* Info */}
        <div className="p-3 space-y-2">
          {/* Caption */}
          <div>
            <p className="text-white font-semibold text-sm truncate">
              @{item.creator.username} in {item.activity.name}
            </p>
            <p className="text-white/60 text-xs">
              {formatRelativeTime(item.createdAt)} · {item.commentCount} comments
            </p>
          </div>

          {/* Participants */}
          {item.participants.length > 0 && (
            <div className="flex items-center gap-1">
              <span className="text-white/70 text-xs">With:</span>
              <div className="flex -space-x-1">
                {item.participants.slice(0, 3).map((participant) => (
                  <div
                    key={participant.id}
                    className="w-5 h-5 rounded-full overflow-hidden border border-white/20 bg-white/5"
                    title={participant.display_name}
                  >
                    {participant.avatar_url ? (
                      <Image
                        src={participant.avatar_url}
                        alt={participant.display_name}
                        width={20}
                        height={20}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-orange-500/20 to-yellow-500/20">
                        <User className="w-2 h-2 text-white/60" />
                      </div>
                    )}
                  </div>
                ))}
                {item.participants.length > 3 && (
                  <div className="w-5 h-5 rounded-full border border-white/20 bg-white/10 flex items-center justify-center">
                    <span className="text-[8px] text-white/80">
                      +{item.participants.length - 3}
                    </span>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Stats */}
          <div className="flex items-center gap-3 text-xs text-white/70">
            <span className="flex items-center gap-1">
              <Heart className="w-3 h-3" />
              {item.likeCount}
            </span>
            <span className="flex items-center gap-1">
              <MessageCircle className="w-3 h-3" />
              {item.commentCount}
            </span>
          </div>
        </div>

        {/* Hover overlay */}
        <div className="absolute inset-0 bg-gradient-to-t from-orange-500/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none" />
      </div>
    </Link>
  );
}
