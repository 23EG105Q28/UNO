import { useState, useCallback, useEffect, useRef } from "react";
import { useRoute, useLocation } from "wouter";
import { GameBoard } from "@/components/game-board";
import { WaitingRoom } from "@/components/waiting-room";
import { GameOver } from "@/components/game-over";
import { ColorPicker } from "@/components/color-picker";
import { GameChat } from "@/components/game-chat";
import { EmoteBar, FloatingEmote } from "@/components/emote-bar";
import { SoundToggle } from "@/components/sound-toggle";
import { ThemeToggle } from "@/components/theme-toggle";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { usePlayer } from "@/hooks/use-player";
import { useWebSocket } from "@/hooks/use-websocket";
import { useSound } from "@/hooks/use-sound";
import { useToast } from "@/hooks/use-toast";
import { Home, Wifi, WifiOff, RefreshCw } from "lucide-react";
import { Link } from "wouter";
import type { ClientGameState, CardColor, ChatMessage, EmoteType } from "@shared/schema";

interface FloatingEmoteData {
  id: string;
  emote: EmoteType;
  playerName: string;
  position: { x: number; y: number };
}

export function GamePage() {
  const [, params] = useRoute("/game/:roomCode");
  const [, navigate] = useLocation();
  const { toast } = useToast();
  const { playSound, setEnabled: setSoundEnabled } = useSound();
  const player = usePlayer();
  const [gameState, setGameState] = useState<ClientGameState | null>(null);
  const [showColorPicker, setShowColorPicker] = useState(false);
  const [pendingCardId, setPendingCardId] = useState<string | null>(null);
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [floatingEmotes, setFloatingEmotes] = useState<FloatingEmoteData[]>([]);
  const prevGameState = useRef<ClientGameState | null>(null);

  const handleGameState = useCallback((state: ClientGameState) => {
    const prev = prevGameState.current;
    
    if (prev?.status === "waiting" && state.status === "playing") {
      playSound("gameStart");
    }
    
    if (state.isMyTurn && !prev?.isMyTurn && state.status === "playing") {
      playSound("yourTurn");
    }
    
    if (state.status === "finished" && prev?.status === "playing") {
      if (state.winnerId === player.id) {
        playSound("gameWin");
      } else {
        playSound("gameLose");
      }
    }
    
    prevGameState.current = state;
    setGameState(state);
  }, [playSound, player.id]);

  const handleError = useCallback((error: string) => {
    toast({
      title: "Error",
      description: error,
      variant: "destructive",
    });
  }, [toast]);

  const handlePlayerJoined = useCallback((playerName: string) => {
    playSound("playerJoin");
    toast({
      title: "Player joined",
      description: `${playerName} joined the game`,
    });
  }, [toast, playSound]);

  const handlePlayerLeft = useCallback((playerName: string) => {
    playSound("playerLeave");
    toast({
      title: "Player left",
      description: `${playerName} left the game`,
    });
  }, [toast, playSound]);

  const handleChatMessage = useCallback((message: ChatMessage) => {
    setChatMessages((prev) => [...prev.slice(-49), message]);
    if (message.playerId !== player.id) {
      playSound("notification");
    }
  }, [playSound, player.id]);

  const handleEmote = useCallback((playerId: string, playerName: string, emote: EmoteType) => {
    const id = Math.random().toString(36).substring(2, 9);
    const x = Math.random() * (window.innerWidth - 200) + 100;
    const y = Math.random() * (window.innerHeight / 2) + 100;
    
    setFloatingEmotes((prev) => [...prev, { id, emote, playerName, position: { x, y } }]);
  }, []);

  const removeFloatingEmote = useCallback((id: string) => {
    setFloatingEmotes((prev) => prev.filter((e) => e.id !== id));
  }, []);

  const {
    status,
    joinRoom,
    leaveRoom,
    startGame,
    playCard,
    drawCard,
    callUno,
    challengeUno,
    swapHands,
    targetedDraw,
    chooseColor,
    kickPlayer,
    sendChatMessage,
    sendEmote,
  } = useWebSocket({
    playerId: player.id,
    playerName: player.name,
    onGameState: handleGameState,
    onError: handleError,
    onPlayerJoined: handlePlayerJoined,
    onPlayerLeft: handlePlayerLeft,
    onChatMessage: handleChatMessage,
    onEmote: handleEmote,
  });

  const [hasJoined, setHasJoined] = useState(false);
  const prevStatus = useRef(status);

  useEffect(() => {
    if (prevStatus.current !== "connected" && status === "connected") {
      setHasJoined(false);
    }
    prevStatus.current = status;
  }, [status]);

  useEffect(() => {
    if (params?.roomCode && status === "connected" && !hasJoined) {
      joinRoom(params.roomCode);
      setHasJoined(true);
    }
  }, [params?.roomCode, status, hasJoined, joinRoom]);

  const handlePlayCard = (cardId: string) => {
    const card = gameState?.myCards.find(c => c.id === cardId);
    if (card && (card.color === "wild" || card.type === "wild" || card.type === "wild_draw4" || card.type === "wild_swap_hands" || card.type === "wild_targeted_draw")) {
      setPendingCardId(cardId);
      setShowColorPicker(true);
    } else {
      playCard(cardId);
    }
  };

  const handleColorSelect = (color: CardColor) => {
    if (pendingCardId) {
      playCard(pendingCardId, color);
      setPendingCardId(null);
    }
    setShowColorPicker(false);
  };

  const handleLeaveRoom = () => {
    leaveRoom();
    navigate("/lobby");
  };

  const handlePlayAgain = () => {
    startGame();
  };

  if (player.isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-pulse text-muted-foreground">Loading...</div>
      </div>
    );
  }

  if (!gameState) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-4">
        <div className="flex items-center gap-2">
          {status === "connected" ? (
            <>
              <RefreshCw className="w-5 h-5 animate-spin text-primary" />
              <span>Joining room {params?.roomCode}...</span>
            </>
          ) : status === "connecting" ? (
            <>
              <RefreshCw className="w-5 h-5 animate-spin" />
              <span>Connecting to server...</span>
            </>
          ) : (
            <>
              <WifiOff className="w-5 h-5 text-destructive" />
              <span className="text-destructive">Connection lost</span>
            </>
          )}
        </div>
        <Button variant="outline" asChild>
          <Link href="/lobby">
            <Home className="w-4 h-4 mr-2" />
            Back to Lobby
          </Link>
        </Button>
      </div>
    );
  }

  const isHost = gameState.hostId === player.id;

  return (
    <div className="h-screen flex flex-col">
      <header className="h-14 border-b bg-card flex items-center justify-between px-4 shrink-0">
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="icon" asChild data-testid="button-home">
            <Link href="/lobby">
              <Home className="w-5 h-5" />
            </Link>
          </Button>
          <div className="flex items-center gap-2">
            <span className="font-semibold">{gameState.roomName}</span>
            <Badge variant="outline" className="font-mono">
              {gameState.roomCode}
            </Badge>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1 text-xs text-muted-foreground">
            {status === "connected" ? (
              <Wifi className="w-3 h-3 text-green-500" />
            ) : (
              <WifiOff className="w-3 h-3 text-destructive" />
            )}
          </div>
          <Badge variant="secondary">
            {gameState.players.length}/{gameState.settings.maxPlayers}
          </Badge>
          <EmoteBar onSendEmote={sendEmote} />
          <SoundToggle onToggle={setSoundEnabled} />
          <ThemeToggle />
        </div>
      </header>

      <main className="flex-1 min-h-0">
        {gameState.status === "waiting" && (
          <WaitingRoom
            gameState={gameState}
            isHost={isHost}
            myPlayerId={player.id}
            onStartGame={startGame}
            onLeaveRoom={handleLeaveRoom}
            onKickPlayer={kickPlayer}
          />
        )}

        {gameState.status === "playing" && (
          <GameBoard
            gameState={gameState}
            onPlayCard={handlePlayCard}
            onDrawCard={drawCard}
            onCallUno={callUno}
            onChallengeUno={challengeUno}
            onSwapHands={swapHands}
            onTargetedDraw={targetedDraw}
            onExitGame={handleLeaveRoom}
            myPlayerId={player.id}
          />
        )}

        {gameState.status === "finished" && (
          <GameOver
            gameState={gameState}
            onPlayAgain={handlePlayAgain}
            onLeaveRoom={handleLeaveRoom}
            myPlayerId={player.id}
          />
        )}
      </main>

      <ColorPicker
        open={showColorPicker}
        onSelect={handleColorSelect}
      />

      {/* Chat Panel */}
      <div className="fixed bottom-4 right-4 z-40">
        <GameChat
          messages={chatMessages}
          onSendMessage={sendChatMessage}
          currentPlayerId={player.id}
        />
      </div>

      {/* Floating Emotes */}
      {floatingEmotes.map((emote) => (
        <FloatingEmote
          key={emote.id}
          emote={emote.emote}
          playerName={emote.playerName}
          position={emote.position}
          onComplete={() => removeFloatingEmote(emote.id)}
        />
      ))}
    </div>
  );
}
