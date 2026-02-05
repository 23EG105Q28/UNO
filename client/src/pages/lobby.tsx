import { useState, useCallback, useRef, useEffect } from "react";
import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { ThemeToggle } from "@/components/theme-toggle";
import { RoomList } from "@/components/room-list";
import { RoomSettingsForm } from "@/components/room-settings-form";
import { JoinRoomForm } from "@/components/join-room-form";
import { PlayerStats } from "@/components/player-stats";
import { NameEditor } from "@/components/name-editor";
import { Leaderboard } from "@/components/leaderboard";
import { usePlayer } from "@/hooks/use-player";
import { useWebSocket } from "@/hooks/use-websocket";
import { useToast } from "@/hooks/use-toast";
import { Plus, RefreshCw, LogOut, User, Wifi, WifiOff, Zap } from "lucide-react";
import type { RoomListItem, ClientGameState } from "@shared/schema";

export function LobbyPage() {
  const [, navigate] = useLocation();
  const { toast } = useToast();
  const player = usePlayer();
  const [rooms, setRooms] = useState<RoomListItem[]>([]);
  const [createDialogOpen, setCreateDialogOpen] = useState(false);
  const [joinDialogOpen, setJoinDialogOpen] = useState(false);
  const [isCreating, setIsCreating] = useState(false);
  const [isQuickMatching, setIsQuickMatching] = useState(false);
  const quickMatchTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  const handleGameState = useCallback((state: ClientGameState) => {
    if (quickMatchTimeoutRef.current) {
      clearTimeout(quickMatchTimeoutRef.current);
      quickMatchTimeoutRef.current = null;
    }
    setIsQuickMatching(false);
    navigate(`/game/${state.roomCode}`);
  }, [navigate]);

  const handleRoomList = useCallback((roomList: RoomListItem[]) => {
    setRooms(roomList);
  }, []);

  const handleError = useCallback((error: string) => {
    toast({
      title: "Error",
      description: error,
      variant: "destructive",
    });
    setIsCreating(false);
    if (quickMatchTimeoutRef.current) {
      clearTimeout(quickMatchTimeoutRef.current);
      quickMatchTimeoutRef.current = null;
    }
    setIsQuickMatching(false);
  }, [toast]);

  const handlePlayerJoined = useCallback((playerName: string) => {
    toast({
      title: "Player joined",
      description: `${playerName} joined the room`,
    });
  }, [toast]);

  useEffect(() => {
    return () => {
      if (quickMatchTimeoutRef.current) {
        clearTimeout(quickMatchTimeoutRef.current);
      }
    };
  }, []);

  const {
    status,
    createRoom,
    joinRoom,
    connect,
  } = useWebSocket({
    playerId: player.id,
    playerName: player.name,
    onGameState: handleGameState,
    onRoomList: handleRoomList,
    onError: handleError,
    onPlayerJoined: handlePlayerJoined,
  });

  const handleCreateRoom = (data: any) => {
    if (status !== "connected") {
      toast({
        title: "Not Connected",
        description: "Please wait for the connection to establish before creating a room.",
        variant: "destructive",
      });
      return;
    }
    setIsCreating(true);
    const sent = createRoom(data.roomName, data.roomType, data.settings);
    if (!sent) {
      setIsCreating(false);
      toast({
        title: "Failed to create room",
        description: "Connection error. Please try again.",
        variant: "destructive",
      });
    }
  };

  const handleJoinRoom = (roomCode: string) => {
    if (status === "connecting") {
      toast({
        title: "Connecting...",
        description: "Please wait a moment while we connect to the server.",
      });
      return;
    }
    if (status !== "connected") {
      toast({
        title: "Connection Issue",
        description: "Trying to reconnect... Please try again in a few seconds.",
        variant: "destructive",
      });
      return;
    }
    const sent = joinRoom(roomCode);
    if (!sent) {
      toast({
        title: "Failed to join room",
        description: "Connection error. Please try again.",
        variant: "destructive",
      });
      return;
    }
    setJoinDialogOpen(false);
  };

  const handleQuickMatch = () => {
    if (status !== "connected") {
      toast({
        title: "Not Connected",
        description: "Please wait for the connection to establish.",
        variant: "destructive",
      });
      return;
    }
    
    if (quickMatchTimeoutRef.current) {
      clearTimeout(quickMatchTimeoutRef.current);
    }
    
    setIsQuickMatching(true);
    
    quickMatchTimeoutRef.current = setTimeout(() => {
      quickMatchTimeoutRef.current = null;
      setIsQuickMatching(false);
      toast({
        title: "Quick Match Timeout",
        description: "Could not find or create a game. Please try again.",
        variant: "destructive",
      });
    }, 10000);
    
    const availableRoom = rooms.find(
      (room) => room.roomType === "public" && room.status === "waiting" && room.playerCount < room.maxPlayers
    );
    
    if (availableRoom) {
      const sent = joinRoom(availableRoom.roomCode);
      if (!sent) {
        if (quickMatchTimeoutRef.current) {
          clearTimeout(quickMatchTimeoutRef.current);
          quickMatchTimeoutRef.current = null;
        }
        setIsQuickMatching(false);
        toast({
          title: "Failed to join",
          description: "Could not join room. Please try again.",
          variant: "destructive",
        });
      }
    } else {
      const sent = createRoom("Quick Match", "public", {
        maxPlayers: 20,
        turnTimeLimit: 30,
        stackingEnabled: false,
        jumpInEnabled: false,
        zeroSevenEnabled: false,
      });
      if (!sent) {
        if (quickMatchTimeoutRef.current) {
          clearTimeout(quickMatchTimeoutRef.current);
          quickMatchTimeoutRef.current = null;
        }
        setIsQuickMatching(false);
        toast({
          title: "Failed to create",
          description: "Could not create room. Please try again.",
          variant: "destructive",
        });
      }
    }
  };

  const initials = player.name
    .split(" ")
    .map((n) => n[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);

  if (player.isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-pulse text-muted-foreground">Loading...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col">
      <header className="border-b bg-card">
        <div className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-gradient-to-br from-red-500 via-yellow-500 via-green-500 to-blue-500 flex items-center justify-center">
              <span className="text-white font-bold text-sm">UNO</span>
            </div>
            <div>
              <span className="font-bold text-lg">Game Lobby</span>
              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                {status === "connected" ? (
                  <>
                    <Wifi className="w-3 h-3 text-green-500" />
                    <span>Connected</span>
                  </>
                ) : status === "connecting" ? (
                  <>
                    <RefreshCw className="w-3 h-3 animate-spin" />
                    <span>Connecting...</span>
                  </>
                ) : (
                  <>
                    <WifiOff className="w-3 h-3 text-destructive" />
                    <span>Disconnected</span>
                    <button 
                      onClick={() => connect()} 
                      className="ml-1 underline hover:no-underline"
                      data-testid="button-reconnect"
                    >
                      Retry
                    </button>
                  </>
                )}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <ThemeToggle />
            <div className="flex items-center gap-2 bg-muted rounded-full pl-1 pr-3 py-1">
              <Avatar className="w-7 h-7">
                <AvatarImage src={player.profileImageUrl} />
                <AvatarFallback className="text-xs">{initials}</AvatarFallback>
              </Avatar>
              <NameEditor 
                currentName={player.name} 
                onSave={player.updateName}
                isGuest={player.isGuest}
              />
              {player.isGuest && (
                <Badge variant="secondary" className="text-xs">Guest</Badge>
              )}
            </div>
            {player.isGuest ? (
              <Button variant="outline" size="sm" asChild data-testid="button-sign-in">
                <a href="/api/login">
                  <User className="w-4 h-4 mr-2" />
                  Sign In
                </a>
              </Button>
            ) : (
              <Button variant="outline" size="sm" asChild data-testid="button-logout">
                <a href="/api/logout">
                  <LogOut className="w-4 h-4 mr-2" />
                  Logout
                </a>
              </Button>
            )}
          </div>
        </div>
      </header>

      <main className="flex-1 p-4 md:p-6">
        <div className="max-w-7xl mx-auto">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
            <div>
              <h1 className="text-2xl font-bold">Find a Game</h1>
              <p className="text-muted-foreground">
                Join an existing room or create your own
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Button 
                onClick={handleQuickMatch} 
                disabled={isQuickMatching || status !== "connected"}
                variant="default"
                data-testid="button-quick-match"
              >
                <Zap className="w-4 h-4 mr-2" />
                {isQuickMatching ? "Finding Game..." : "Quick Match"}
              </Button>
              
              <Dialog open={joinDialogOpen} onOpenChange={setJoinDialogOpen}>
                <DialogTrigger asChild>
                  <Button variant="outline" data-testid="button-join-with-code">
                    Join with Code
                  </Button>
                </DialogTrigger>
                <DialogContent className="sm:max-w-md">
                  <DialogHeader>
                    <DialogTitle>Join Room</DialogTitle>
                    <DialogDescription>
                      Enter the 6-character room code to join a private game.
                    </DialogDescription>
                  </DialogHeader>
                  <JoinRoomForm onSubmit={handleJoinRoom} />
                </DialogContent>
              </Dialog>

              <Dialog open={createDialogOpen} onOpenChange={setCreateDialogOpen}>
                <DialogTrigger asChild>
                  <Button data-testid="button-open-create-dialog">
                    <Plus className="w-4 h-4 mr-2" />
                    Create Room
                  </Button>
                </DialogTrigger>
                <DialogContent className="sm:max-w-lg max-h-[90vh] overflow-y-auto">
                  <DialogHeader>
                    <DialogTitle>Create New Room</DialogTitle>
                    <DialogDescription>
                      Set up your game room with custom rules and settings.
                    </DialogDescription>
                  </DialogHeader>
                  <RoomSettingsForm onSubmit={handleCreateRoom} isLoading={isCreating} />
                </DialogContent>
              </Dialog>
            </div>
          </div>

          <div className="grid lg:grid-cols-[1fr_280px] gap-6">
            <Tabs defaultValue="public" className="space-y-4">
              <TabsList>
                <TabsTrigger value="public" data-testid="tab-public-rooms">Public Rooms</TabsTrigger>
                <TabsTrigger value="all" data-testid="tab-all-rooms">All Rooms</TabsTrigger>
              </TabsList>

              <TabsContent value="public">
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center justify-between">
                      <span>Available Rooms</span>
                      <Badge variant="outline">{rooms.filter(r => r.roomType === "public").length} rooms</Badge>
                    </CardTitle>
                    <CardDescription>
                      Join a public room to start playing immediately
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <RoomList
                      rooms={rooms.filter(r => r.roomType === "public")}
                      onJoinRoom={handleJoinRoom}
                    />
                  </CardContent>
                </Card>
              </TabsContent>

              <TabsContent value="all">
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center justify-between">
                      <span>All Rooms</span>
                      <Badge variant="outline">{rooms.length} rooms</Badge>
                    </CardTitle>
                    <CardDescription>
                      Browse all available game rooms
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <RoomList
                      rooms={rooms}
                      onJoinRoom={handleJoinRoom}
                    />
                  </CardContent>
                </Card>
              </TabsContent>
            </Tabs>

            <div className="hidden lg:flex lg:flex-col lg:gap-4">
              <PlayerStats playerId={player.id} playerName={player.name} />
              <Leaderboard currentPlayerId={player.id} />
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
