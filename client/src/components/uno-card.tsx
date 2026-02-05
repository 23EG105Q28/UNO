import { cn } from "@/lib/utils";
import type { Card } from "@shared/schema";

interface UnoCardProps {
  card: Card;
  isPlayable?: boolean;
  onClick?: () => void;
  size?: "sm" | "md" | "lg" | "xl";
  faceDown?: boolean;
  className?: string;
}

const sizeClasses = {
  sm: "w-12 h-[4.5rem]",
  md: "w-16 h-24",
  lg: "w-20 h-[7.5rem]",
  xl: "w-28 h-[10.5rem]",
};

const symbolSizes = {
  sm: { corner: "text-[10px]", center: "text-lg", icon: "w-3 h-3", iconCenter: "w-5 h-5" },
  md: { corner: "text-xs", center: "text-2xl", icon: "w-4 h-4", iconCenter: "w-8 h-8" },
  lg: { corner: "text-sm", center: "text-3xl", icon: "w-5 h-5", iconCenter: "w-10 h-10" },
  xl: { corner: "text-base", center: "text-4xl", icon: "w-6 h-6", iconCenter: "w-14 h-14" },
};

const colorStyles: Record<string, { bg: string; gradient: string; shadow: string }> = {
  red: {
    bg: "bg-red-600",
    gradient: "from-red-500 via-red-600 to-red-700",
    shadow: "shadow-red-500/40",
  },
  blue: {
    bg: "bg-blue-600",
    gradient: "from-blue-500 via-blue-600 to-blue-700",
    shadow: "shadow-blue-500/40",
  },
  green: {
    bg: "bg-green-600",
    gradient: "from-green-500 via-green-600 to-green-700",
    shadow: "shadow-green-500/40",
  },
  yellow: {
    bg: "bg-yellow-500",
    gradient: "from-yellow-400 via-yellow-500 to-yellow-600",
    shadow: "shadow-yellow-500/40",
  },
  wild: {
    bg: "bg-gray-900",
    gradient: "from-gray-800 via-gray-900 to-black",
    shadow: "shadow-purple-500/40",
  },
};

function SkipIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 100 100" className={className} fill="currentColor">
      <circle cx="50" cy="50" r="40" fill="none" stroke="currentColor" strokeWidth="8"/>
      <line x1="20" y1="80" x2="80" y2="20" stroke="currentColor" strokeWidth="8" strokeLinecap="round"/>
    </svg>
  );
}

function ReverseIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 100 100" className={className} fill="currentColor">
      <path d="M20 35 L45 15 L45 28 L80 28 L80 42 L45 42 L45 55 Z" />
      <path d="M80 65 L55 85 L55 72 L20 72 L20 58 L55 58 L55 45 Z" />
    </svg>
  );
}

function Draw2Icon({ className }: { className?: string }) {
  return (
    <div className={cn("flex flex-col items-center justify-center font-black", className)}>
      <span className="leading-none">+2</span>
    </div>
  );
}

function WildIcon({ className }: { className?: string }) {
  return (
    <div className={cn("rounded-full overflow-hidden", className)}>
      <div className="w-full h-full grid grid-cols-2 grid-rows-2">
        <div className="bg-red-500" />
        <div className="bg-blue-500" />
        <div className="bg-yellow-500" />
        <div className="bg-green-500" />
      </div>
    </div>
  );
}

function WildDraw4Icon({ className }: { className?: string }) {
  return (
    <div className={cn("flex flex-col items-center", className)}>
      <div className="rounded-md overflow-hidden w-3/4 aspect-square mb-1">
        <div className="w-full h-full grid grid-cols-2 grid-rows-2">
          <div className="bg-red-500" />
          <div className="bg-blue-500" />
          <div className="bg-yellow-500" />
          <div className="bg-green-500" />
        </div>
      </div>
      <span className="font-black text-white leading-none drop-shadow-lg" style={{ fontSize: '0.6em' }}>+4</span>
    </div>
  );
}

function Draw6Icon({ className }: { className?: string }) {
  return (
    <div className={cn("flex flex-col items-center justify-center font-black text-red-200 drop-shadow-lg", className)}>
      <span className="leading-none">+6</span>
    </div>
  );
}

function Draw10Icon({ className }: { className?: string }) {
  return (
    <div className={cn("flex flex-col items-center justify-center font-black text-red-200 drop-shadow-lg", className)}>
      <span className="leading-none">+10</span>
    </div>
  );
}

function SkipAllIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 100 100" className={className} fill="currentColor">
      <circle cx="50" cy="50" r="40" fill="none" stroke="currentColor" strokeWidth="6"/>
      <line x1="20" y1="80" x2="80" y2="20" stroke="currentColor" strokeWidth="6" strokeLinecap="round"/>
      <circle cx="30" cy="25" r="10" fill="none" stroke="currentColor" strokeWidth="4"/>
      <circle cx="70" cy="75" r="10" fill="none" stroke="currentColor" strokeWidth="4"/>
    </svg>
  );
}

function SwapHandsIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 100 100" className={className} fill="currentColor">
      <path d="M15 40 L35 20 L35 32 L65 32 L65 48 L35 48 L35 60 Z" />
      <path d="M85 60 L65 80 L65 68 L35 68 L35 52 L65 52 L65 40 Z" />
    </svg>
  );
}

function TargetedDrawIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 100 100" className={className} fill="currentColor">
      <circle cx="50" cy="50" r="35" fill="none" stroke="currentColor" strokeWidth="4"/>
      <circle cx="50" cy="50" r="22" fill="none" stroke="currentColor" strokeWidth="4"/>
      <circle cx="50" cy="50" r="8" fill="currentColor"/>
      <line x1="50" y1="10" x2="50" y2="25" stroke="currentColor" strokeWidth="3"/>
      <line x1="50" y1="75" x2="50" y2="90" stroke="currentColor" strokeWidth="3"/>
      <line x1="10" y1="50" x2="25" y2="50" stroke="currentColor" strokeWidth="3"/>
      <line x1="75" y1="50" x2="90" y2="50" stroke="currentColor" strokeWidth="3"/>
    </svg>
  );
}

function getCardContent(type: string, size: "sm" | "md" | "lg" | "xl", isCorner: boolean) {
  const sizes = symbolSizes[size];
  
  if (isCorner) {
    switch (type) {
      case "skip":
        return <SkipIcon className={sizes.icon} />;
      case "reverse":
        return <ReverseIcon className={sizes.icon} />;
      case "draw2":
        return <span className={cn(sizes.corner, "font-black")}>+2</span>;
      case "draw6":
        return <span className={cn(sizes.corner, "font-black text-red-200")}>+6</span>;
      case "draw10":
        return <span className={cn(sizes.corner, "font-black text-red-200")}>+10</span>;
      case "skip_all":
        return <SkipAllIcon className={sizes.icon} />;
      case "wild":
        return <WildIcon className={sizes.icon} />;
      case "wild_draw4":
        return <span className={cn(sizes.corner, "font-black")}>+4</span>;
      case "wild_swap_hands":
        return <SwapHandsIcon className={sizes.icon} />;
      case "wild_targeted_draw":
        return <TargetedDrawIcon className={sizes.icon} />;
      default:
        return <span className={cn(sizes.corner, "font-black")}>{type}</span>;
    }
  }
  
  switch (type) {
    case "skip":
      return <SkipIcon className={sizes.iconCenter} />;
    case "reverse":
      return <ReverseIcon className={sizes.iconCenter} />;
    case "draw2":
      return <Draw2Icon className={sizes.center} />;
    case "draw6":
      return <Draw6Icon className={sizes.center} />;
    case "draw10":
      return <Draw10Icon className={sizes.center} />;
    case "skip_all":
      return <SkipAllIcon className={sizes.iconCenter} />;
    case "wild":
      return <WildIcon className={sizes.iconCenter} />;
    case "wild_draw4":
      return <WildDraw4Icon className={sizes.iconCenter} />;
    case "wild_swap_hands":
      return <SwapHandsIcon className={sizes.iconCenter} />;
    case "wild_targeted_draw":
      return <TargetedDrawIcon className={sizes.iconCenter} />;
    default:
      return <span className={cn(sizes.center, "font-black")}>{type}</span>;
  }
}

export function UnoCard({
  card,
  isPlayable = false,
  onClick,
  size = "md",
  faceDown = false,
  className,
}: UnoCardProps) {
  if (faceDown) {
    return (
      <div
        className={cn(
          "relative rounded-xl overflow-hidden",
          "bg-gradient-to-br from-gray-800 via-gray-900 to-black",
          "shadow-xl shadow-black/30",
          "border-2 border-gray-700",
          sizeClasses[size],
          className
        )}
        data-testid={`card-back-${card.id}`}
      >
        <div className="absolute inset-0 bg-gradient-to-br from-white/10 to-transparent" />
        <div className="absolute inset-2 rounded-lg border border-white/20" />
        <div className="absolute inset-0 flex items-center justify-center">
          <div className="w-3/5 aspect-square rounded-full bg-gradient-to-br from-red-500 via-yellow-500 via-green-500 to-blue-500 p-1 shadow-lg">
            <div className="w-full h-full rounded-full bg-black/30 flex items-center justify-center">
              <span className={cn(
                "font-black text-white drop-shadow-lg tracking-tight",
                size === "sm" ? "text-[8px]" : size === "md" ? "text-xs" : size === "lg" ? "text-sm" : "text-lg"
              )}>
                UNO
              </span>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const style = colorStyles[card.color] || colorStyles.wild;
  const isYellow = card.color === "yellow";

  return (
    <div
      className={cn(
        "relative rounded-xl overflow-hidden cursor-pointer select-none",
        "bg-gradient-to-br",
        style.gradient,
        "shadow-xl",
        style.shadow,
        "border-2 border-white/30",
        "transition-all duration-200 ease-out",
        sizeClasses[size],
        isPlayable && [
          "ring-4 ring-white/80 ring-offset-2 ring-offset-transparent",
          "hover:shadow-2xl hover:brightness-110",
          "animate-pulse-subtle",
          "cursor-pointer",
        ],
        !isPlayable && onClick && "opacity-60 cursor-not-allowed hover:opacity-70",
        className
      )}
      onClick={isPlayable ? onClick : undefined}
      data-testid={`card-${card.id}`}
    >
      <div className="absolute inset-0 bg-gradient-to-br from-white/20 to-transparent" />
      
      <div className="absolute inset-2 rounded-lg overflow-hidden">
        <div className={cn(
          "absolute inset-0 transform rotate-45 scale-150",
          "bg-white/90",
          isYellow ? "opacity-95" : "opacity-90"
        )} 
        style={{
          clipPath: "ellipse(35% 50% at 50% 50%)"
        }}
        />
      </div>

      <div className={cn(
        "absolute top-1.5 left-2 font-black drop-shadow-md",
        isYellow ? "text-gray-800" : "text-white"
      )}>
        {getCardContent(card.type, size, true)}
      </div>

      <div className={cn(
        "absolute inset-0 flex items-center justify-center",
        isYellow ? "text-gray-800" : "text-white"
      )}>
        <div className="drop-shadow-lg">
          {getCardContent(card.type, size, false)}
        </div>
      </div>

      <div className={cn(
        "absolute bottom-1.5 right-2 font-black drop-shadow-md rotate-180",
        isYellow ? "text-gray-800" : "text-white"
      )}>
        {getCardContent(card.type, size, true)}
      </div>

      {isPlayable && (
        <div className="absolute inset-0 bg-white/10 animate-shimmer" />
      )}
    </div>
  );
}

export function CardBack({ size = "md", className }: { size?: "sm" | "md" | "lg" | "xl"; className?: string }) {
  return (
    <div
      className={cn(
        "relative rounded-xl overflow-hidden",
        "bg-gradient-to-br from-gray-800 via-gray-900 to-black",
        "shadow-xl shadow-black/30",
        "border-2 border-gray-700",
        sizeClasses[size],
        className
      )}
    >
      <div className="absolute inset-0 bg-gradient-to-br from-white/10 to-transparent" />
      <div className="absolute inset-2 rounded-lg border border-white/20" />
      <div className="absolute inset-0 flex items-center justify-center">
        <div className="w-3/5 aspect-square rounded-full bg-gradient-to-br from-red-500 via-yellow-500 via-green-500 to-blue-500 p-1 shadow-lg">
          <div className="w-full h-full rounded-full bg-black/30 flex items-center justify-center">
            <span className={cn(
              "font-black text-white drop-shadow-lg tracking-tight",
              size === "sm" ? "text-[8px]" : size === "md" ? "text-xs" : size === "lg" ? "text-sm" : "text-lg"
            )}>
              UNO
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
