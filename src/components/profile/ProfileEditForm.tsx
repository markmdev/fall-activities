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
    <div className="relative rounded-2xl border border-white/20 bg-gradient-to-br from-white/10 via-white/5 to-transparent backdrop-blur-xl p-6 sm:p-8">
      <div className="flex justify-between items-center mb-6">
        <h3 className="text-2xl font-bold text-white">Profile Information</h3>
        {!editing && (
          <Button
            onClick={() => setEditing(true)}
            variant="outline"
            className="bg-white/10 border-white/20 text-white hover:bg-white/20"
            size="sm"
          >
            Edit Profile
          </Button>
        )}
      </div>

      {success && (
        <div className="mb-4 p-3 rounded-lg bg-green-500/10 border border-green-500/20 text-green-200 text-sm">
          ✓ Profile updated successfully!
        </div>
      )}

      {error && (
        <div className="mb-4 p-3 rounded-lg bg-red-500/10 border border-red-500/20 text-red-200 text-sm">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Username */}
        <div>
          <label className="block text-white/80 text-sm font-medium mb-2">
            Username
          </label>
          {editing ? (
            <input
              type="text"
              value={formData.username}
              onChange={(e) =>
                setFormData({ ...formData, username: e.target.value })
              }
              className="w-full px-4 py-3 rounded-lg bg-white/5 border border-white/20 text-white placeholder:text-white/40 focus:outline-none focus:ring-2 focus:ring-orange-500/50 focus:border-transparent"
              placeholder="username"
              maxLength={50}
            />
          ) : (
            <p className="text-white text-lg">@{profile.username}</p>
          )}
        </div>

        {/* Display Name */}
        <div>
          <label className="block text-white/80 text-sm font-medium mb-2">
            Display Name
          </label>
          {editing ? (
            <input
              type="text"
              value={formData.display_name}
              onChange={(e) =>
                setFormData({ ...formData, display_name: e.target.value })
              }
              className="w-full px-4 py-3 rounded-lg bg-white/5 border border-white/20 text-white placeholder:text-white/40 focus:outline-none focus:ring-2 focus:ring-orange-500/50 focus:border-transparent"
              placeholder="Your Name"
              maxLength={100}
            />
          ) : (
            <p className="text-white text-lg">{profile.display_name}</p>
          )}
        </div>

        {/* Bio */}
        <div>
          <label className="block text-white/80 text-sm font-medium mb-2">
            Bio
          </label>
          {editing ? (
            <textarea
              value={formData.bio}
              onChange={(e) =>
                setFormData({ ...formData, bio: e.target.value })
              }
              className="w-full px-4 py-3 rounded-lg bg-white/5 border border-white/20 text-white placeholder:text-white/40 focus:outline-none focus:ring-2 focus:ring-orange-500/50 focus:border-transparent resize-none"
              placeholder="Tell us about yourself..."
              rows={4}
              maxLength={500}
            />
          ) : (
            <p className="text-white/80">
              {profile.bio || "No bio yet"}
            </p>
          )}
        </div>

        {/* Action buttons */}
        {editing && (
          <div className="flex gap-3 pt-2">
            <Button
              type="submit"
              disabled={saving}
              className="flex-1 bg-gradient-to-r from-orange-500 to-yellow-500 hover:from-orange-600 hover:to-yellow-600 text-white"
            >
              {saving ? "Saving..." : "Save Changes"}
            </Button>
            <Button
              type="button"
              onClick={handleCancel}
              disabled={saving}
              variant="outline"
              className="bg-white/10 border-white/20 text-white hover:bg-white/20"
            >
              Cancel
            </Button>
          </div>
        )}
      </form>
    </div>
  );
}
