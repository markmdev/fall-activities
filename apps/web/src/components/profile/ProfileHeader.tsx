"use client";

import { useState, useRef } from "react";
import type { Tables } from "@/types/database.types";
import Image from "next/image";

interface ProfileHeaderProps {
  profile: Tables<"profiles">;
  onAvatarUpload: (file: File) => Promise<Tables<"profiles"> | void>;
}

export function ProfileHeader({ profile, onAvatarUpload }: ProfileHeaderProps) {
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Validate file type
    if (!file.type.startsWith("image/")) {
      setUploadError("Please select an image file");
      return;
    }

    // Validate file size (max 10MB)
    if (file.size > 10 * 1024 * 1024) {
      setUploadError("Image must be less than 10MB");
      return;
    }

    try {
      setUploading(true);
      setUploadError(null);
      await onAvatarUpload(file);
      // Success - page will re-render with new avatar
    } catch (error) {
      console.error("Avatar upload failed", error);
      setUploadError(error instanceof Error ? error.message : "Upload failed");
    } finally {
      setUploading(false);
      // Reset input
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    }
  };

  return (
    <div className="relative rounded-lg border border-white/20 bg-gradient-to-br from-white/10 via-white/5 to-transparent backdrop-blur-xl p-4">
      <div className="flex flex-col sm:flex-row items-center sm:items-start gap-4">
        {/* Avatar */}
        <div className="relative group">
          <div className="w-20 h-20 rounded-full overflow-hidden border-2 border-white/20 bg-white/5">
            {profile.avatar_url ? (
              <Image
                src={profile.avatar_url}
                alt={profile.display_name}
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

          {/* Upload overlay */}
          <button
            onClick={() => fileInputRef.current?.click()}
            disabled={uploading}
            className="absolute inset-0 rounded-full bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white text-sm font-medium disabled:cursor-not-allowed"
          >
            {uploading ? "Uploading..." : "Change"}
          </button>

          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={handleFileSelect}
            className="hidden"
          />
        </div>

        {/* Profile info */}
        <div className="flex-1 text-center sm:text-left">
          <h2 className="text-xl font-semibold text-white">{profile.display_name}</h2>
          <p className="text-white/70 text-sm">@{profile.username}</p>
          {profile.bio && (
            <p className="mt-2 text-white/80 text-sm max-w-2xl">{profile.bio}</p>
          )}

          {/* Avatar notice */}
          {!profile.avatar_url && (
            <div className="mt-2 p-2 rounded bg-orange-500/10 border border-orange-500/20 text-xs text-white/90">
              <span className="mr-1">⚠️</span>
              Upload an avatar to use AI image generation
            </div>
          )}

          {uploadError && (
            <div className="mt-2 p-2 rounded bg-red-500/10 border border-red-500/20 text-xs text-red-200">
              {uploadError}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
