"use client";

import { useState, useEffect } from "react";
import { useUserSearch, useFriends } from "@/hooks";
import Image from "next/image";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Search, User, Users } from "lucide-react";

export function UserSearch() {
  const [query, setQuery] = useState("");
  const { results, loading, search } = useUserSearch({ excludeFriends: true });
  const { sendRequest } = useFriends();
  const [sendingRequest, setSendingRequest] = useState<string | null>(null);

  // Debounced search
  useEffect(() => {
    const timer = setTimeout(() => {
      if (query.trim().length >= 2) {
        search(query);
      }
    }, 300);

    return () => clearTimeout(timer);
  }, [query, search]);

  const handleAddFriend = async (userId: string, username: string) => {
    setSendingRequest(userId);
    try {
      await sendRequest(userId);
      alert(`Friend request sent to @${username}!`);
      // Refresh search to update status
      search(query);
    } catch (error) {
      console.error("Failed to send friend request", error);
      alert("Failed to send friend request");
    } finally {
      setSendingRequest(null);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-white mb-4">Find Friends</h2>
        <p className="text-white/70 mb-4">
          Search for users by username or display name
        </p>
      </div>

      {/* Search input */}
      <div className="relative">
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search users..."
          className="w-full px-4 py-3 pl-12 rounded-xl bg-white/5 border border-white/20 text-white placeholder:text-white/40 focus:outline-none focus:ring-2 focus:ring-orange-500/50 focus:border-transparent"
        />
        <div className="absolute left-4 top-1/2 -translate-y-1/2 text-white/40">
          <Search className="w-5 h-5" />
        </div>
      </div>

      {/* Results */}
      {query.trim().length < 2 ? (
        <div className="text-center py-12 text-white/60">
          Enter at least 2 characters to search
        </div>
      ) : loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {[1, 2, 3].map((i) => (
            <div
              key={i}
              className="h-32 bg-white/5 rounded-xl animate-pulse"
            />
          ))}
        </div>
      ) : results.length === 0 ? (
        <div className="text-center py-12">
          <div className="w-16 h-16 mx-auto mb-4 text-white/40">
            <Users className="w-full h-full" />
          </div>
          <h3 className="text-xl font-semibold text-white mb-2">
            No users found
          </h3>
          <p className="text-white/70">
            Try searching with a different name or username
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {results.map((user) => (
            <div
              key={user.id}
              className="relative rounded-xl border border-white/20 bg-gradient-to-br from-white/5 to-transparent backdrop-blur-sm p-4 hover:bg-white/10 transition-all group"
            >
              <Link href={`/profile/${user.id}`} className="block mb-3">
                <div className="flex items-center gap-3">
                  {/* Avatar */}
                  <div className="w-14 h-14 rounded-full overflow-hidden border-2 border-white/20 bg-white/5 flex-shrink-0">
                    {user.avatar_url ? (
                      <Image
                        src={user.avatar_url}
                        alt={user.display_name}
                        width={56}
                        height={56}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-orange-500/20 to-yellow-500/20">
                        <User className="w-8 h-8 text-white/60" />
                      </div>
                    )}
                  </div>

                  {/* Info */}
                  <div className="flex-1 min-w-0">
                    <h3 className="text-white font-semibold truncate group-hover:text-orange-300 transition-colors">
                      {user.display_name}
                    </h3>
                    <p className="text-white/70 text-sm truncate">
                      @{user.username}
                    </p>
                  </div>
                </div>
              </Link>

              {/* Action button */}
              <div>
                {user.friendshipStatus === "none" ? (
                  <Button
                    onClick={() => handleAddFriend(user.id, user.username)}
                    disabled={sendingRequest === user.id}
                    size="sm"
                    className="w-full bg-gradient-to-r from-orange-500 to-yellow-500 hover:from-orange-600 hover:to-yellow-600 text-white text-xs"
                  >
                    {sendingRequest === user.id ? "Sending..." : "Add Friend"}
                  </Button>
                ) : user.friendshipStatus === "pending_sent" ? (
                  <Button
                    disabled
                    size="sm"
                    variant="outline"
                    className="w-full bg-white/5 border-white/20 text-white/60 cursor-not-allowed text-xs"
                  >
                    Request Sent
                  </Button>
                ) : user.friendshipStatus === "pending_received" ? (
                  <Button
                    disabled
                    size="sm"
                    variant="outline"
                    className="w-full bg-white/5 border-white/20 text-white/60 cursor-not-allowed text-xs"
                  >
                    Pending
                  </Button>
                ) : (
                  <Button
                    disabled
                    size="sm"
                    variant="outline"
                    className="w-full bg-white/5 border-white/20 text-white/60 cursor-not-allowed text-xs"
                  >
                    Friends ✓
                  </Button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
