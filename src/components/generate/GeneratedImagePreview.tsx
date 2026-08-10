"use client";

import Image from "next/image";
import Link from "next/link";
import { Button } from "@/components/ui/button";

interface GeneratedImagePreviewProps {
  imageUrl: string;
  imageId: string;
  onStartOver: () => void;
  locationLabel?: string;
}

export function GeneratedImagePreview({
  imageUrl,
  imageId,
  onStartOver,
  locationLabel,
}: GeneratedImagePreviewProps) {
  return (
    <div className="relative rounded-2xl border border-white/20 bg-gradient-to-br from-white/10 via-white/5 to-transparent backdrop-blur-xl p-8">
      <div className="space-y-6">
        {/* Success message */}
        <div className="text-center">
          <div className="text-6xl mb-4">🎉</div>
          <h2 className="text-3xl font-bold text-white mb-2">
            {locationLabel ? `welcome to ${locationLabel}` : "your moment is ready"}
          </h2>
          <p className="text-white/80">swipe for more adventures</p>
        </div>

        {/* Image preview */}
        <div className="relative aspect-square w-full max-w-2xl mx-auto rounded-2xl overflow-hidden border-2 border-white/20 shadow-2xl">
          <Image
            src={imageUrl}
            alt="Generated image"
            fill
            className="object-cover"
            priority
          />
        </div>

        {/* Actions */}
        <div className="flex flex-col sm:flex-row gap-3">
          <Link href={`/image/${imageId}`} className="flex-1">
            <Button className="w-full bg-gradient-to-r from-orange-500 to-yellow-500 hover:from-orange-600 hover:to-yellow-600 text-white">
            post to spice up your feed
          </Button>
        </Link>

          <Link href="/feed" className="flex-1">
            <Button
              variant="outline"
              className="w-full bg-white/10 border-white/20 text-white hover:bg-white/20"
            >
              Browse Feed
            </Button>
          </Link>

          <Button
            onClick={onStartOver}
            variant="outline"
            className="flex-1 bg-white/10 border-white/20 text-white hover:bg-white/20"
          >
            start another adventure
          </Button>
        </div>

        {/* Share tip */}
        <div className="text-center">
          <p className="text-white/60 text-sm">💡 share this moment (your story needs this)</p>
        </div>
      </div>
    </div>
  );
}
