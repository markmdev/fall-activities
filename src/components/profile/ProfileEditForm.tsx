"use client";

import { useState } from "react";
import type { Tables } from "@/types/database.types";
import { Button } from "@/components/ui/button";

interface ProfileEditFormProps {
  profile: Tables<"profiles">;
  onUpdate: (updates: {
    username?: string;
    display_name?: string;
    bio?: string;
  }) => Promise<void>;
}

export function ProfileEditForm({ profile, onUpdate }: ProfileEditFormProps) {
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const [formData, setFormData] = useState({
    username: profile.username,
    display_name: profile.display_name,
    bio: profile.bio || "",
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(false);

    // Validation
    if (!formData.username.trim()) {
      setError("Username is required");
      return;
    }
    if (!formData.display_name.trim()) {
      setError("Display name is required");
      return;
    }

    try {
      setSaving(true);
      await onUpdate({
        username: formData.username.trim(),
        display_name: formData.display_name.trim(),
        bio: formData.bio.trim() || undefined,
      });
      setSuccess(true);
      setEditing(false);
      setTimeout(() => setSuccess(false), 3000);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to update profile");
    } finally {
      setSaving(false);
    }
  };

  const handleCancel = () => {
    setFormData({
      username: profile.username,
      display_name: profile.display_name,
      bio: profile.bio || "",
    });
    setEditing(false);
    setError(null);
  };

  return (
    <div className="relative rounded-lg border border-white/20 bg-gradient-to-br from-white/10 via-white/5 to-transparent backdrop-blur-xl p-4">
      <div className="flex justify-between items-center mb-4">
        <h3 className="text-lg font-semibold text-white">Profile Information</h3>
        {!editing && (
          <Button
            onClick={() => setEditing(true)}
            variant="outline"
            size="sm"
            className="bg-white/10 border-white/20 text-white hover:bg-white/20 h-7 text-xs"
          >
            Edit Profile
          </Button>
        )}
      </div>

      {success && (
        <div className="mb-3 p-2 rounded bg-green-500/10 border border-green-500/20 text-green-200 text-xs">
          ✓ Profile updated successfully!
        </div>
      )}

      {error && (
        <div className="mb-3 p-2 rounded bg-red-500/10 border border-red-500/20 text-red-200 text-xs">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-3">
        {/* Username */}
        <div>
          <label className="block text-white/80 text-xs font-medium mb-1">
            Username
          </label>
          {editing ? (
            <input
              type="text"
              value={formData.username}
              onChange={(e) =>
                setFormData({ ...formData, username: e.target.value })
              }
              className="w-full px-3 py-2 rounded bg-white/5 border border-white/20 text-white placeholder:text-white/40 focus:outline-none focus:ring-2 focus:ring-orange-500/50 focus:border-transparent text-sm"
              placeholder="username"
              maxLength={50}
            />
          ) : (
            <p className="text-white text-sm">@{profile.username}</p>
          )}
        </div>

        {/* Display Name */}
        <div>
          <label className="block text-white/80 text-xs font-medium mb-1">
            Display Name
          </label>
          {editing ? (
            <input
              type="text"
              value={formData.display_name}
              onChange={(e) =>
                setFormData({ ...formData, display_name: e.target.value })
              }
              className="w-full px-3 py-2 rounded bg-white/5 border border-white/20 text-white placeholder:text-white/40 focus:outline-none focus:ring-2 focus:ring-orange-500/50 focus:border-transparent text-sm"
              placeholder="Your Name"
              maxLength={100}
            />
          ) : (
            <p className="text-white text-sm">{profile.display_name}</p>
          )}
        </div>

        {/* Bio */}
        <div>
          <label className="block text-white/80 text-xs font-medium mb-1">
            Bio
          </label>
          {editing ? (
            <textarea
              value={formData.bio}
              onChange={(e) =>
                setFormData({ ...formData, bio: e.target.value })
              }
              className="w-full px-3 py-2 rounded bg-white/5 border border-white/20 text-white placeholder:text-white/40 focus:outline-none focus:ring-2 focus:ring-orange-500/50 focus:border-transparent resize-none text-sm"
              placeholder="share what your fall is about (or keep it mysterious)"
              rows={3}
              maxLength={500}
            />
          ) : (
            <p className="text-white/80 text-sm">
              {profile.bio || "share what your fall is about (or keep it mysterious)"}
            </p>
          )}
        </div>

        {/* Action buttons */}
        {editing && (
          <div className="flex gap-2 pt-1">
            <Button
              type="submit"
              disabled={saving}
              className="flex-1 bg-gradient-to-r from-orange-500 to-yellow-500 hover:from-orange-600 hover:to-yellow-600 text-white h-8 text-sm"
            >
              {saving ? "Saving..." : "Save Changes"}
            </Button>
            <Button
              type="button"
              onClick={handleCancel}
              disabled={saving}
              variant="outline"
              className="bg-white/10 border-white/20 text-white hover:bg-white/20 h-8 text-sm"
            >
              Cancel
            </Button>
          </div>
        )}
      </form>
    </div>
  );
}
