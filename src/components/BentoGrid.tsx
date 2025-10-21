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
  const [isAutoHovered, setIsAutoHovered] = React.useState(false);
  const [hoverTimeout, setHoverTimeout] = React.useState<NodeJS.Timeout | null>(null);

  React.useEffect(() => {
    const startAutoHover = () => {
      // Random delay between 2-8 seconds
      const delay = Math.random() * 6000 + 2000;
      
      const timeout = setTimeout(() => {
        setIsAutoHovered(true);
        
        // Auto-hover duration between 1.5-4 seconds
        const hoverDuration = Math.random() * 2500 + 1500;
        
        setTimeout(() => {
          setIsAutoHovered(false);
          // Recursive call to continue the cycle
          startAutoHover();
        }, hoverDuration);
      }, delay);
      
      setHoverTimeout(timeout);
    };

    startAutoHover();

    return () => {
      if (hoverTimeout) {
        clearTimeout(hoverTimeout);
      }
    };
  }, []);

  return (
    <div
      className={cn(
        "group relative shrink-0 overflow-hidden rounded-2xl border border-white/20 bg-gradient-to-br from-white/10 via-white/5 to-transparent backdrop-blur-xl transition-all duration-700 will-change-transform hover:scale-105 hover:rotate-1 shadow-[0_20px_40px_rgba(0,0,0,0.15)] hover:shadow-[0_25px_50px_rgba(0,0,0,0.25)] w-80 h-48 sm:w-96 sm:h-56",
        isAutoHovered && "scale-105 rotate-1 shadow-[0_25px_50px_rgba(0,0,0,0.25)]"
      )}
      style={{
        background: `
          linear-gradient(135deg, rgba(255,255,255,0.1) 0%, rgba(255,255,255,0.05) 50%, transparent 100%),
          linear-gradient(45deg, rgba(255,107,53,0.1) 0%, rgba(255,193,7,0.08) 50%, rgba(255,87,34,0.1) 100%)
        `,
        boxShadow: `
          0 8px 32px rgba(0,0,0,0.12),
          inset 0 1px 0 rgba(255,255,255,0.2),
          inset 0 -1px 0 rgba(255,255,255,0.1)
        `
      }}
    >
      {/* Animated border gradient */}
      <div 
        className={cn(
          "absolute inset-0 rounded-2xl opacity-0 group-hover:opacity-100 transition-opacity duration-500",
          isAutoHovered && "opacity-100"
        )}
        style={{
          background: 'linear-gradient(45deg, #ff6b35, #ffc107, #ff5722, #ff6b35)',
          backgroundSize: '400% 400%',
          animation: 'gradientShift 3s ease infinite',
          padding: '2px',
          mask: 'linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0)',
          maskComposite: 'xor',
          WebkitMask: 'linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0)',
          WebkitMaskComposite: 'xor'
        }}
      />
      
      {/* Main content container */}
      <div className="relative z-10 h-full w-full rounded-2xl overflow-hidden">
        <Image
          src={item.src}
          alt={item.alt}
          fill
          sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
          className={cn(
            "object-cover object-center transition-all duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-110 group-hover:brightness-110",
            isAutoHovered && "scale-110 brightness-110"
          )}
          priority={false}
        />
        
        {/* Animated gradient overlay */}
        <div 
          className={cn(
            "absolute inset-0 bg-gradient-to-br from-transparent via-white/5 to-black/20 opacity-0 group-hover:opacity-100 transition-all duration-500",
            isAutoHovered && "opacity-100"
          )}
          style={{
            background: `
              linear-gradient(135deg, 
                rgba(255,107,53,0.1) 0%, 
                rgba(255,193,7,0.08) 25%, 
                rgba(255,87,34,0.1) 50%, 
                rgba(255,152,0,0.08) 75%, 
                rgba(255,107,53,0.1) 100%
              )`,
            backgroundSize: '200% 200%',
            animation: 'gradientShift 4s ease infinite'
          }}
        />
        
        {/* Enhanced bottom gradient */}
        <div className="absolute inset-0 bg-gradient-to-t from-black/40 via-black/10 to-transparent" />
        
        {/* Shimmer effect */}
        <div className={cn(
          "absolute inset-0 -translate-x-full group-hover:translate-x-full transition-transform duration-1000 ease-out bg-gradient-to-r from-transparent via-white/20 to-transparent skew-x-12",
          isAutoHovered && "translate-x-full"
        )} />
        
        {/* Content overlay */}
        <div className={cn(
          "absolute bottom-0 left-0 right-0 p-4 text-white opacity-0 group-hover:opacity-100 transition-all duration-500 transform translate-y-4 group-hover:translate-y-0",
          isAutoHovered && "opacity-100 translate-y-0"
        )}>
          <div className="text-sm font-medium truncate">{item.alt}</div>
          <div className="text-xs text-white/80 mt-1">Fall Activities</div>
        </div>
      </div>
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
      { 
        id: "selfie", 
        src: "https://cdn.tie.uz/4eb2de69-d523-461a-badb-fc176f2809a1-selfie.jpg", 
        alt: "Fall selfie moment capturing autumn memories" 
      },
      { 
        id: "family-hub", 
        src: "https://cdn.tie.uz/Family_Hub_1920x1080_081011fff6.webp", 
        alt: "Family hub for cozy fall activities" 
      },
      { 
        id: "beach-vacation", 
        src: "https://cdn.tie.uz/The-Best-Beach-Vacation-for-Every-Month-of-the-Year_GettyImages-1157459983.jpg", 
        alt: "Beach vacation planning for fall months" 
      },
      { 
        id: "design-1", 
        src: "https://cdn.tie.uz/Untitled_design_1.webp", 
        alt: "Creative fall design inspiration" 
      },
      { 
        id: "travel-1", 
        src: "https://cdn.tie.uz/asdaddz.webp", 
        alt: "Fall travel destination" 
      },
      { 
        id: "travel-2", 
        src: "https://cdn.tie.uz/asdzadaz.webp", 
        alt: "Autumn adventure spot" 
      },
      { 
        id: "travel-3", 
        src: "https://cdn.tie.uz/asdzasda.webp", 
        alt: "Fall landscape exploration" 
      },
      { 
        id: "travel-4", 
        src: "https://cdn.tie.uz/aszdadsz.webp", 
        alt: "Seasonal travel experience" 
      },
      { 
        id: "travel-5", 
        src: "https://cdn.tie.uz/aszdazd.webp", 
        alt: "Autumn getaway destination" 
      },
      { 
        id: "travel-6", 
        src: "https://cdn.tie.uz/aucjpijo1eioizrnttps.webp", 
        alt: "Fall travel inspiration" 
      },
      { 
        id: "instagram-pose", 
        src: "https://cdn.tie.uz/how-to-pose-in-travel-photos-for-Instagram-lamp-post-paris.jpg", 
        alt: "Perfect fall photo poses for Instagram" 
      },
      { 
        id: "travel-7", 
        src: "https://cdn.tie.uz/jj27azh9oehnefcuzie6.webp", 
        alt: "Autumn travel destination" 
      },
      { 
        id: "travel-selfie", 
        src: "https://cdn.tie.uz/perfecting-your-travel-selfie-background.png", 
        alt: "Perfecting your fall travel selfies" 
      },
      { 
        id: "couple-selfie", 
        src: "https://cdn.tie.uz/young-couple-taking-break-from-sightseeing-for-selfie-picture-id1291682560-1.jpg", 
        alt: "Young couple enjoying fall sightseeing" 
      },
    ],
    []
  );
}

export default BentoGrid;


