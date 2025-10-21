"use client";

import Image from "next/image";
import * as React from "react";
import { cn } from "@/lib/utils";

type GridItem = {
  id: string;
  src: string;
  alt: string;
  className?: string;
};

type BentoGridProps = {
  items: GridItem[];
  className?: string;
  direction?: "left" | "right";
};

function BentoCard({ item }: { item: GridItem }) {
  return (
    <div
      className="group relative shrink-0 overflow-hidden rounded-xl border border-white/10 bg-white/5 backdrop-blur-sm transition-transform duration-500 will-change-transform hover:scale-105 shadow-[0_8px_30px_rgb(0,0,0,0.12)] w-80 h-48 sm:w-96 sm:h-56"
    >
      <Image
        src={item.src}
        alt={item.alt}
        fill
        sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
        className="object-cover object-center transition-transform duration-4000 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-110"
        priority={false}
      />
      <div className="pointer-events-none absolute inset-0 bg-linear-to-t from-black/30 via-black/0 to-black/0" />
    </div>
  );
}

export function BentoGrid({
  items,
  className,
  direction = "left",
}: BentoGridProps) {
  const animationName = direction === "left" ? "marquee-left" : "marquee-right";

  return (
    <div className={cn("w-full overflow-hidden", className)}>
      <div
        className="flex w-max gap-4"
        style={{
          animation: `${animationName} 40s linear infinite`,
          willChange: "transform",
        }}
      >
        {/* Render items twice for seamless infinite loop */}
        {items.map((item) => (
          <BentoCard key={`${item.id}-1`} item={item} />
        ))}
        {items.map((item) => (
          <BentoCard key={`${item.id}-2`} item={item} />
        ))}
      </div>
    </div>
  );
}

export function useDefaultBentoItems(): GridItem[] {
  return React.useMemo(
    () => [
      { id: "hero", src: "https://cdn.tie.uz/back3.jpg", alt: "Crisp fall forest with golden leaves" },
      { id: "leaf", src: "https://cdn.tie.uz/back3.jpg", alt: "Fallen leaves on a wooden path" },
      { id: "pumpkin", src: "https://cdn.tie.uz/back3.jpg", alt: "Pumpkins and autumn decor scene" },
      { id: "hike", src: "https://cdn.tie.uz/back3.jpg", alt: "Trail through colorful fall woods" },
      { id: "canoe", src: "https://cdn.tie.uz/back3.jpg", alt: "Lake reflecting autumn trees" },
      { id: "cabin", src: "https://cdn.tie.uz/back3.jpg", alt: "Cozy cabin in the woods" },
    ],
    []
  );
}

export default BentoGrid;


