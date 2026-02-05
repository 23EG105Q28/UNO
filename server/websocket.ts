import { WebSocketServer, WebSocket } from "ws";
import type { Server } from "http";
import { URL } from "url";
import { roomManager } from "./game/roomManager";
import type { WSMessage, GameState } from "@shared/schema";

interface ClientInfo {
  playerId: string;
  playerName: string;
  profileImageUrl?: string;
  ws: WebSocket;
}

const clients: Map<WebSocket, ClientInfo> = new Map();
const playerSockets: Map<string, WebSocket> = new Map();

function send(ws: WebSocket, message: WSMessage): void {
  if (ws.readyState === WebSocket.OPEN) {
    ws.send(JSON.stringify(message));
  }
}

function broadcastToRoom(roomCode: string, message: WSMessage, excludePlayerId?: string): void {
  const state = roomManager.getRoom(roomCode);
  if (!state) return;

  const allPlayers = [...state.players.map((p) => p.odic), ...state.spectators.map((s) => s.odic)];

  for (const playerId of allPlayers) {
    if (playerId === excludePlayerId) continue;
    const ws = playerSockets.get(playerId);
    if (ws) {
      send(ws, message);
    }
  }
}

function sendGameStateToRoom(roomCode: string): void {
  const state = roomManager.getRoom(roomCode);
  if (!state) return;

  const allPlayers = [...state.players.map((p) => p.odic), ...state.spectators.map((s) => s.odic)];

  for (const playerId of allPlayers) {
    const ws = playerSockets.get(playerId);
    if (ws) {
      const clientState = roomManager.getClientState(roomCode, playerId);
      if (clientState) {
        send(ws, { type: "game_state", payload: clientState });
      }
    }
  }
}

function sendRoomListToAll(): void {
  const roomList = roomManager.getRoomList();
  for (const [ws] of clients) {
    send(ws, { type: "room_list", payload: roomList });
  }
}

function handleTurnTimeout(state: GameState): void {
  sendGameStateToRoom(state.roomCode);
}

export function setupWebSocket(server: Server): void {
  const wss = new WebSocketServer({ server, path: "/ws" });

  wss.on("connection", (ws, req) => {
    const url = new URL(req.url || "", `http://${req.headers.host}`);
    const playerId = url.searchParams.get("playerId") || "";
    const playerName = url.searchParams.get("playerName") || "Guest";

    if (!playerId) {
      ws.close(1008, "Player ID required");
      return;
    }

    const existingSocket = playerSockets.get(playerId);
    if (existingSocket && existingSocket !== ws) {
      existingSocket.close(1000, "Connected from another location");
    }

    clients.set(ws, { playerId, playerName, ws });
    playerSockets.set(playerId, ws);

    send(ws, { type: "room_list", payload: roomManager.getRoomList() });

    const existingRoomCode = roomManager.getPlayerRoom(playerId);
    if (existingRoomCode) {
      roomManager.markPlayerConnected(existingRoomCode, playerId);
      const clientState = roomManager.getClientState(existingRoomCode, playerId);
      if (clientState) {
        send(ws, { type: "game_state", payload: clientState });
        sendGameStateToRoom(existingRoomCode);
      }
    }

    ws.on("message", (data) => {
      try {
        const message: WSMessage = JSON.parse(data.toString());
        const client = clients.get(ws);
        if (!client) return;

        handleMessage(ws, client, message);
      } catch (e) {
        console.error("WebSocket message error:", e);
        send(ws, { type: "error", payload: { message: "Invalid message format" } });
      }
    });

    ws.on("close", () => {
      const client = clients.get(ws);
      if (client) {
        const roomCode = roomManager.getPlayerRoom(client.playerId);
        if (roomCode) {
          roomManager.markPlayerDisconnected(roomCode, client.playerId);
          broadcastToRoom(roomCode, {
            type: "player_left",
            payload: { playerName: client.playerName, disconnected: true },
          });
          sendGameStateToRoom(roomCode);
        }
        playerSockets.delete(client.playerId);
      }
      clients.delete(ws);
    });

    ws.on("error", (error) => {
      console.error("WebSocket error:", error);
    });
  });
}

function handleMessage(ws: WebSocket, client: ClientInfo, message: WSMessage): void {
  try {
    switch (message.type) {
      case "create_room": {
        const { roomName, roomType, settings } = message.payload;
        const state = roomManager.createRoom(
          client.playerId,
          client.playerName,
          roomName,
          roomType,
          settings
        );
        const clientState = roomManager.getClientState(state.roomCode, client.playerId);
        send(ws, { type: "game_state", payload: clientState });
        sendRoomListToAll();
        break;
      }

      case "create_bot_game": {
        const { difficulty, settings } = message.payload;
        const onBotTurn = (state: GameState) => {
          const clientState = roomManager.getClientState(state.roomCode, client.playerId);
          if (clientState) {
            send(ws, { type: "game_state", payload: clientState });
          }
        };
        
        const state = roomManager.createBotGame(
          client.playerId,
          client.playerName,
          difficulty || "medium",
          settings,
          onBotTurn
        );
        const clientState = roomManager.getClientState(state.roomCode, client.playerId);
        send(ws, { type: "game_state", payload: clientState });
        break;
      }

      case "join_room": {
        const { roomCode } = message.payload;
        if (!roomCode || typeof roomCode !== 'string') {
          send(ws, { type: "error", payload: { message: "Invalid room code" } });
          return;
        }
        
        try {
          const state = roomManager.joinRoom(
            roomCode.toUpperCase(),
            client.playerId,
            client.playerName,
            client.profileImageUrl
          );
          
          broadcastToRoom(roomCode.toUpperCase(), {
            type: "player_joined",
            payload: { playerName: client.playerName },
          }, client.playerId);
          
          sendGameStateToRoom(roomCode.toUpperCase());
          sendRoomListToAll();
        } catch (error: any) {
          send(ws, { type: "error", payload: { message: error.message || "Failed to join room" } });
        }
        break;
      }

      case "leave_room": {
        const result = roomManager.leaveRoom(client.playerId);
        if (result) {
          broadcastToRoom(result.roomCode, {
            type: "player_left",
            payload: { playerName: client.playerName },
          });
          sendGameStateToRoom(result.roomCode);
          sendRoomListToAll();
        }
        send(ws, { type: "room_list", payload: roomManager.getRoomList() });
        break;
      }

      case "start_game": {
        const roomCode = roomManager.getPlayerRoom(client.playerId);
        if (!roomCode) {
          send(ws, { type: "error", payload: { message: "Not in a room" } });
          return;
        }
        
        roomManager.startGame(roomCode, client.playerId, handleTurnTimeout);
        sendGameStateToRoom(roomCode);
        sendRoomListToAll();
        
        if (roomManager.isBotGame(roomCode)) {
          roomManager.processBotTurn(roomCode, handleTurnTimeout);
        }
        break;
      }

      case "play_card": {
        const roomCode = roomManager.getPlayerRoom(client.playerId);
        if (!roomCode) {
          send(ws, { type: "error", payload: { message: "Not in a room" } });
          return;
        }
        
        const { cardId, chosenColor } = message.payload;
        roomManager.playCard(roomCode, client.playerId, cardId, chosenColor, handleTurnTimeout);
        sendGameStateToRoom(roomCode);
        sendRoomListToAll();
        
        if (roomManager.isBotGame(roomCode)) {
          roomManager.processBotTurn(roomCode, handleTurnTimeout);
        }
        break;
      }

      case "draw_card": {
        const roomCode = roomManager.getPlayerRoom(client.playerId);
        if (!roomCode) {
          send(ws, { type: "error", payload: { message: "Not in a room" } });
          return;
        }
        
        roomManager.drawCard(roomCode, client.playerId, handleTurnTimeout);
        sendGameStateToRoom(roomCode);
        
        if (roomManager.isBotGame(roomCode)) {
          roomManager.processBotTurn(roomCode, handleTurnTimeout);
        }
        break;
      }

      case "call_uno": {
        const roomCode = roomManager.getPlayerRoom(client.playerId);
        if (!roomCode) {
          send(ws, { type: "error", payload: { message: "Not in a room" } });
          return;
        }
        
        roomManager.callUno(roomCode, client.playerId);
        sendGameStateToRoom(roomCode);
        break;
      }

      case "challenge_uno": {
        const roomCode = roomManager.getPlayerRoom(client.playerId);
        if (!roomCode) {
          send(ws, { type: "error", payload: { message: "Not in a room" } });
          return;
        }
        
        const { targetPlayerId } = message.payload;
        roomManager.challengeUno(roomCode, client.playerId, targetPlayerId);
        sendGameStateToRoom(roomCode);
        break;
      }

      case "swap_hands": {
        const roomCode = roomManager.getPlayerRoom(client.playerId);
        if (!roomCode) {
          send(ws, { type: "error", payload: { message: "Not in a room" } });
          return;
        }
        
        try {
          const { targetPlayerId } = message.payload;
          roomManager.swapHands(roomCode, client.playerId, targetPlayerId);
          sendGameStateToRoom(roomCode);
        } catch (error: any) {
          send(ws, { type: "error", payload: { message: error.message } });
        }
        break;
      }

      case "targeted_draw": {
        const roomCode = roomManager.getPlayerRoom(client.playerId);
        if (!roomCode) {
          send(ws, { type: "error", payload: { message: "Not in a room" } });
          return;
        }
        
        try {
          const { targetPlayerId } = message.payload;
          roomManager.targetedDraw(roomCode, client.playerId, targetPlayerId);
          sendGameStateToRoom(roomCode);
        } catch (error: any) {
          send(ws, { type: "error", payload: { message: error.message } });
        }
        break;
      }

      case "kick_player": {
        const roomCode = roomManager.getPlayerRoom(client.playerId);
        if (!roomCode) {
          send(ws, { type: "error", payload: { message: "Not in a room" } });
          return;
        }
        
        const { targetPlayerId } = message.payload;
        roomManager.kickPlayer(roomCode, client.playerId, targetPlayerId);
        
        const kickedWs = playerSockets.get(targetPlayerId);
        if (kickedWs) {
          send(kickedWs, { type: "error", payload: { message: "You were kicked from the room" } });
        }
        
        sendGameStateToRoom(roomCode);
        sendRoomListToAll();
        break;
      }

      case "chat_message": {
        const roomCode = roomManager.getPlayerRoom(client.playerId);
        if (!roomCode) {
          send(ws, { type: "error", payload: { message: "Not in a room" } });
          return;
        }
        
        const { message: chatText } = message.payload;
        if (!chatText || typeof chatText !== "string" || chatText.length > 200) {
          return;
        }
        
        const chatMessage = {
          id: Math.random().toString(36).substring(2, 9),
          playerId: client.playerId,
          playerName: client.playerName,
          message: chatText.trim(),
          timestamp: Date.now(),
        };
        
        broadcastToRoom(roomCode, {
          type: "chat_message",
          payload: chatMessage,
        });
        break;
      }

      case "send_emote": {
        const roomCode = roomManager.getPlayerRoom(client.playerId);
        if (!roomCode) {
          send(ws, { type: "error", payload: { message: "Not in a room" } });
          return;
        }
        
        const { emote } = message.payload;
        const validEmotes = ["thumbsUp", "thumbsDown", "laugh", "thinking", "clap", "fire", "sad", "angry"];
        if (!validEmotes.includes(emote)) {
          return;
        }
        
        broadcastToRoom(roomCode, {
          type: "emote",
          payload: {
            playerId: client.playerId,
            playerName: client.playerName,
            emote,
          },
        });
        break;
      }

      default:
        send(ws, { type: "error", payload: { message: "Unknown message type" } });
    }
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : "Unknown error";
    send(ws, { type: "error", payload: { message: errorMessage } });
  }
}
