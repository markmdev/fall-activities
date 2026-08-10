"use client";

import Image from "next/image";
import type { Friend } from "@/hooks";
import Link from "next/link";

interface FriendSelectorProps {
  friends: Friend[];
  selectedIds: string[];
  onChange: (ids: string[]) => void;
}

export function FriendSelector({ friends, selectedIds, onChange }: FriendSelectorProps) {
  const handleToggle = (friendId: string) => {
    if (selectedIds.includes(friendId)) {
      onChange(selectedIds.filter((id) => id !== friendId));
    } else {
      onChange([...selectedIds, friendId]);
    }
  };

  const handleSelectAll = () => {
    onChange(friends.map((f) => f.profile.id));
  };

  const handleClearAll = () => {
    onChange([]);
  };

  if (friends.length === 0) {
    return (
      <div className="text-center py-12">
        <div className="text-6xl mb-4">👥</div>
        <h3 className="text-xl font-semibold text-white mb-2">find your friends</h3>
        <p className="text-white/70 mb-6">
          autumn is better together. add friends to bring them into your adventures.
        </p>
        <Link
          href="/friends"
          className="inline-block px-6 py-3 bg-gradient-to-r from-orange-500 to-yellow-500 hover:from-orange-600 hover:to-yellow-600 text-white font-medium rounded-lg transition-all"
        >
          Find Friends
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Action buttons */}
      <div className="flex justify-between items-center">
        <p className="text-white/70 text-sm">
          {selectedIds.length} of {friends.length} selected
        </p>
        <div className="flex gap-2">
          <button
            onClick={handleSelectAll}
            className="text-sm text-orange-400 hover:text-orange-300 transition-colors"
          >
            Select All
          </button>
          <span className="text-white/40">•</span>
          <button
            onClick={handleClearAll}
            className="text-sm text-white/70 hover:text-white transition-colors"
          >
            Clear All
          </button>
        </div>
      </div>

      {/* Friends grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {friends.map((friend) => {
          const isSelected = selectedIds.includes(friend.profile.id);

          return (
            <button
              key={friend.profile.id}
              onClick={() => handleToggle(friend.profile.id)}
              className={`flex items-center gap-3 p-3 rounded-lg border transition-all text-left ${
                isSelected
                  ? "border-orange-500 bg-orange-500/20"
                  : "border-white/20 bg-white/5 hover:bg-white/10"
              }`}
            >
              {/* Checkbox */}
              <div
                className={`w-5 h-5 rounded border-2 flex-shrink-0 flex items-center justify-center transition-colors ${
                  isSelected
                    ? "border-orange-500 bg-orange-500"
                    : "border-white/40 bg-white/5"
                }`}
              >
                {isSelected && <span className="text-white text-xs">✓</span>}
              </div>

              {/* Avatar */}
              <div className="w-10 h-10 rounded-full overflow-hidden border border-white/20 bg-white/5 flex-shrink-0">
                {friend.profile.avatar_url ? (
                  <Image
                    src={friend.profile.avatar_url}
                    alt={friend.profile.display_name}
                    width={40}
                    height={40}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-xl bg-gradient-to-br from-orange-500/20 to-yellow-500/20">
                    👤
                  </div>
                )}
              </div>

              {/* Info */}
              <div className="flex-1 min-w-0">
                <p className="text-white font-medium text-sm truncate">
                  {friend.profile.display_name}
                </p>
                <p className="text-white/60 text-xs truncate">
                  @{friend.profile.username}
                </p>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
