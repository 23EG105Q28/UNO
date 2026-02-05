import { useQuery } from "@tanstack/react-query";
import { Trophy, Gamepad2, TrendingUp, Frown } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import type { PlayerStats as PlayerStatsType } from "@shared/schema";

interface PlayerStatsProps {
  playerId: string;
  playerName: string;
  compact?: boolean;
}

export function PlayerStats({ playerId, playerName, compact = false }: PlayerStatsProps) {
  const { data: stats, isLoading } = useQuery<PlayerStatsType>({
    queryKey: ["/api/players", playerId, "stats"],
  });

  const gamesPlayed = stats?.gamesPlayed ?? 0;
  const gamesWon = stats?.gamesWon ?? 0;
  const rageQuits = stats?.rageQuits ?? 0;
  const winRate = gamesPlayed > 0 ? Math.round((gamesWon / gamesPlayed) * 100) : 0;

  if (compact) {
    return (
      <div className="flex items-center gap-4 text-sm text-muted-foreground">
        {isLoading ? (
          <>
            <Skeleton className="h-4 w-16" />
            <Skeleton className="h-4 w-16" />
          </>
        ) : (
          <>
            <div className="flex items-center gap-1" data-testid="stat-games-compact">
              <Gamepad2 className="w-3.5 h-3.5" />
              <span>{gamesPlayed}</span>
            </div>
            <div className="flex items-center gap-1" data-testid="stat-wins-compact">
              <Trophy className="w-3.5 h-3.5" />
              <span>{gamesWon}</span>
            </div>
            <div className="flex items-center gap-1" data-testid="stat-winrate-compact">
              <TrendingUp className="w-3.5 h-3.5" />
              <span>{winRate}%</span>
            </div>
          </>
        )}
      </div>
    );
  }

  return (
    <Card data-testid="player-stats-card">
      <CardHeader className="pb-2">
        <CardTitle className="text-base flex items-center gap-2">
          <Trophy className="w-4 h-4" />
          {playerName}'s Stats
        </CardTitle>
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <div className="grid grid-cols-2 gap-3">
            {[1, 2, 3, 4].map((i) => (
              <Skeleton key={i} className="h-12" />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-3">
            <div className="flex flex-col items-center p-2 rounded-md bg-muted/50" data-testid="stat-games-played">
              <Gamepad2 className="w-5 h-5 mb-1 text-primary" />
              <span className="text-lg font-bold">{gamesPlayed}</span>
              <span className="text-xs text-muted-foreground">Games</span>
            </div>
            <div className="flex flex-col items-center p-2 rounded-md bg-muted/50" data-testid="stat-wins">
              <Trophy className="w-5 h-5 mb-1 text-yellow-500" />
              <span className="text-lg font-bold">{gamesWon}</span>
              <span className="text-xs text-muted-foreground">Wins</span>
            </div>
            <div className="flex flex-col items-center p-2 rounded-md bg-muted/50" data-testid="stat-winrate">
              <TrendingUp className="w-5 h-5 mb-1 text-green-500" />
              <span className="text-lg font-bold">{winRate}%</span>
              <span className="text-xs text-muted-foreground">Win Rate</span>
            </div>
            <div className="flex flex-col items-center p-2 rounded-md bg-muted/50" data-testid="stat-rage-quits">
              <Frown className="w-5 h-5 mb-1 text-destructive" />
              <span className="text-lg font-bold">{rageQuits}</span>
              <span className="text-xs text-muted-foreground">Rage Quits</span>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
