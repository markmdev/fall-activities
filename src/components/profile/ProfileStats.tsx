"use client";

import { useFriends } from "@/hooks";
import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { Users, Image as ImageIcon, Globe2 } from "lucide-react";

interface ProfileStatsProps {
  profileId: string;
}

export function ProfileStats({ profileId }: ProfileStatsProps) {
  const { friends, loading: friendsLoading } = useFriends("accepted");
  const [imagesCount, setImagesCount] = useState<number>(0);
  const [imagesLoading, setImagesLoading] = useState(true);
  const [countriesExplored, setCountriesExplored] = useState<number>(0);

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

        const { data: activityRows, error: activityError } = await supabase
          .from("generated_images")
          .select("activity_id")
          .eq("creator_id", profileId);

        if (activityError) throw activityError;

        const uniqueActivities = new Set<string>();
        activityRows?.forEach((row) => {
          if (row.activity_id) uniqueActivities.add(row.activity_id);
        });
        setCountriesExplored(uniqueActivities.size);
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
      label: "experiences",
      value: imagesLoading ? "..." : imagesCount,
      icon: <ImageIcon className="w-5 h-5" />,
    },
    {
      label: "friends adventuring",
      value: friendsLoading ? "..." : friends.length,
      icon: <Users className="w-5 h-5" />,
    },
    {
      label: "countries explored",
      value: imagesLoading ? "..." : countriesExplored,
      icon: <Globe2 className="w-5 h-5" />,
    },
  ];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
      {stats.map((stat) => (
        <div
          key={stat.label}
          className="relative rounded-lg border border-white/20 bg-gradient-to-br from-white/5 to-transparent backdrop-blur-sm p-3"
        >
          <div className="flex items-center justify-between">
            <div>
              <p className="text-white/60 text-xs">{stat.label}</p>
              <p className="text-2xl font-semibold text-white">{stat.value}</p>
            </div>
            <div className="text-white/40">{stat.icon}</div>
          </div>
        </div>
      ))}
    </div>
  );
}
