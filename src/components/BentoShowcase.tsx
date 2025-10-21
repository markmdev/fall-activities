"use client";
import * as React from "react";
import { BentoGrid, useDefaultBentoItems } from "@/components/BentoGrid";
import { cn } from "@/lib/utils";

export default function BentoShowcase({ className }: { className?: string }) {
  const allItems = useDefaultBentoItems();

  // Split items into two rows for the showcase
  const row1Items = allItems.slice(0, 3);
  const row2Items = allItems.slice(3, 6);

  return (
    <div className={cn("space-y-4", className)}>
      <BentoGrid items={row1Items} direction="left" />
      <BentoGrid items={row2Items} direction="right" />
    </div>
  );
}


