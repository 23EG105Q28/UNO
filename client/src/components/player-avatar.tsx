import { cn } from "@/lib/utils";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Crown, Wifi, WifiOff } from "lucide-react";

interface PlayerAvatarProps {
  name: string;
  profileImageUrl?: string;
  cardCount: number;
  isCurrentTurn?: boolean;
  isHost?: boolean;
  isConnected?: boolean;
  hasCalledUno?: boolean;
  size?: "sm" | "md" | "lg";
  className?: string;
}

const sizeClasses = {
  sm: "w-8 h-8",
  md: "w-12 h-12",
  lg: "w-16 h-16",
};

const textSizes = {
  sm: "text-xs",
  md: "text-sm",
  lg: "text-base",
};

export function PlayerAvatar({
  name,
  profileImageUrl,
  cardCount,
  isCurrentTurn = false,
  isHost = false,
  isConnected = true,
  hasCalledUno = false,
  size = "md",
  className,
}: PlayerAvatarProps) {
  const initials = name
    .split(" ")
    .map((n) => n[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);

  return (
    <div
      className={cn(
        "flex flex-col items-center gap-1 p-2 rounded-lg transition-all",
        isCurrentTurn && "bg-primary/10",
        className
      )}
      data-testid={`player-avatar-${name}`}
    >
      <div className="relative">
        <Avatar
          className={cn(
            sizeClasses[size],
            "border-2",
            isCurrentTurn ? "border-primary current-turn-glow" : "border-muted",
            !isConnected && "opacity-50 grayscale"
          )}
        >
          <AvatarImage src={profileImageUrl} alt={name} />
          <AvatarFallback className="bg-muted text-muted-foreground font-semibold">
            {initials}
          </AvatarFallback>
        </Avatar>
        
        {isHost && (
          <div className="absolute -top-1 -right-1 bg-accent rounded-full p-0.5">
            <Crown className="w-3 h-3 text-accent-foreground" />
          </div>
        )}
        
        {!isConnected && (
          <div className="absolute -bottom-1 -right-1 bg-destructive rounded-full p-0.5">
            <WifiOff className="w-3 h-3 text-destructive-foreground" />
          </div>
        )}
      </div>
      
      <span className={cn("font-medium truncate max-w-20 text-center", textSizes[size])}>
        {name}
      </span>
      
      <div className="flex items-center gap-1">
        <Badge variant="secondary" className="text-xs px-2 py-0">
          {cardCount} cards
        </Badge>
        
        {hasCalledUno && cardCount === 1 && (
          <Badge className="bg-primary text-primary-foreground text-xs px-2 py-0 animate-pulse">
            UNO!
          </Badge>
        )}
      </div>
    </div>
  );
}

interface CircularPlayerLayoutProps {
  players: Array<{
    odic: string;
    odisplayName: string;
    profileImageUrl?: string;
    cardCount: number;
    isConnected: boolean;
    isHost: boolean;
    hasCalledUno: boolean;
    turnOrder: number;
  }>;
  currentPlayerIndex: number;
  myPlayerId: string;
  className?: string;
}

export function CircularPlayerLayout({
  players,
  currentPlayerIndex,
  myPlayerId,
  className,
}: CircularPlayerLayoutProps) {
  const otherPlayers = players.filter((p) => p.odic !== myPlayerId);
  const totalOthers = otherPlayers.length;

  if (totalOthers === 0) return null;

  const getPosition = (index: number) => {
    const angle = (index / totalOthers) * Math.PI + Math.PI / 2;
    const radiusX = 42;
    const radiusY = 35;
    const x = 50 + radiusX * Math.cos(angle);
    const y = 50 + radiusY * Math.sin(angle);
    return { x, y };
  };

  return (
    <div className={cn("relative w-full h-full", className)}>
      {otherPlayers.map((player, index) => {
        const { x, y } = getPosition(index);
        const isCurrentTurn = players[currentPlayerIndex]?.odic === player.odic;

        return (
          <div
            key={player.odic}
            className="absolute transform -translate-x-1/2 -translate-y-1/2"
            style={{ left: `${x}%`, top: `${y}%` }}
          >
            <PlayerAvatar
              name={player.odisplayName}
              profileImageUrl={player.profileImageUrl}
              cardCount={player.cardCount}
              isCurrentTurn={isCurrentTurn}
              isHost={player.isHost}
              isConnected={player.isConnected}
              hasCalledUno={player.hasCalledUno}
              size="sm"
            />
          </div>
        );
      })}
    </div>
  );
}
