import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Crown, Copy, Check, Play, LogOut, UserX, Settings, Users, Clock, Layers, Zap, RefreshCw, Share2 } from "lucide-react";
import { useState } from "react";
import type { ClientGameState } from "@shared/schema";

interface WaitingRoomProps {
  gameState: ClientGameState;
  isHost: boolean;
  myPlayerId: string;
  onStartGame: () => void;
  onLeaveRoom: () => void;
  onKickPlayer: (playerId: string) => void;
  className?: string;
}

export function WaitingRoom({
  gameState,
  isHost,
  myPlayerId,
  onStartGame,
  onLeaveRoom,
  onKickPlayer,
  className,
}: WaitingRoomProps) {
  const [copied, setCopied] = useState(false);

  const copyCode = async () => {
    await navigator.clipboard.writeText(gameState.roomCode);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const canStart = gameState.players.length >= 2;

  return (
    <div className={cn("min-h-screen bg-gradient-to-br from-emerald-900 via-emerald-800 to-emerald-900", className)}>
      <div className="absolute inset-0 opacity-10">
        <div className="absolute inset-0" style={{
          backgroundImage: `radial-gradient(circle at 2px 2px, rgba(255,255,255,0.2) 1px, transparent 0)`,
          backgroundSize: '32px 32px'
        }} />
      </div>

      <div className="relative max-w-4xl mx-auto p-6 space-y-6">
        <div className="text-center py-8">
          <div className="inline-block mb-6">
            <div className="w-20 h-20 mx-auto rounded-2xl bg-gradient-to-br from-red-500 via-yellow-500 to-blue-500 p-1 shadow-2xl">
              <div className="w-full h-full rounded-xl bg-black/40 flex items-center justify-center">
                <span className="text-2xl font-black text-white">UNO</span>
              </div>
            </div>
          </div>
          
          <h1 className="text-4xl font-black text-white mb-2 drop-shadow-lg">
            {gameState.roomName}
          </h1>
          <p className="text-white/70 text-lg">
            Waiting for players to join...
          </p>
        </div>

        <div className="flex justify-center">
          <div className="bg-black/40 backdrop-blur-md rounded-2xl border border-white/20 p-6 shadow-2xl">
            <div className="text-center mb-4">
              <span className="text-white/60 text-sm uppercase tracking-widest">Room Code</span>
            </div>
            <div className="flex items-center gap-4">
              <div className="flex gap-1">
                {gameState.roomCode.split('').map((char, i) => (
                  <div key={i} className="w-12 h-14 bg-white/10 backdrop-blur rounded-lg flex items-center justify-center border border-white/20">
                    <span className="text-3xl font-black text-white">{char}</span>
                  </div>
                ))}
              </div>
              <Button
                size="icon"
                variant="secondary"
                onClick={copyCode}
                data-testid="button-copy-code"
              >
                {copied ? (
                  <Check className="w-5 h-5 text-green-400" />
                ) : (
                  <Copy className="w-5 h-5" />
                )}
              </Button>
            </div>
            <p className="text-white/50 text-xs text-center mt-3">
              Share this code with friends to join
            </p>
          </div>
        </div>

        <div className="grid md:grid-cols-2 gap-6">
          <Card className="bg-black/40 backdrop-blur-md border-white/20 text-white">
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Users className="w-5 h-5 text-primary" />
                  <span>Players</span>
                </div>
                <Badge className="bg-white/20 text-white border-0">
                  {gameState.players.length}/{gameState.settings.maxPlayers}
                </Badge>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                {gameState.players.map((player, index) => {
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
                        "flex items-center justify-between p-3 rounded-xl transition-all",
                        "bg-white/5 border border-white/10",
                        player.odic === myPlayerId && "bg-primary/20 border-primary/30"
                      )}
                      style={{ animationDelay: `${index * 100}ms` }}
                    >
                      <div className="flex items-center gap-3">
                        <Avatar className="border-2 border-white/20">
                          <AvatarImage src={player.profileImageUrl} />
                          <AvatarFallback className="bg-gradient-to-br from-primary to-accent text-white font-bold">
                            {initials}
                          </AvatarFallback>
                        </Avatar>
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-semibold">{player.odisplayName}</span>
                            {player.isHost && (
                              <Crown className="w-4 h-4 text-yellow-500" />
                            )}
                            {player.odic === myPlayerId && (
                              <Badge className="bg-accent/30 text-accent border-0 text-xs">You</Badge>
                            )}
                          </div>
                          <div className="flex items-center gap-1 text-xs text-white/50">
                            <div className={cn(
                              "w-2 h-2 rounded-full",
                              player.isConnected ? "bg-green-500" : "bg-red-500"
                            )} />
                            {player.isConnected ? "Connected" : "Disconnected"}
                          </div>
                        </div>
                      </div>
                      {isHost && player.odic !== myPlayerId && (
                        <Button
                          size="icon"
                          variant="destructive"
                          onClick={() => onKickPlayer(player.odic)}
                          data-testid={`button-kick-${player.odic}`}
                        >
                          <UserX className="w-4 h-4" />
                        </Button>
                      )}
                    </div>
                  );
                })}

                {Array.from({ length: Math.min(3, gameState.settings.maxPlayers - gameState.players.length) }).map((_, i) => (
                  <div
                    key={`empty-${i}`}
                    className="flex items-center justify-center p-3 rounded-xl border-2 border-dashed border-white/10 text-white/30"
                  >
                    <span className="text-sm">Waiting for player...</span>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          <Card className="bg-black/40 backdrop-blur-md border-white/20 text-white">
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2">
                <Settings className="w-5 h-5 text-primary" />
                <span>Game Rules</span>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2 p-3 rounded-xl bg-white/5">
                  <div className="flex items-center gap-2">
                    <Layers className="w-4 h-4 text-blue-400" />
                    <span className="text-white/80">Stack +2/+4</span>
                  </div>
                  <Badge className={cn(
                    "border-0",
                    gameState.settings.stackDrawCards ? "bg-green-500/30 text-green-400" : "bg-white/10 text-white/50"
                  )}>
                    {gameState.settings.stackDrawCards ? "On" : "Off"}
                  </Badge>
                </div>

                <div className="flex items-center justify-between gap-2 p-3 rounded-xl bg-white/5">
                  <div className="flex items-center gap-2">
                    <Zap className="w-4 h-4 text-yellow-400" />
                    <span className="text-white/80">Jump-In Rule</span>
                  </div>
                  <Badge className={cn(
                    "border-0",
                    gameState.settings.jumpInRule ? "bg-green-500/30 text-green-400" : "bg-white/10 text-white/50"
                  )}>
                    {gameState.settings.jumpInRule ? "On" : "Off"}
                  </Badge>
                </div>

                <div className="flex items-center justify-between gap-2 p-3 rounded-xl bg-white/5">
                  <div className="flex items-center gap-2">
                    <RefreshCw className="w-4 h-4 text-purple-400" />
                    <span className="text-white/80">0 & 7 Swap</span>
                  </div>
                  <Badge className={cn(
                    "border-0",
                    gameState.settings.zeroSevenRule ? "bg-green-500/30 text-green-400" : "bg-white/10 text-white/50"
                  )}>
                    {gameState.settings.zeroSevenRule ? "On" : "Off"}
                  </Badge>
                </div>

                <div className="flex items-center justify-between gap-2 p-3 rounded-xl bg-white/5">
                  <div className="flex items-center gap-2">
                    <Clock className="w-4 h-4 text-orange-400" />
                    <span className="text-white/80">Turn Timer</span>
                  </div>
                  <Badge className="bg-white/10 text-white border-0">
                    {gameState.settings.turnTimeLimit}s
                  </Badge>
                </div>
              </div>

              <div className="mt-4 pt-4 border-t border-white/10">
                <div className="flex items-center justify-between gap-2 text-sm">
                  <span className="text-white/60">Room Type</span>
                  <Badge variant="outline" className="border-white/20 text-white">
                    {gameState.roomType === "public" ? "Public" : gameState.roomType === "private" ? "Private" : "Friends Only"}
                  </Badge>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="flex flex-col sm:flex-row gap-4 pt-4">
          <Button 
            variant="outline" 
            onClick={onLeaveRoom} 
            data-testid="button-leave-room"
          >
            <LogOut className="w-4 h-4 mr-2" />
            Leave Room
          </Button>
          
          {isHost && (
            <Button
              onClick={onStartGame}
              disabled={!canStart}
              size="lg"
              className="flex-1"
              data-testid="button-start-game"
            >
              <Play className="w-5 h-5 mr-2" />
              {canStart ? "Start Game" : `Need ${2 - gameState.players.length} more player${2 - gameState.players.length > 1 ? 's' : ''}`}
            </Button>
          )}
          
          {!isHost && (
            <div className="flex-1 flex items-center justify-center text-white/60 bg-white/5 rounded-lg py-4">
              <span>Waiting for host to start the game...</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
