import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Trophy, Medal, Award, Home, RotateCcw } from "lucide-react";
import type { ClientGameState } from "@shared/schema";

interface GameOverProps {
  gameState: ClientGameState;
  onPlayAgain: () => void;
  onLeaveRoom: () => void;
  myPlayerId?: string;
  className?: string;
}

export function GameOver({
  gameState,
  onPlayAgain,
  onLeaveRoom,
  myPlayerId,
  className,
}: GameOverProps) {
  const winner = gameState.players.find((p) => p.odic === gameState.winnerId);
  
  const hasPlacements = gameState.placements && gameState.placements.length > 0;
  
  const sortedPlayers = [...gameState.players].sort((a, b) => a.cardCount - b.cardCount);

  return (
    <div className={cn("flex flex-col items-center justify-center p-6 h-full", className)}>
      <div className="max-w-md w-full space-y-6 text-center">
        <div className="relative inline-block">
          <div className="absolute -inset-4 bg-accent/20 rounded-full blur-xl animate-pulse" />
          <Trophy className="w-24 h-24 text-accent relative" />
        </div>

        <div>
          <h1 className="text-4xl font-bold mb-2" data-testid="game-over-title">Game Over!</h1>
          {winner && (
            <p className="text-xl text-muted-foreground" data-testid="game-over-winner">
              <span className="font-semibold text-foreground">{winner.odisplayName}</span> wins!
            </p>
          )}
          {gameState.lastAction && (
            <p className="text-sm text-muted-foreground mt-1" data-testid="game-over-message">
              {gameState.lastAction}
            </p>
          )}
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Final Rankings</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {hasPlacements ? (
                gameState.placements.map((placement) => {
                  const player = gameState.players.find((p) => p.odic === placement.odic);
                  const initials = placement.odisplayName
                    .split(" ")
                    .map((n) => n[0])
                    .join("")
                    .toUpperCase()
                    .slice(0, 2);
                  
                  const isWinner = placement.position === 1;
                  const isSecond = placement.position === 2;
                  const isThird = placement.position === 3;
                  const isMe = placement.odic === myPlayerId;

                  return (
                    <div
                      key={placement.odic}
                      className={cn(
                        "flex items-center gap-3 p-3 rounded-lg",
                        isWinner && "bg-accent/10 border border-accent/20",
                        isSecond && "bg-muted/50",
                        isThird && "bg-amber-500/10",
                        isMe && "ring-2 ring-primary"
                      )}
                      data-testid={`placement-${placement.position}`}
                    >
                      <span className="w-8 h-8 rounded-full bg-muted flex items-center justify-center font-bold">
                        {isWinner ? (
                          <Trophy className="w-4 h-4 text-accent" />
                        ) : isSecond ? (
                          <Medal className="w-4 h-4 text-muted-foreground" />
                        ) : isThird ? (
                          <Award className="w-4 h-4 text-amber-600" />
                        ) : (
                          placement.position
                        )}
                      </span>
                      <Avatar className="w-10 h-10">
                        <AvatarImage src={player?.profileImageUrl} />
                        <AvatarFallback>{initials}</AvatarFallback>
                      </Avatar>
                      <div className="flex-1 text-left">
                        <div className="flex items-center gap-2">
                          <span className="font-medium">{placement.odisplayName}</span>
                          {isMe && (
                            <Badge variant="outline" className="text-xs">You</Badge>
                          )}
                        </div>
                        <span className="text-xs text-muted-foreground">
                          {placement.reason === "winner" ? "Winner!" : 
                           placement.reason === "exit" ? "Left the game" : "Disconnected"}
                        </span>
                      </div>
                      <span className="text-lg font-bold text-muted-foreground">
                        #{placement.position}
                      </span>
                    </div>
                  );
                })
              ) : (
                sortedPlayers.map((player, index) => {
                  const initials = player.odisplayName
                    .split(" ")
                    .map((n) => n[0])
                    .join("")
                    .toUpperCase()
                    .slice(0, 2);

                  return (
                    <div
                      key={player.odic}
                      className={cn(
                        "flex items-center gap-3 p-3 rounded-lg",
                        index === 0 && "bg-accent/10 border border-accent/20"
                      )}
                    >
                      <span className="w-8 h-8 rounded-full bg-muted flex items-center justify-center font-bold">
                        {index === 0 ? (
                          <Trophy className="w-4 h-4 text-accent" />
                        ) : index === 1 ? (
                          <Medal className="w-4 h-4 text-muted-foreground" />
                        ) : (
                          index + 1
                        )}
                      </span>
                      <Avatar className="w-10 h-10">
                        <AvatarImage src={player.profileImageUrl} />
                        <AvatarFallback>{initials}</AvatarFallback>
                      </Avatar>
                      <div className="flex-1 text-left">
                        <span className="font-medium">{player.odisplayName}</span>
                      </div>
                      <span className="text-sm text-muted-foreground">
                        {player.cardCount} cards left
                      </span>
                    </div>
                  );
                })
              )}
            </div>
          </CardContent>
        </Card>

        <div className="flex gap-4">
          <Button variant="outline" onClick={onLeaveRoom} className="flex-1" data-testid="button-leave-game">
            <Home className="w-4 h-4 mr-2" />
            Leave
          </Button>
          <Button onClick={onPlayAgain} className="flex-1" data-testid="button-play-again">
            <RotateCcw className="w-4 h-4 mr-2" />
            Play Again
          </Button>
        </div>
      </div>
    </div>
  );
}
