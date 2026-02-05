import { useState, useEffect, useRef, useMemo, useCallback } from "react";
import { cn } from "@/lib/utils";
import { UnoCard, CardBack } from "./uno-card";
import { TurnTimer } from "./turn-timer";
import { CircularPlayerLayout } from "./player-avatar";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import type { ClientGameState, Card } from "@shared/schema";
import { Layers, RotateCw, RotateCcw, Volume2, LogOut, Keyboard } from "lucide-react";

const colorOrder: Record<string, number> = {
  red: 0,
  yellow: 1,
  green: 2,
  blue: 3,
  wild: 4,
};

const typeOrder: Record<string, number> = {
  "0": 0, "1": 1, "2": 2, "3": 3, "4": 4, "5": 5, "6": 6, "7": 7, "8": 8, "9": 9,
  "skip": 10, "reverse": 11, "draw2": 12,
  "wild": 13, "wild_draw4": 14,
};

function sortCards(cards: Card[]): Card[] {
  return [...cards].sort((a, b) => {
    const colorA = colorOrder[a.color] ?? 99;
    const colorB = colorOrder[b.color] ?? 99;
    if (colorA !== colorB) return colorA - colorB;
    
    const typeA = typeOrder[a.type] ?? 99;
    const typeB = typeOrder[b.type] ?? 99;
    return typeA - typeB;
  });
}

interface GameBoardProps {
  gameState: ClientGameState;
  onPlayCard: (cardId: string) => void;
  onDrawCard: () => void;
  onCallUno: () => void;
  onChallengeUno: (playerId: string) => void;
  onSwapHands: (targetPlayerId: string) => void;
  onTargetedDraw: (targetPlayerId: string) => void;
  onExitGame: () => void;
  myPlayerId: string;
  className?: string;
}

export function GameBoard({
  gameState,
  onPlayCard,
  onDrawCard,
  onCallUno,
  onChallengeUno,
  onSwapHands,
  onTargetedDraw,
  onExitGame,
  myPlayerId,
  className,
}: GameBoardProps) {
  const myPlayer = gameState.players.find((p) => p.odic === myPlayerId);
  const currentPlayer = gameState.players[gameState.currentPlayerIndex];
  const isMyTurn = currentPlayer?.odic === myPlayerId;
  
  const hasPendingAction = gameState.pendingAction && gameState.pendingAction.playerId === myPlayerId;
  const pendingActionType = gameState.pendingAction?.type;
  
  const animatedCardsRef = useRef<Set<string>>(new Set());
  const [newCards, setNewCards] = useState<Set<string>>(new Set());
  const [showKeyboardHint, setShowKeyboardHint] = useState(true);
  
  const sortedCards = useMemo(() => sortCards(gameState.myCards), [gameState.myCards]);
  
  const handleKeyDown = useCallback((e: KeyboardEvent) => {
    if (!isMyTurn || gameState.status !== "playing") return;
    
    if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
    
    if (e.code === "Space") {
      e.preventDefault();
      onDrawCard();
      return;
    }
    
    if (e.key === "u" || e.key === "U") {
      e.preventDefault();
      onCallUno();
      return;
    }
    
    const num = parseInt(e.key);
    if (!isNaN(num) && num >= 1 && num <= 9) {
      const cardIndex = num - 1;
      if (cardIndex < sortedCards.length) {
        const card = sortedCards[cardIndex];
        onPlayCard(card.id);
      }
    }
    
    if (e.key === "0") {
      const cardIndex = 9;
      if (cardIndex < sortedCards.length) {
        const card = sortedCards[cardIndex];
        onPlayCard(card.id);
      }
    }
  }, [isMyTurn, gameState.status, onDrawCard, onCallUno, onPlayCard, sortedCards]);
  
  useEffect(() => {
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [handleKeyDown]);
  
  useEffect(() => {
    const timer = setTimeout(() => setShowKeyboardHint(false), 10000);
    return () => clearTimeout(timer);
  }, []);
  
  useEffect(() => {
    const currentCardIds = new Set(gameState.myCards.map((c) => c.id));
    const newCardIds: string[] = [];
    
    currentCardIds.forEach((id) => {
      if (!animatedCardsRef.current.has(id)) {
        newCardIds.push(id);
        animatedCardsRef.current.add(id);
      }
    });
    
    if (newCardIds.length > 0) {
      setNewCards(new Set(newCardIds));
      const timer = setTimeout(() => {
        setNewCards(new Set());
      }, 500);
      return () => clearTimeout(timer);
    }
  }, [gameState.myCards]);
  
  return (
    <div className={cn("flex flex-col h-full bg-gradient-to-b from-emerald-900 via-emerald-800 to-emerald-900 relative overflow-hidden", className)}>
      <div className="absolute inset-0 opacity-20 pointer-events-none" data-testid="game-table-texture">
        <div className="absolute inset-0" style={{
          backgroundImage: `radial-gradient(circle at 2px 2px, rgba(255,255,255,0.15) 1px, transparent 0)`,
          backgroundSize: '24px 24px'
        }} />
      </div>

      <div className="absolute top-4 left-4 z-30">
        <Button
          variant="outline"
          size="sm"
          onClick={onExitGame}
          className="bg-black/30 backdrop-blur-sm border-white/20 text-white hover:bg-red-600/80 hover:border-red-500"
          data-testid="button-exit-game"
        >
          <LogOut className="w-4 h-4 mr-2" />
          Exit Game
        </Button>
      </div>

      {hasPendingAction && (
        <div className="absolute inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center" data-testid="pending-action-overlay">
          <div className="bg-gradient-to-b from-gray-800 to-gray-900 rounded-xl p-6 border border-white/20 shadow-2xl max-w-md w-full mx-4">
            <h3 className="text-xl font-bold text-white text-center mb-2">
              {pendingActionType === "swap_hands" ? "Choose a Player to Swap Hands With" : "Choose a Player to Draw 5 Cards"}
            </h3>
            <p className="text-white/60 text-center text-sm mb-4">
              {pendingActionType === "swap_hands" 
                ? "You played Wild Swap Hands! Select an opponent to exchange all cards with." 
                : "You played Targeted Draw! Select an opponent who will draw 5 cards."}
            </p>
            <div className="space-y-2">
              {gameState.players
                .filter(p => p.odic !== myPlayerId && p.isConnected)
                .map(player => (
                  <button
                    key={player.odic}
                    onClick={() => {
                      if (pendingActionType === "swap_hands") {
                        onSwapHands(player.odic);
                      } else {
                        onTargetedDraw(player.odic);
                      }
                    }}
                    className="w-full flex items-center justify-between p-3 rounded-lg bg-white/10 hover:bg-white/20 transition-colors border border-white/10 hover:border-white/30"
                    data-testid={`select-player-${player.odic}`}
                  >
                    <div className="flex items-center gap-3">
                      {player.profileImageUrl ? (
                        <img src={player.profileImageUrl} alt={player.odisplayName} className="w-10 h-10 rounded-full" />
                      ) : (
                        <div className="w-10 h-10 rounded-full bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center text-white font-bold">
                          {player.odisplayName.charAt(0).toUpperCase()}
                        </div>
                      )}
                      <span className="text-white font-medium">{player.odisplayName}</span>
                    </div>
                    <Badge variant="secondary" className="bg-black/30">
                      {player.cardCount} cards
                    </Badge>
                  </button>
                ))}
            </div>
          </div>
        </div>
      )}

      <div className="relative flex-1 flex flex-col min-h-0">
        <div className="flex-1 relative min-h-0">
          <CircularPlayerLayout
            players={gameState.players}
            currentPlayerIndex={gameState.currentPlayerIndex}
            myPlayerId={myPlayer?.odic || ""}
            className="absolute inset-0"
          />

          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 flex flex-col items-center gap-4 z-10">
            <div 
              className="flex items-center gap-2 px-4 py-2 rounded-full bg-black/30 backdrop-blur-sm border border-white/20 text-white/90"
              data-testid="direction-indicator"
            >
              {gameState.direction === "clockwise" ? (
                <RotateCw className="w-5 h-5 animate-spin-slow" />
              ) : (
                <RotateCcw className="w-5 h-5 animate-spin-slow-reverse" />
              )}
              <span className="font-medium text-sm">
                {gameState.direction === "clockwise" ? "Clockwise" : "Counter-clockwise"}
              </span>
            </div>

            <div className="flex items-center gap-8">
              <button
                onClick={onDrawCard}
                disabled={!gameState.isMyTurn || gameState.status !== "playing"}
                className={cn(
                  "group relative transition-all duration-200",
                  gameState.isMyTurn && "cursor-pointer hover:brightness-110",
                  !gameState.isMyTurn && "opacity-70 cursor-not-allowed"
                )}
                data-testid="button-draw-card"
              >
                <div className="relative">
                  <CardBack size="lg" />
                  <CardBack size="lg" className="absolute top-1 left-1 -z-10 opacity-70" />
                  <CardBack size="lg" className="absolute top-2 left-2 -z-20 opacity-50" />
                  <CardBack size="lg" className="absolute top-3 left-3 -z-30 opacity-30" />
                </div>
                <div className="absolute -bottom-3 left-1/2 -translate-x-1/2 bg-black/60 backdrop-blur-sm px-3 py-1 rounded-full border border-white/20 flex items-center gap-1.5">
                  <Layers className="w-3.5 h-3.5 text-white/80" />
                  <span className="text-sm font-bold text-white" data-testid="draw-pile-count">{gameState.drawPileCount}</span>
                </div>
                {gameState.isMyTurn && (
                  <div className="absolute -top-2 left-1/2 -translate-x-1/2 text-xs font-bold text-white bg-primary px-2 py-0.5 rounded-full animate-bounce">
                    Draw
                  </div>
                )}
              </button>

              <div className="relative" data-testid="discard-pile">
                <div className="absolute -inset-4 bg-black/20 rounded-3xl backdrop-blur-sm" />
                <div className="relative p-4 bg-gradient-to-br from-white/10 to-transparent rounded-2xl border border-white/20">
                  {gameState.topDiscardCard ? (
                    <div className="relative">
                      <UnoCard card={gameState.topDiscardCard} size="xl" />
                      
                      {gameState.currentColor && gameState.topDiscardCard.color === "wild" && (
                        <div 
                          className={cn(
                            "absolute -top-4 -right-4 w-10 h-10 rounded-full border-4 border-white shadow-xl",
                            "flex items-center justify-center font-bold text-xs text-white",
                            gameState.currentColor === "red" && "bg-red-500",
                            gameState.currentColor === "blue" && "bg-blue-500",
                            gameState.currentColor === "green" && "bg-green-500",
                            gameState.currentColor === "yellow" && "bg-yellow-500 text-gray-800"
                          )}
                          data-testid="current-color-indicator"
                        >
                          {gameState.currentColor.charAt(0).toUpperCase()}
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="w-28 h-42 rounded-xl border-2 border-dashed border-white/30 flex items-center justify-center text-white/50">
                      Discard
                    </div>
                  )}
                </div>
              </div>
            </div>

            {gameState.pendingDrawCount > 0 && (
              <div 
                className="bg-red-600 text-white px-6 py-3 rounded-full font-black text-xl shadow-lg shadow-red-500/50 animate-pulse"
                data-testid="pending-draw-indicator"
              >
                DRAW +{gameState.pendingDrawCount}
              </div>
            )}

            <div className="flex flex-wrap items-center justify-center gap-4">
              <TurnTimer
                turnStartTime={gameState.turnStartTime}
                turnTimeLimit={gameState.settings.turnTimeLimit}
                isMyTurn={gameState.isMyTurn}
              />
              
              {currentPlayer && (
                <div 
                  className="px-4 py-2 rounded-full font-medium bg-black/40 backdrop-blur-sm border border-white/20 text-white"
                  data-testid="turn-indicator"
                >
                  {gameState.isMyTurn ? (
                    <span className="text-primary font-bold">Your Turn!</span>
                  ) : (
                    <span>{currentPlayer.odisplayName}'s turn</span>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      <div className="relative bg-gradient-to-t from-black/60 to-black/30 backdrop-blur-md border-t border-white/10 p-4 z-20 shrink-0">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
          <div className="flex items-center gap-3">
            <span className="text-white/80 text-sm font-medium">
              Your Hand
            </span>
            <Badge variant="secondary" className="bg-white/20 text-white border-0" data-testid="hand-card-count">
              {gameState.myCards.length} cards
            </Badge>
            {showKeyboardHint && (
              <Tooltip>
                <TooltipTrigger asChild>
                  <div className="flex items-center gap-1 text-white/50 text-xs animate-pulse cursor-help">
                    <Keyboard className="w-3 h-3" />
                    <span>Shortcuts</span>
                  </div>
                </TooltipTrigger>
                <TooltipContent side="top" className="max-w-xs">
                  <div className="text-xs space-y-1">
                    <div><kbd className="px-1 bg-muted rounded">1-9,0</kbd> Play card by position</div>
                    <div><kbd className="px-1 bg-muted rounded">Space</kbd> Draw card</div>
                    <div><kbd className="px-1 bg-muted rounded">U</kbd> Call UNO</div>
                  </div>
                </TooltipContent>
              </Tooltip>
            )}
          </div>
          
          <div className="flex gap-2">
            {gameState.myCards.length <= 2 && gameState.isMyTurn && (
              <Button
                onClick={onCallUno}
                variant="destructive"
                data-testid="button-call-uno"
              >
                <Volume2 className="w-4 h-4 mr-2" />
                Call UNO!
              </Button>
            )}
          </div>
        </div>

        <div className="overflow-x-auto pb-2 -mx-4 px-4" style={{ minHeight: '140px' }}>
          <div className="flex justify-center items-end min-w-max h-[130px]" data-testid="player-hand">
            {sortCards(gameState.myCards).map((card, index) => {
              const isPlayable = gameState.playableCardIds.includes(card.id);
              const isNewCard = newCards.has(card.id);
              const totalCards = gameState.myCards.length;
              const middleIndex = (totalCards - 1) / 2;
              const offset = Math.abs(index - middleIndex);
              const yOffset = offset * 2;
              const rotation = (index - middleIndex) * 3;
              
              const shortcutKey = index < 9 ? (index + 1).toString() : index === 9 ? "0" : null;
              
              return (
                <div
                  key={card.id}
                  style={{
                    transform: `translateY(${yOffset}px) rotate(${rotation}deg)`,
                    marginLeft: index > 0 ? "-1.5rem" : "0",
                    zIndex: isPlayable && gameState.isMyTurn ? 50 : index,
                    animationDelay: isNewCard ? `${index * 50}ms` : undefined,
                  }}
                  className={cn(
                    "relative transition-all duration-200",
                    isPlayable && gameState.isMyTurn && "hover:z-[100]",
                    isNewCard && "animate-card-deal"
                  )}
                >
                  {shortcutKey && isMyTurn && (
                    <div 
                      className="absolute -top-2 left-1/2 -translate-x-1/2 z-10 bg-black/80 text-white text-[10px] font-bold w-4 h-4 rounded flex items-center justify-center border border-white/30"
                      data-testid={`card-shortcut-${shortcutKey}`}
                    >
                      {shortcutKey}
                    </div>
                  )}
                  <UnoCard
                    card={card}
                    isPlayable={isPlayable && gameState.isMyTurn}
                    onClick={() => onPlayCard(card.id)}
                    size="lg"
                  />
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {gameState.lastAction && gameState.status !== "finished" && (
        <div 
          className="absolute top-20 left-1/2 -translate-x-1/2 bg-black/70 backdrop-blur-md text-white px-6 py-3 rounded-full border border-white/20 shadow-xl animate-fade-in-out z-50"
          data-testid="last-action-notification"
        >
          <span className="font-medium">{gameState.lastAction}</span>
        </div>
      )}
    </div>
  );
}
