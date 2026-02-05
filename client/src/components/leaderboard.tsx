import { useQuery } from "@tanstack/react-query";
import { cn } from "@/lib/utils";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Trophy, Medal, Award, TrendingUp } from "lucide-react";
import type { PlayerStats } from "@shared/schema";

interface LeaderboardProps {
  className?: string;
  currentPlayerId?: string;
}

export function Leaderboard({ className, currentPlayerId }: LeaderboardProps) {
  const { data: leaders, isLoading, isError } = useQuery<PlayerStats[]>({
    queryKey: ["/api/leaderboard"],
    refetchInterval: 30000,
  });

  if (isError) {
    return (
      <Card className={className}>
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-lg">
            <Trophy className="w-5 h-5 text-accent" />
            Leaderboard
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground text-center py-4">
            Could not load leaderboard. Please try again later.
          </p>
        </CardContent>
      </Card>
    );
  }

  if (isLoading) {
    return (
      <Card className={className}>
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-lg">
            <Trophy className="w-5 h-5 text-accent" />
            Leaderboard
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {[1, 2, 3, 4, 5].map((i) => (
            <div key={i} className="flex items-center gap-3">
              <Skeleton className="w-8 h-8 rounded-full" />
              <Skeleton className="h-4 flex-1" />
              <Skeleton className="w-12 h-4" />
            </div>
          ))}
        </CardContent>
      </Card>
    );
  }

  if (!leaders || leaders.length === 0) {
    return (
      <Card className={className}>
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-lg">
            <Trophy className="w-5 h-5 text-accent" />
            Leaderboard
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground text-center py-4">
            No games played yet. Be the first to win!
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className={className}>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2 text-lg">
          <Trophy className="w-5 h-5 text-accent" />
          Leaderboard
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-2">
        {leaders.slice(0, 10).map((player, index) => {
          const rank = index + 1;
          const initials = (player.displayName || "??")
            .split(" ")
            .map((n) => n[0])
            .join("")
            .toUpperCase()
            .slice(0, 2);
          const isCurrentPlayer = player.odic === currentPlayerId || player.guestId === currentPlayerId;
          const winRate = player.gamesPlayed > 0 
            ? Math.round((player.gamesWon / player.gamesPlayed) * 100) 
            : 0;

          return (
            <div
              key={player.id}
              className={cn(
                "flex items-center gap-3 p-2 rounded-lg transition-colors",
                rank === 1 && "bg-accent/10",
                rank === 2 && "bg-muted/50",
                rank === 3 && "bg-amber-500/10",
                isCurrentPlayer && "ring-1 ring-primary"
              )}
              data-testid={`leaderboard-rank-${rank}`}
            >
              <div className="w-8 h-8 rounded-full bg-muted flex items-center justify-center shrink-0">
                {rank === 1 ? (
                  <Trophy className="w-4 h-4 text-yellow-500" />
                ) : rank === 2 ? (
                  <Medal className="w-4 h-4 text-gray-400" />
                ) : rank === 3 ? (
                  <Award className="w-4 h-4 text-amber-600" />
                ) : (
                  <span className="text-xs font-bold text-muted-foreground">{rank}</span>
                )}
              </div>
              
              <Avatar className="w-8 h-8">
                <AvatarFallback className="text-xs">{initials}</AvatarFallback>
              </Avatar>
              
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <span className="font-medium text-sm truncate">
                    {player.displayName}
                  </span>
                  {isCurrentPlayer && (
                    <Badge variant="outline" className="text-[10px] px-1 py-0">You</Badge>
                  )}
                </div>
                <div className="flex items-center gap-2 text-xs text-muted-foreground">
                  <span>{player.gamesWon} wins</span>
                  <span className="text-muted-foreground/50">|</span>
                  <span className="flex items-center gap-0.5">
                    <TrendingUp className="w-3 h-3" />
                    {winRate}%
                  </span>
                </div>
              </div>
              
              <div className="text-right shrink-0">
                <span className="text-lg font-bold text-muted-foreground">
                  #{rank}
                </span>
              </div>
            </div>
          );
        })}
      </CardContent>
    </Card>
  );
}
