"use client";

import Image from "next/image";
import * as React from "react";
import { cn } from "@/lib/utils";

type GridItem = {
  id: string;
  src: string;
  alt: string;
  className?: string;
  cardType?: 'default' | 'featured' | 'minimal' | 'vibrant' | 'elegant';
};

type BentoGridProps = {
  items: GridItem[];
  className?: string;
  direction?: "left" | "right";
};

// Particle effect component
function ParticleEffect({ isActive }: { isActive: boolean }) {
  const [particles, setParticles] = React.useState<Array<{ id: number; x: number; y: number; delay: number }>>([]);

  React.useEffect(() => {
    if (isActive) {
      const newParticles = Array.from({ length: 12 }, (_, i) => ({
        id: i,
        x: Math.random() * 100,
        y: Math.random() * 100,
        delay: Math.random() * 2
      }));
      setParticles(newParticles);
    }
  }, [isActive]);

  if (!isActive) return null;

  return (
    <div className="absolute inset-0 pointer-events-none">
      {particles.map((particle) => (
        <div
          key={particle.id}
          className="absolute w-1 h-1 bg-white/60 rounded-full animate-ping"
          style={{
            left: `${particle.x}%`,
            top: `${particle.y}%`,
            animationDelay: `${particle.delay}s`,
            animationDuration: '2s'
          }}
        />
      ))}
    </div>
  );
}

// Floating elements component
function FloatingElements({ isActive }: { isActive: boolean }) {
  const [elements, setElements] = React.useState<Array<{
    id: number;
    left: number;
    top: number;
    animation: string;
    animationDelay: number;
  }>>([]);

  React.useEffect(() => {
    if (isActive) {
      const newElements = [...Array(6)].map((_, i) => ({
        id: i,
        left: Math.random() * 100,
        top: Math.random() * 100,
        animation: `float-${i % 3} ${3 + Math.random() * 2}s ease-in-out infinite`,
        animationDelay: Math.random() * 2
      }));
      setElements(newElements);
    }
  }, [isActive]);

  if (!isActive) return null;

  return (
    <div className="absolute inset-0 pointer-events-none overflow-hidden">
      {elements.map((element) => (
        <div
          key={element.id}
          className="absolute w-2 h-2 bg-gradient-to-r from-orange-400 to-yellow-400 rounded-full opacity-60"
          style={{
            left: `${element.left}%`,
            top: `${element.top}%`,
            animation: element.animation,
            animationDelay: `${element.animationDelay}s`
          }}
        />
      ))}
    </div>
  );
}

function BentoCard({ item, index }: { item: GridItem; index: number }) {
  const [isAutoHovered, setIsAutoHovered] = React.useState(false);
  const hoverTimeoutRef = React.useRef<NodeJS.Timeout | null>(null);
  const [isClicked, setIsClicked] = React.useState(false);

  // Determine card type based on index for variety
  const cardTypes: Array<'default' | 'featured' | 'minimal' | 'vibrant' | 'elegant'> = 
    ['featured', 'vibrant', 'elegant', 'minimal', 'default', 'featured'];
  const cardType = cardTypes[index % cardTypes.length];

  React.useEffect(() => {
    const startAutoHover = () => {
      const delay = Math.random() * 6000 + 2000;
      
      const timeout = setTimeout(() => {
        setIsAutoHovered(true);
        
        const hoverDuration = Math.random() * 2500 + 1500;
        
        setTimeout(() => {
          setIsAutoHovered(false);
          startAutoHover();
        }, hoverDuration);
      }, delay);
      
      hoverTimeoutRef.current = timeout;
    };

    startAutoHover();

    return () => {
      if (hoverTimeoutRef.current) {
        clearTimeout(hoverTimeoutRef.current);
        hoverTimeoutRef.current = null;
      }
    };
  }, []);

  const handleClick = () => {
    setIsClicked(true);
    setTimeout(() => setIsClicked(false), 600);
  };

  // Card size variations
  const getCardDimensions = () => {
    switch (cardType) {
      case 'featured':
        return 'w-96 h-64 sm:w-[28rem] sm:h-72';
      case 'minimal':
        return 'w-72 h-40 sm:w-80 sm:h-48';
      case 'vibrant':
        return 'w-80 h-52 sm:w-88 sm:h-60';
      case 'elegant':
        return 'w-84 h-56 sm:w-92 sm:h-64';
      default:
        return 'w-80 h-48 sm:w-96 sm:h-56';
    }
  };

  // Card shape variations
  const getCardShape = () => {
    switch (cardType) {
      case 'minimal':
        return 'rounded-xl';
      case 'vibrant':
        return 'rounded-3xl';
      case 'elegant':
        return 'rounded-2xl';
      default:
        return 'rounded-2xl';
    }
  };

  return (
    <div
      className={cn(
        "group relative shrink-0 overflow-hidden border border-white/20 backdrop-blur-xl transition-all duration-700 will-change-transform hover:scale-105 hover:rotate-1 shadow-[0_20px_40px_rgba(0,0,0,0.15)] hover:shadow-[0_25px_50px_rgba(0,0,0,0.25)] cursor-pointer",
        getCardDimensions(),
        getCardShape(),
        isAutoHovered && "scale-105 rotate-1 shadow-[0_25px_50px_rgba(0,0,0,0.25)]",
        isClicked && "scale-95"
      )}
      onClick={handleClick}
      style={{
        background: cardType === 'vibrant' 
          ? `linear-gradient(135deg, rgba(255,107,53,0.15) 0%, rgba(255,193,7,0.12) 50%, rgba(255,87,34,0.15) 100%)`
          : cardType === 'elegant'
          ? `linear-gradient(135deg, rgba(255,255,255,0.08) 0%, rgba(255,255,255,0.03) 50%, transparent 100%)`
          : `linear-gradient(135deg, rgba(255,255,255,0.1) 0%, rgba(255,255,255,0.05) 50%, transparent 100%)`,
        boxShadow: cardType === 'featured' 
          ? `0 12px 40px rgba(255,107,53,0.2), inset 0 1px 0 rgba(255,255,255,0.3)`
          : `0 8px 32px rgba(0,0,0,0.12), inset 0 1px 0 rgba(255,255,255,0.2)`
      }}
    >
      {/* Animated border gradient */}
      <div 
        className={cn(
          "absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-500",
          isAutoHovered && "opacity-100",
          getCardShape()
        )}
        style={{
          background: cardType === 'vibrant' 
            ? 'linear-gradient(45deg, #ff6b35, #ffc107, #ff5722, #ff6b35)'
            : cardType === 'elegant'
            ? 'linear-gradient(45deg, #ffffff, #f8f9fa, #ffffff)'
            : 'linear-gradient(45deg, #ff6b35, #ffc107, #ff5722, #ff6b35)',
          backgroundSize: '400% 400%',
          animation: 'gradientShift 3s ease infinite',
          padding: '2px',
          mask: 'linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0)',
          maskComposite: 'xor',
          WebkitMask: 'linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0)',
          WebkitMaskComposite: 'xor'
        }}
      />
      
      {/* Particle effects */}
      <ParticleEffect isActive={isAutoHovered || (cardType === 'vibrant')} />
      <FloatingElements isActive={cardType === 'featured'} />
      
      {/* Main content container */}
      <div className={cn("relative z-10 h-full w-full overflow-hidden", getCardShape())}>
        <Image
          src={item.src}
          alt={item.alt}
          fill
          sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
          className={cn(
            "object-cover object-center transition-all duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-110 group-hover:brightness-110",
            isAutoHovered && "scale-110 brightness-110",
            cardType === 'minimal' && "group-hover:scale-105",
            cardType === 'vibrant' && "group-hover:scale-115 group-hover:saturate-150"
          )}
          priority={false}
        />
        
        {/* Dynamic gradient overlays based on card type */}
        <div 
          className={cn(
            "absolute inset-0 opacity-0 group-hover:opacity-100 transition-all duration-500",
            isAutoHovered && "opacity-100"
          )}
          style={{
            background: cardType === 'vibrant' 
              ? `linear-gradient(135deg, rgba(255,107,53,0.2) 0%, rgba(255,193,7,0.15) 50%, rgba(255,87,34,0.2) 100%)`
              : cardType === 'elegant'
              ? `linear-gradient(135deg, rgba(255,255,255,0.1) 0%, rgba(248,249,250,0.08) 50%, rgba(255,255,255,0.1) 100%)`
              : `linear-gradient(135deg, rgba(255,107,53,0.1) 0%, rgba(255,193,7,0.08) 25%, rgba(255,87,34,0.1) 50%, rgba(255,152,0,0.08) 75%, rgba(255,107,53,0.1) 100%)`,
            backgroundSize: '200% 200%',
            animation: 'gradientShift 4s ease infinite'
          }}
        />
        
        {/* Enhanced bottom gradient */}
        <div className={cn(
          "absolute inset-0",
          cardType === 'minimal' 
            ? "bg-gradient-to-t from-black/30 via-transparent to-transparent"
            : "bg-gradient-to-t from-black/40 via-black/10 to-transparent"
        )} />
        
        {/* Shimmer effect */}
        <div className={cn(
          "absolute inset-0 -translate-x-full group-hover:translate-x-full transition-transform duration-1000 ease-out bg-gradient-to-r from-transparent via-white/20 to-transparent skew-x-12",
          isAutoHovered && "translate-x-full"
        )} />
        
        {/* Enhanced content overlay */}
        <div className={cn(
          "absolute bottom-0 left-0 right-0 p-4 text-white opacity-0 group-hover:opacity-100 transition-all duration-500 transform translate-y-4 group-hover:translate-y-0",
          isAutoHovered && "opacity-100 translate-y-0"
        )}>
          <div className={cn(
            "font-medium truncate",
            cardType === 'featured' && "text-base",
            cardType === 'minimal' && "text-sm",
            cardType === 'vibrant' && "text-base font-bold",
            cardType === 'elegant' && "text-sm font-light",
            "text-sm"
          )}>
            {item.alt}
          </div>
          <div className={cn(
            "mt-1",
            cardType === 'featured' && "text-sm text-white/90",
            cardType === 'minimal' && "text-xs text-white/70",
            cardType === 'vibrant' && "text-sm text-white/90 font-medium",
            cardType === 'elegant' && "text-xs text-white/80 font-light",
            "text-xs text-white/80"
          )}>
            {cardType === 'featured' ? 'Featured Activity' : 
             cardType === 'vibrant' ? 'Fall Adventure' :
             cardType === 'elegant' ? 'Autumn Experience' : 'Fall Activities'}
          </div>
          
          {/* Activity type indicator */}
          {cardType === 'featured' && (
            <div className="absolute top-2 right-2 bg-gradient-to-r from-orange-500 to-yellow-500 text-white text-xs px-2 py-1 rounded-full font-medium">
              ✨ Featured
            </div>
          )}
          
          {cardType === 'vibrant' && (
            <div className="absolute top-2 right-2 bg-gradient-to-r from-red-500 to-orange-500 text-white text-xs px-2 py-1 rounded-full font-medium">
              🔥 Hot
            </div>
          )}
        </div>
        
        {/* Click ripple effect */}
        {isClicked && (
          <div className="absolute inset-0 bg-white/20 rounded-full animate-ping" />
        )}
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
        {items.map((item, index) => (
          <BentoCard key={`${item.id}-1`} item={item} index={index} />
        ))}
        {items.map((item, index) => (
          <BentoCard key={`${item.id}-2`} item={item} index={index} />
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

