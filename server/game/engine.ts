import { randomUUID } from "crypto";
import type {
  GameState,
  GamePlayer,
  Card,
  CardColor,
  RoomSettings,
  RoomType,
  ClientGameState,
  Placement,
} from "@shared/schema";
import { createDeck, shuffleDeck, dealCards, getPlayableCards, canPlayCard, isDrawCard, getDrawAmount } from "./deck";

function generateRoomCode(): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let code = "";
  for (let i = 0; i < 6; i++) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return code;
}

export function createGameState(
  hostId: string,
  hostName: string,
  roomName: string,
  roomType: RoomType,
  settings: RoomSettings
): GameState {
  return {
    roomId: randomUUID(),
    roomCode: generateRoomCode(),
    roomType,
    roomName,
    hostId,
    settings,
    status: "waiting",
    players: [
      {
        odic: hostId,
        odisplayName: hostName,
        cards: [],
        isConnected: true,
        isHost: true,
        hasCalledUno: false,
        turnOrder: 0,
      },
    ],
    spectators: [],
    currentPlayerIndex: 0,
    direction: "clockwise",
    drawPile: [],
    discardPile: [],
    currentColor: null,
    turnStartTime: null,
    winnerId: null,
    placements: [],
    pendingDrawCount: 0,
    pendingAction: null,
    lastAction: null,
  };
}

export function addPlayer(
  state: GameState,
  playerId: string,
  playerName: string,
  profileImageUrl?: string
): GameState {
  const existingPlayer = state.players.find((p) => p.odic === playerId);
  if (existingPlayer) {
    existingPlayer.isConnected = true;
    if (profileImageUrl) existingPlayer.profileImageUrl = profileImageUrl;
    return state;
  }

  const existingSpectator = state.spectators.find((s) => s.odic === playerId);
  if (existingSpectator) {
    return state;
  }

  if (state.status !== "waiting") {
    state.spectators.push({ odic: playerId, odisplayName: playerName });
    return state;
  }

  if (state.players.length >= state.settings.maxPlayers) {
    state.spectators.push({ odic: playerId, odisplayName: playerName });
    return state;
  }

  state.players.push({
    odic: playerId,
    odisplayName: playerName,
    profileImageUrl,
    cards: [],
    isConnected: true,
    isHost: false,
    hasCalledUno: false,
    turnOrder: state.players.length,
  });

  return state;
}

export function removePlayer(state: GameState, playerId: string): GameState {
  const playerIndex = state.players.findIndex((p) => p.odic === playerId);
  
  if (playerIndex === -1) {
    state.spectators = state.spectators.filter((s) => s.odic !== playerId);
    return state;
  }

  const player = state.players[playerIndex];

  if (state.status === "waiting") {
    state.players = state.players.filter((p) => p.odic !== playerId);
    
    if (player.isHost && state.players.length > 0) {
      state.players[0].isHost = true;
      state.hostId = state.players[0].odic;
    }

    state.players.forEach((p, i) => {
      p.turnOrder = i;
    });
  } else if (state.status === "playing") {
    player.isConnected = false;

    // Add the exiting player to placements
    const currentPosition = state.placements.length + 1;
    state.placements.unshift({
      odic: player.odic,
      odisplayName: player.odisplayName,
      position: currentPosition,
      reason: "exit",
    });

    // Check if only one connected player remains
    const connectedPlayers = state.players.filter((p) => p.isConnected);
    
    if (connectedPlayers.length === 1) {
      // Declare the remaining player as winner
      const winner = connectedPlayers[0];
      state.status = "finished";
      state.winnerId = winner.odic;
      
      // Add winner to placements at position 1
      state.placements.unshift({
        odic: winner.odic,
        odisplayName: winner.odisplayName,
        position: 1,
        reason: "winner",
      });
      
      // Recalculate positions (winner is 1, others in order of exit)
      state.placements.forEach((p, i) => {
        p.position = i + 1;
      });
      
      state.lastAction = `${winner.odisplayName} wins! All other players have left.`;
    } else if (state.currentPlayerIndex === playerIndex) {
      advanceTurn(state);
    }
  }

  return state;
}

export function startGame(state: GameState): GameState {
  if (state.status !== "waiting") {
    throw new Error("Game already started");
  }

  if (state.players.length < 2) {
    throw new Error("Need at least 2 players to start");
  }

  let deck = shuffleDeck(createDeck(state.settings.noMercyMode || false));

  for (const player of state.players) {
    const { dealt, remaining } = dealCards(deck, 7);
    player.cards = dealt;
    deck = remaining;
  }

  let startCardIndex = deck.findIndex(
    (card) => card.color !== "wild" && !["skip", "reverse", "draw2"].includes(card.type)
  );
  if (startCardIndex === -1) startCardIndex = 0;

  const startCard = deck[startCardIndex];
  deck.splice(startCardIndex, 1);

  state.drawPile = deck;
  state.discardPile = [startCard];
  state.currentColor = startCard.color === "wild" ? "red" : startCard.color;
  state.status = "playing";
  state.currentPlayerIndex = 0;
  state.turnStartTime = Date.now();
  state.lastAction = `Game started! ${state.players[0].odisplayName} goes first.`;

  return state;
}

function advanceTurn(state: GameState): void {
  const increment = state.direction === "clockwise" ? 1 : -1;
  let nextIndex = state.currentPlayerIndex;
  let attempts = 0;

  do {
    nextIndex = (nextIndex + increment + state.players.length) % state.players.length;
    attempts++;
  } while (!state.players[nextIndex].isConnected && attempts < state.players.length);

  state.currentPlayerIndex = nextIndex;
  state.turnStartTime = Date.now();

  const currentPlayer = state.players[state.currentPlayerIndex];
  if (currentPlayer.hasCalledUno && currentPlayer.cards.length > 1) {
    currentPlayer.hasCalledUno = false;
  }
}

function reshuffleDiscardIntoDraw(state: GameState): void {
  if (state.discardPile.length <= 1) return;

  const topCard = state.discardPile[state.discardPile.length - 1];
  const cardsToShuffle = state.discardPile.slice(0, -1);
  
  state.drawPile = shuffleDeck([...state.drawPile, ...cardsToShuffle]);
  state.discardPile = [topCard];
}

export function playCard(
  state: GameState,
  playerId: string,
  cardId: string,
  chosenColor?: CardColor
): GameState {
  if (state.status !== "playing") {
    throw new Error("Game is not in progress");
  }

  const currentPlayer = state.players[state.currentPlayerIndex];
  if (currentPlayer.odic !== playerId) {
    throw new Error("Not your turn");
  }

  const cardIndex = currentPlayer.cards.findIndex((c) => c.id === cardId);
  if (cardIndex === -1) {
    throw new Error("Card not in hand");
  }

  const card = currentPlayer.cards[cardIndex];
  const topCard = state.discardPile[state.discardPile.length - 1];

  if (!canPlayCard(card, topCard, state.currentColor, state.pendingDrawCount, state.settings)) {
    throw new Error("Cannot play this card");
  }

  currentPlayer.cards.splice(cardIndex, 1);
  state.discardPile.push(card);

  if (card.color === "wild") {
    if (chosenColor && chosenColor !== "wild") {
      state.currentColor = chosenColor;
    } else {
      state.currentColor = "red";
    }
  } else {
    state.currentColor = card.color;
  }

  state.lastAction = `${currentPlayer.odisplayName} played ${card.type} ${card.color}`;

  const noMercy = state.settings.noMercyMode || false;
  
  switch (card.type) {
    case "skip":
      advanceTurn(state);
      state.lastAction += ` - Next player skipped!`;
      break;

    case "reverse":
      state.direction = state.direction === "clockwise" ? "counterclockwise" : "clockwise";
      if (state.players.length === 2) {
        advanceTurn(state);
      }
      state.lastAction += ` - Direction reversed!`;
      break;

    case "skip_all":
      if (currentPlayer.cards.length === 0) {
        state.status = "finished";
        state.winnerId = playerId;
        state.placements.unshift({
          odic: currentPlayer.odic,
          odisplayName: currentPlayer.odisplayName,
          position: 1,
          reason: "winner",
        });
        const remaining = state.players
          .filter((p) => p.odic !== playerId && p.isConnected)
          .sort((a, b) => a.cards.length - b.cards.length);
        remaining.forEach((p) => {
          state.placements.push({
            odic: p.odic,
            odisplayName: p.odisplayName,
            position: state.placements.length + 1,
            reason: "exit",
          });
        });
        state.lastAction = `${currentPlayer.odisplayName} wins the game!`;
      } else {
        state.lastAction = `${currentPlayer.odisplayName} played Skip All - Playing again!`;
      }
      return state;

    case "draw2":
    case "wild_draw4":
    case "draw6":
    case "draw10": {
      const drawAmount = getDrawAmount(card.type);
      if (noMercy || state.settings.stackDrawCards) {
        state.pendingDrawCount += drawAmount;
        state.lastAction = `${currentPlayer.odisplayName} played +${drawAmount}! (Stack: ${state.pendingDrawCount})`;
      } else {
        advanceTurn(state);
        const targetPlayer = state.players[state.currentPlayerIndex];
        for (let i = 0; i < drawAmount; i++) {
          if (state.drawPile.length === 0) reshuffleDiscardIntoDraw(state);
          if (state.drawPile.length > 0) {
            targetPlayer.cards.push(state.drawPile.pop()!);
          }
        }
        state.lastAction += ` - ${targetPlayer.odisplayName} draws ${drawAmount}!`;
      }
      break;
    }

    case "wild_swap_hands":
      state.pendingAction = { type: "swap_hands", playerId: currentPlayer.odic };
      state.lastAction = `${currentPlayer.odisplayName} played Swap Hands - Choose a player!`;
      return state;

    case "wild_targeted_draw":
      state.pendingAction = { type: "targeted_draw", playerId: currentPlayer.odic };
      state.lastAction = `${currentPlayer.odisplayName} played Targeted Draw - Choose a player to draw 5!`;
      return state;
  }

  if (currentPlayer.cards.length === 0) {
    state.status = "finished";
    state.winnerId = playerId;
    
    // Add winner to placements
    state.placements.unshift({
      odic: currentPlayer.odic,
      odisplayName: currentPlayer.odisplayName,
      position: 1,
      reason: "winner",
    });
    
    // Add remaining players to placements in order of their card count
    const remainingPlayers = state.players
      .filter((p) => p.odic !== playerId && p.isConnected)
      .sort((a, b) => a.cards.length - b.cards.length);
    
    remainingPlayers.forEach((p) => {
      state.placements.push({
        odic: p.odic,
        odisplayName: p.odisplayName,
        position: state.placements.length + 1,
        reason: "exit",
      });
    });
    
    state.lastAction = `${currentPlayer.odisplayName} wins the game!`;
    return state;
  }

  advanceTurn(state);

  return state;
}

export function drawCard(state: GameState, playerId: string): GameState {
  if (state.status !== "playing") {
    throw new Error("Game is not in progress");
  }

  const currentPlayer = state.players[state.currentPlayerIndex];
  if (currentPlayer.odic !== playerId) {
    throw new Error("Not your turn");
  }

  const drawCount = state.pendingDrawCount > 0 ? state.pendingDrawCount : 1;
  const noMercy = state.settings.noMercyMode || false;

  if (noMercy && drawCount >= 25) {
    state.status = "finished";
    
    const connectedPlayers = state.players.filter(p => p.isConnected && p.odic !== playerId);
    if (connectedPlayers.length > 0) {
      const remainingPlayers = connectedPlayers.sort((a, b) => a.cards.length - b.cards.length);
      const winner = remainingPlayers[0];
      state.winnerId = winner.odic;
      
      state.placements.push({
        odic: winner.odic,
        odisplayName: winner.odisplayName,
        position: 1,
        reason: "winner",
      });
      
      remainingPlayers.slice(1).forEach((p) => {
        state.placements.push({
          odic: p.odic,
          odisplayName: p.odisplayName,
          position: state.placements.length + 1,
          reason: "exit",
        });
      });
      
      state.placements.push({
        odic: currentPlayer.odic,
        odisplayName: currentPlayer.odisplayName,
        position: state.placements.length + 1,
        reason: "exit",
      });
    }
    
    state.lastAction = `NO MERCY! ${currentPlayer.odisplayName} had to draw ${drawCount} cards - INSTANT LOSS!`;
    state.pendingDrawCount = 0;
    return state;
  }

  for (let i = 0; i < drawCount; i++) {
    if (state.drawPile.length === 0) {
      reshuffleDiscardIntoDraw(state);
    }
    if (state.drawPile.length > 0) {
      currentPlayer.cards.push(state.drawPile.pop()!);
    }
  }

  state.lastAction = `${currentPlayer.odisplayName} drew ${drawCount} card${drawCount > 1 ? "s" : ""}`;
  state.pendingDrawCount = 0;
  
  currentPlayer.hasCalledUno = false;

  advanceTurn(state);

  return state;
}

export function swapHands(state: GameState, playerId: string, targetPlayerId: string): GameState {
  if (state.status !== "playing") {
    throw new Error("Game is not in progress");
  }
  
  if (!state.pendingAction || state.pendingAction.type !== "swap_hands" || state.pendingAction.playerId !== playerId) {
    throw new Error("No pending swap hands action");
  }
  
  const player = state.players.find(p => p.odic === playerId);
  const targetPlayer = state.players.find(p => p.odic === targetPlayerId);
  
  if (!player || !targetPlayer) {
    throw new Error("Player not found");
  }
  
  if (targetPlayer.odic === playerId) {
    throw new Error("Cannot swap hands with yourself");
  }
  
  const tempCards = player.cards;
  player.cards = targetPlayer.cards;
  targetPlayer.cards = tempCards;
  
  state.pendingAction = null;
  state.lastAction = `${player.odisplayName} swapped hands with ${targetPlayer.odisplayName}!`;
  
  if (player.cards.length === 0) {
    state.status = "finished";
    state.winnerId = playerId;
    state.placements.unshift({
      odic: player.odic,
      odisplayName: player.odisplayName,
      position: 1,
      reason: "winner",
    });
    state.lastAction = `${player.odisplayName} wins by swapping to an empty hand!`;
    return state;
  }
  
  advanceTurn(state);
  return state;
}

export function targetedDraw(state: GameState, playerId: string, targetPlayerId: string): GameState {
  if (state.status !== "playing") {
    throw new Error("Game is not in progress");
  }
  
  if (!state.pendingAction || state.pendingAction.type !== "targeted_draw" || state.pendingAction.playerId !== playerId) {
    throw new Error("No pending targeted draw action");
  }
  
  const player = state.players.find(p => p.odic === playerId);
  const targetPlayer = state.players.find(p => p.odic === targetPlayerId);
  
  if (!player || !targetPlayer) {
    throw new Error("Player not found");
  }
  
  for (let i = 0; i < 5; i++) {
    if (state.drawPile.length === 0) reshuffleDiscardIntoDraw(state);
    if (state.drawPile.length > 0) {
      targetPlayer.cards.push(state.drawPile.pop()!);
    }
  }
  
  state.pendingAction = null;
  state.lastAction = `${targetPlayer.odisplayName} was targeted and draws 5 cards!`;
  
  advanceTurn(state);
  return state;
}

export function callUno(state: GameState, playerId: string): GameState {
  const player = state.players.find((p) => p.odic === playerId);
  if (!player) {
    throw new Error("Player not found");
  }

  if (player.cards.length <= 2) {
    player.hasCalledUno = true;
    state.lastAction = `${player.odisplayName} called UNO!`;
  }

  return state;
}

export function challengeUno(state: GameState, challengerId: string, targetId: string): GameState {
  const target = state.players.find((p) => p.odic === targetId);
  if (!target) {
    throw new Error("Target player not found");
  }

  const noMercy = state.settings.noMercyMode || false;
  const penaltyCards = noMercy ? 5 : 2;

  if (target.cards.length === 1 && !target.hasCalledUno) {
    for (let i = 0; i < penaltyCards; i++) {
      if (state.drawPile.length === 0) reshuffleDiscardIntoDraw(state);
      if (state.drawPile.length > 0) {
        target.cards.push(state.drawPile.pop()!);
      }
    }
    state.lastAction = `${target.odisplayName} forgot to call UNO and draws ${penaltyCards} cards!`;
  }

  return state;
}

export function handleTurnTimeout(state: GameState): GameState {
  if (state.status !== "playing") return state;

  const currentPlayer = state.players[state.currentPlayerIndex];
  
  if (state.drawPile.length === 0) {
    reshuffleDiscardIntoDraw(state);
  }
  if (state.drawPile.length > 0) {
    currentPlayer.cards.push(state.drawPile.pop()!);
  }

  state.lastAction = `${currentPlayer.odisplayName} timed out and drew a card`;
  
  advanceTurn(state);

  return state;
}

export function getClientGameState(state: GameState, playerId: string): ClientGameState {
  const player = state.players.find((p) => p.odic === playerId);
  const myCards = player?.cards || [];
  const topCard = state.discardPile[state.discardPile.length - 1] || null;
  
  const playableCards = state.status === "playing" && player && state.players[state.currentPlayerIndex].odic === playerId
    ? getPlayableCards(myCards, topCard, state.currentColor, state.pendingDrawCount, state.settings)
    : [];

  return {
    roomId: state.roomId,
    roomCode: state.roomCode,
    roomType: state.roomType,
    roomName: state.roomName,
    hostId: state.hostId,
    settings: state.settings,
    status: state.status,
    players: state.players.map((p) => ({
      odic: p.odic,
      odisplayName: p.odisplayName,
      profileImageUrl: p.profileImageUrl,
      cardCount: p.cards.length,
      isConnected: p.isConnected,
      isHost: p.isHost,
      hasCalledUno: p.hasCalledUno,
      turnOrder: p.turnOrder,
    })),
    spectators: state.spectators,
    currentPlayerIndex: state.currentPlayerIndex,
    direction: state.direction,
    drawPileCount: state.drawPile.length,
    topDiscardCard: topCard,
    currentColor: state.currentColor,
    turnStartTime: state.turnStartTime,
    winnerId: state.winnerId,
    placements: state.placements,
    myCards,
    pendingDrawCount: state.pendingDrawCount,
    pendingAction: state.pendingAction,
    lastAction: state.lastAction,
    isMyTurn: state.status === "playing" && state.players[state.currentPlayerIndex]?.odic === playerId,
    canPlayCard: playableCards.length > 0,
    playableCardIds: playableCards.map((c) => c.id),
  };
}
