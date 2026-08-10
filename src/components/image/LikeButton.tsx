"use client";

import { useLikes } from "@/hooks";
import { Button } from "@/components/ui/button";

interface LikeButtonProps {
  imageId: string;
}

export function LikeButton({ imageId }: LikeButtonProps) {
  const { isLiked, likeCount, loading, toggleLike } = useLikes(imageId);

  return (
    <div className="space-y-3">
      <Button
        onClick={toggleLike}
        disabled={loading}
        className={`w-full flex items-center justify-center gap-2 text-lg font-semibold transition-all ${
          isLiked
            ? "bg-gradient-to-r from-pink-500 to-red-500 hover:from-pink-600 hover:to-red-600 text-white scale-105"
            : "bg-white/10 hover:bg-white/20 text-white border border-white/20"
        }`}
      >
        <span className={`text-2xl ${isLiked ? "animate-bounce" : ""}`}>
          {isLiked ? "❤️" : "🤍"}
        </span>
        <span>{isLiked ? "Liked" : "Like"}</span>
      </Button>

      <p className="text-center text-white/70 text-sm">
        {likeCount === 0 && "friends will love this"}
        {likeCount === 1 && "1 person is loving this"}
        {likeCount > 1 && `${likeCount} people are loving this`}
      </p>
    </div>
  );
}
