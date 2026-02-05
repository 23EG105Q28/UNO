import { cn } from "@/lib/utils";
import { ArrowRight } from "lucide-react";
import type { GameDirection } from "@shared/schema";

interface DirectionIndicatorProps {
  direction: GameDirection;
  className?: string;
}

export function DirectionIndicator({ direction, className }: DirectionIndicatorProps) {
  return (
    <div
      className={cn(
        "w-20 h-20 rounded-full border-4 border-primary/30 flex items-center justify-center",
        direction === "clockwise" ? "direction-indicator" : "direction-indicator-reverse",
        className
      )}
      data-testid="direction-indicator"
    >
      <div className="relative w-full h-full">
        <ArrowRight
          className="absolute top-1/2 right-0 -translate-y-1/2 w-6 h-6 text-primary"
        />
      </div>
    </div>
  );
}
