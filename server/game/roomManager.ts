import type { GameState, GamePlayer, RoomSettings, RoomType, RoomListItem, CardColor } from "@shared/schema";
import {
  createGameState,
  addPlayer,
  removePlayer,
  startGame,
  playCard,
  drawCard,
  callUno,
  challengeUno,
  swapHands as engineSwapHands,
  targetedDraw as engineTargetedDraw,
  handleTurnTimeout,
  getClientGameState,
} from "./engine";
import { createBot, selectBotCard, shouldBotCallUno, getBotThinkingDelay } from "./bot";

const DEFAULT_SETTINGS: RoomSettings = {
  stackDrawCards: false,
  jumpInRule: false,
  zeroSevenRule: false,
  noMercyMode: false,
  turnTimeLimit: 30,
  maxPlayers: 20,
};

interface BotGameInfo {
  botId: string;
  botName: string;
  difficulty: "easy" | "medium" | "hard";
  onBotTurn: (state: GameState) => void;
}

class RoomManager {
  private rooms: Map<string, GameState> = new Map();
  private playerRooms: Map<string, string> = new Map();
  private turnTimers: Map<string, NodeJS.Timeout> = new Map();
  private botGames: Map<string, BotGameInfo> = new Map();

  createRoom(
    hostId: string,
    hostName: string,
    roomName: string,
    roomType: RoomType,
    settings?: Partial<RoomSettings>
  ): GameState {
    const existingRoomCode = this.playerRooms.get(hostId);
    if (existingRoomCode) {
      const existingRoom = this.rooms.get(existingRoomCode);
      if (existingRoom) {
        removePlayer(existingRoom, hostId);
        if (existingRoom.players.length === 0) {
          this.rooms.delete(existingRoomCode);
        }
      }
      this.playerRooms.delete(hostId);
    }

    const mergedSettings: RoomSettings = { ...DEFAULT_SETTINGS, ...settings };
    const state = createGameState(hostId, hostName, roomName, roomType, mergedSettings);
    
    this.rooms.set(state.roomCode, state);
    this.playerRooms.set(hostId, state.roomCode);

    return state;
  }

  createBotGame(
    playerId: string,
    playerName: string,
    difficulty: "easy" | "medium" | "hard" = "medium",
    settings?: Partial<RoomSettings>,
    onBotTurn?: (state: GameState) => void
  ): GameState {
    const existingRoomCode = this.playerRooms.get(playerId);
    if (existingRoomCode) {
      const existingRoom = this.rooms.get(existingRoomCode);
      if (existingRoom) {
        removePlayer(existingRoom, playerId);
        if (existingRoom.players.length === 0) {
          this.rooms.delete(existingRoomCode);
          this.botGames.delete(existingRoomCode);
        }
      }
      this.playerRooms.delete(playerId);
    }

    const mergedSettings: RoomSettings = { ...DEFAULT_SETTINGS, ...settings, maxPlayers: 2 };
    const state = createGameState(playerId, playerName, "Bot Game", "private", mergedSettings);
    
    const bot = createBot(difficulty);
    addPlayer(state, bot.odic, bot.odisplayName);
    
    this.rooms.set(state.roomCode, state);
    this.playerRooms.set(playerId, state.roomCode);
    
    if (onBotTurn) {
      this.botGames.set(state.roomCode, {
        botId: bot.odic,
        botName: bot.odisplayName,
        difficulty,
        onBotTurn,
      });
    }

    return state;
  }

  isBotGame(roomCode: string): boolean {
    return this.botGames.has(roomCode);
  }

  getBotInfo(roomCode: string): BotGameInfo | undefined {
    return this.botGames.get(roomCode);
  }

  processBotTurn(roomCode: string, onTimeout: (state: GameState) => void): void {
    const state = this.rooms.get(roomCode);
    const botInfo = this.botGames.get(roomCode);
    
    if (!state || !botInfo || state.status !== "playing") return;
    
    const currentPlayer = state.players[state.currentPlayerIndex];
    if (currentPlayer.odic !== botInfo.botId) return;
    
    const botPlayer = state.players.find(p => p.odic === botInfo.botId);
    if (!botPlayer) return;
    
    const topCard = state.discardPile[state.discardPile.length - 1];
    const delay = getBotThinkingDelay(botInfo.difficulty);
    
    setTimeout(() => {
      const currentState = this.rooms.get(roomCode);
      if (!currentState || currentState.status !== "playing") return;
      
      const currentBot = currentState.players[currentState.currentPlayerIndex];
      if (currentBot.odic !== botInfo.botId) return;
      
      const botCards = currentBot.cards;
      
      if (shouldBotCallUno(botCards.length)) {
        callUno(currentState, botInfo.botId);
      }
      
      const decision = selectBotCard(
        botCards,
        currentState.discardPile[currentState.discardPile.length - 1],
        currentState.currentColor || "red",
        currentState.pendingDrawCount,
        currentState.settings,
        botInfo.difficulty
      );
      
      if (decision) {
        playCard(currentState, botInfo.botId, decision.cardId, decision.chosenColor);
      } else {
        drawCard(currentState, botInfo.botId);
      }
      
      botInfo.onBotTurn(currentState);
      
      if (currentState.status === "playing") {
        this.startTurnTimer(roomCode, onTimeout);
        
        const newCurrentPlayer = currentState.players[currentState.currentPlayerIndex];
        if (newCurrentPlayer.odic === botInfo.botId) {
          this.processBotTurn(roomCode, onTimeout);
        }
      }
    }, delay);
  }

  joinRoom(
    roomCode: string,
    playerId: string,
    playerName: string,
    profileImageUrl?: string
  ): GameState {
    const state = this.rooms.get(roomCode);
    if (!state) {
      throw new Error("Room not found");
    }

    const existingRoomCode = this.playerRooms.get(playerId);
    if (existingRoomCode && existingRoomCode !== roomCode) {
      const existingRoom = this.rooms.get(existingRoomCode);
      if (existingRoom) {
        removePlayer(existingRoom, playerId);
        if (existingRoom.players.length === 0) {
          this.rooms.delete(existingRoomCode);
        }
      }
    }

    addPlayer(state, playerId, playerName, profileImageUrl);
    this.playerRooms.set(playerId, roomCode);

    return state;
  }

  leaveRoom(playerId: string): { roomCode: string; state: GameState } | null {
    const roomCode = this.playerRooms.get(playerId);
    if (!roomCode) return null;

    const state = this.rooms.get(roomCode);
    if (!state) return null;

    removePlayer(state, playerId);
    this.playerRooms.delete(playerId);

    if (state.players.length === 0 && state.spectators.length === 0) {
      this.clearTurnTimer(roomCode);
      this.rooms.delete(roomCode);
    }

    return { roomCode, state };
  }

  startGame(roomCode: string, playerId: string, onTimeout: (state: GameState) => void): GameState {
    const state = this.rooms.get(roomCode);
    if (!state) {
      throw new Error("Room not found");
    }

    if (state.hostId !== playerId) {
      throw new Error("Only the host can start the game");
    }

    startGame(state);
    this.startTurnTimer(roomCode, onTimeout);

    return state;
  }

  playCard(
    roomCode: string,
    playerId: string,
    cardId: string,
    chosenColor?: string,
    onTimeout?: (state: GameState) => void
  ): GameState {
    const state = this.rooms.get(roomCode);
    if (!state) {
      throw new Error("Room not found");
    }

    playCard(state, playerId, cardId, chosenColor as any);
    
    if (state.status === "playing" && onTimeout) {
      this.startTurnTimer(roomCode, onTimeout);
    } else {
      this.clearTurnTimer(roomCode);
    }

    return state;
  }

  drawCard(roomCode: string, playerId: string, onTimeout?: (state: GameState) => void): GameState {
    const state = this.rooms.get(roomCode);
    if (!state) {
      throw new Error("Room not found");
    }

    drawCard(state, playerId);
    
    if (state.status === "playing" && onTimeout) {
      this.startTurnTimer(roomCode, onTimeout);
    }

    return state;
  }

  callUno(roomCode: string, playerId: string): GameState {
    const state = this.rooms.get(roomCode);
    if (!state) {
      throw new Error("Room not found");
    }

    callUno(state, playerId);
    return state;
  }

  challengeUno(roomCode: string, challengerId: string, targetId: string): GameState {
    const state = this.rooms.get(roomCode);
    if (!state) {
      throw new Error("Room not found");
    }

    challengeUno(state, challengerId, targetId);
    return state;
  }

  swapHands(roomCode: string, playerId: string, targetPlayerId: string): GameState {
    const state = this.rooms.get(roomCode);
    if (!state) {
      throw new Error("Room not found");
    }

    engineSwapHands(state, playerId, targetPlayerId);
    return state;
  }

  targetedDraw(roomCode: string, playerId: string, targetPlayerId: string): GameState {
    const state = this.rooms.get(roomCode);
    if (!state) {
      throw new Error("Room not found");
    }

    engineTargetedDraw(state, playerId, targetPlayerId);
    return state;
  }

  kickPlayer(roomCode: string, hostId: string, targetId: string): GameState {
    const state = this.rooms.get(roomCode);
    if (!state) {
      throw new Error("Room not found");
    }

    if (state.hostId !== hostId) {
      throw new Error("Only the host can kick players");
    }

    removePlayer(state, targetId);
    this.playerRooms.delete(targetId);

    return state;
  }

  getRoom(roomCode: string): GameState | undefined {
    return this.rooms.get(roomCode);
  }

  getPlayerRoom(playerId: string): string | undefined {
    return this.playerRooms.get(playerId);
  }

  getRoomList(): RoomListItem[] {
    const rooms: RoomListItem[] = [];
    
    Array.from(this.rooms.values()).forEach((state) => {
      const host = state.players.find((p: GamePlayer) => p.isHost);
      rooms.push({
        roomId: state.roomId,
        roomCode: state.roomCode,
        roomName: state.roomName,
        roomType: state.roomType,
        hostName: host?.odisplayName || "Unknown",
        playerCount: state.players.length,
        maxPlayers: state.settings.maxPlayers,
        status: state.status,
      });
    });

    return rooms;
  }

  getClientState(roomCode: string, playerId: string) {
    const state = this.rooms.get(roomCode);
    if (!state) return null;
    return getClientGameState(state, playerId);
  }

  markPlayerDisconnected(roomCode: string, playerId: string): void {
    const state = this.rooms.get(roomCode);
    if (!state) return;

    const player = state.players.find((p) => p.odic === playerId);
    if (player) {
      player.isConnected = false;
    }

    const spectatorIndex = state.spectators.findIndex((s) => s.odic === playerId);
    if (spectatorIndex !== -1) {
      state.spectators.splice(spectatorIndex, 1);
      this.playerRooms.delete(playerId);
    }
  }

  markPlayerConnected(roomCode: string, playerId: string): void {
    const state = this.rooms.get(roomCode);
    if (!state) return;

    const player = state.players.find((p) => p.odic === playerId);
    if (player) {
      player.isConnected = true;
    }
  }

  private startTurnTimer(roomCode: string, onTimeout: (state: GameState) => void): void {
    this.clearTurnTimer(roomCode);

    const state = this.rooms.get(roomCode);
    if (!state || state.status !== "playing") return;

    const timer = setTimeout(() => {
      const currentState = this.rooms.get(roomCode);
      if (currentState && currentState.status === "playing") {
        handleTurnTimeout(currentState);
        onTimeout(currentState);
        this.startTurnTimer(roomCode, onTimeout);
      }
    }, state.settings.turnTimeLimit * 1000);

    this.turnTimers.set(roomCode, timer);
  }

  private clearTurnTimer(roomCode: string): void {
    const timer = this.turnTimers.get(roomCode);
    if (timer) {
      clearTimeout(timer);
      this.turnTimers.delete(roomCode);
    }
  }
}

export const roomManager = new RoomManager();
