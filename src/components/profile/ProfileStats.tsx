"use client";

import { useFriends } from "@/hooks";
import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";

interface ProfileStatsProps {
  profileId: string;
}

export function ProfileStats({ profileId }: ProfileStatsProps) {
  const { friends, loading: friendsLoading } = useFriends("accepted");
  const [imagesCount, setImagesCount] = useState<number>(0);
  const [imagesLoading, setImagesLoading] = useState(true);

  useEffect(() => {
    const fetchImagesCount = async () => {
      try {
        const supabase = createClient();
        const { count, error } = await supabase
          .from("generated_images")
          .select("*", { count: "exact", head: true })
          .eq("creator_id", profileId);

        if (error) throw error;
        setImagesCount(count || 0);
      } catch (error) {
        console.error("Failed to fetch images count:", error);
      } finally {
        setImagesLoading(false);
      }
    };

    fetchImagesCount();
  }, [profileId]);

  const stats = [
    {
      label: "Friends",
      value: friendsLoading ? "..." : friends.length,
      icon: "👥",
      color: "from-blue-500/20 to-cyan-500/20",
    },
    {
      label: "Images Generated",
      value: imagesLoading ? "..." : imagesCount,
      icon: "✨",
      color: "from-purple-500/20 to-pink-500/20",
    },
  ];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
      {stats.map((stat) => (
        <div
          key={stat.label}
          className={`relative rounded-2xl border border-white/20 bg-gradient-to-br ${stat.color} backdrop-blur-xl p-6`}
        >
          <div className="flex items-center justify-between">
            <div>
              <p className="text-white/70 text-sm">{stat.label}</p>
              <p className="text-4xl font-bold text-white mt-1">{stat.value}</p>
            </div>
            <div className="text-5xl opacity-40">{stat.icon}</div>
          </div>
        </div>
      ))}
    </div>
  );
}
