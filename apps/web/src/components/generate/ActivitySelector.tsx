"use client";

import type { Tables } from "@fall-activities/types";

interface ActivitySelectorProps {
  activities: Tables<"activities">[];
  selectedId: string | null;
  onSelect: (id: string) => void;
}

export function ActivitySelector({ activities, selectedId, onSelect }: ActivitySelectorProps) {
  if (activities.length === 0) {
    return (
      <div className="text-center py-12 text-white/70">
        No activities available
      </div>
    );
  }

  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
      {activities.map((activity) => {
        const isSelected = activity.id === selectedId;

        return (
          <button
            key={activity.id}
            onClick={() => onSelect(activity.id)}
            className={`group relative rounded-xl border p-6 transition-all hover:scale-105 ${
              isSelected
                ? "border-orange-500 bg-orange-500/20 shadow-lg"
                : "border-white/20 bg-white/5 hover:bg-white/10"
            }`}
          >
            {/* Glow effect when selected */}
            {isSelected && (
              <div className="absolute inset-0 rounded-xl bg-gradient-to-r from-orange-500/30 to-yellow-500/30 blur-xl -z-10" />
            )}

            <div className="text-center">
              <div className="text-5xl mb-3">{activity.emoji}</div>
              <p className="text-white font-medium text-sm">{activity.name}</p>
            </div>

            {isSelected && (
              <div className="absolute top-2 right-2 w-6 h-6 bg-orange-500 rounded-full flex items-center justify-center text-white text-xs">
                ✓
              </div>
            )}
          </button>
        );
      })}
    </div>
  );
}
