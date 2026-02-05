import { useEffect, useRef, useState, useCallback } from "react";
import type { WSMessage, ClientGameState, RoomListItem, ChatMessage, EmoteType } from "@shared/schema";

type ConnectionStatus = "connecting" | "connected" | "disconnected" | "error";

interface UseWebSocketOptions {
  playerId: string;
  playerName: string;
  onGameState?: (state: ClientGameState) => void;
  onRoomList?: (rooms: RoomListItem[]) => void;
  onError?: (error: string) => void;
  onPlayerJoined?: (playerName: string) => void;
  onPlayerLeft?: (playerName: string) => void;
  onChatMessage?: (message: ChatMessage) => void;
  onEmote?: (playerId: string, playerName: string, emote: EmoteType) => void;
}

export function useWebSocket({
  playerId,
  playerName,
  onGameState,
  onRoomList,
  onError,
  onPlayerJoined,
  onPlayerLeft,
  onChatMessage,
  onEmote,
}: UseWebSocketOptions) {
  const wsRef = useRef<WebSocket | null>(null);
  const [status, setStatus] = useState<ConnectionStatus>("disconnected");
  const reconnectTimeoutRef = useRef<number>();
  const reconnectAttemptsRef = useRef(0);
  const intentionallyLeftRef = useRef(false);
  
  const callbacksRef = useRef({
    onGameState,
    onRoomList,
    onError,
    onPlayerJoined,
    onPlayerLeft,
    onChatMessage,
    onEmote,
  });
  
  useEffect(() => {
    callbacksRef.current = {
      onGameState,
      onRoomList,
      onError,
      onPlayerJoined,
      onPlayerLeft,
      onChatMessage,
      onEmote,
    };
  }, [onGameState, onRoomList, onError, onPlayerJoined, onPlayerLeft, onChatMessage, onEmote]);

  const connect = useCallback(() => {
    if (!playerId) return;
    if (wsRef.current?.readyState === WebSocket.OPEN) return;
    if (wsRef.current?.readyState === WebSocket.CONNECTING) return;

    const protocol = window.location.protocol === "https:" ? "wss:" : "ws:";
    const wsUrl = `${protocol}//${window.location.host}/ws?playerId=${playerId}&playerName=${encodeURIComponent(playerName)}`;

    setStatus("connecting");
    const ws = new WebSocket(wsUrl);
    wsRef.current = ws;

    ws.onopen = () => {
      setStatus("connected");
      reconnectAttemptsRef.current = 0;
    };

    ws.onmessage = (event) => {
      try {
        const message: WSMessage = JSON.parse(event.data);
        const callbacks = callbacksRef.current;
        switch (message.type) {
          case "game_state":
            if (!intentionallyLeftRef.current) {
              callbacks.onGameState?.(message.payload);
            }
            break;
          case "room_list":
            callbacks.onRoomList?.(message.payload);
            break;
          case "error":
            callbacks.onError?.(message.payload.message);
            break;
          case "player_joined":
            callbacks.onPlayerJoined?.(message.payload.playerName);
            break;
          case "player_left":
            callbacks.onPlayerLeft?.(message.payload.playerName);
            break;
          case "chat_message":
            callbacks.onChatMessage?.(message.payload);
            break;
          case "emote":
            callbacks.onEmote?.(message.payload.playerId, message.payload.playerName, message.payload.emote);
            break;
        }
      } catch (e) {
        console.error("Failed to parse WebSocket message:", e);
      }
    };

    ws.onerror = () => {
      setStatus("error");
    };

    ws.onclose = () => {
      setStatus("disconnected");
      wsRef.current = null;

      const maxAttempts = 5;
      if (reconnectAttemptsRef.current < maxAttempts) {
        const delay = Math.min(1000 * Math.pow(2, reconnectAttemptsRef.current), 30000);
        reconnectTimeoutRef.current = window.setTimeout(() => {
          reconnectAttemptsRef.current++;
          connect();
        }, delay);
      }
    };
  }, [playerId, playerName]);

  const disconnect = useCallback(() => {
    if (reconnectTimeoutRef.current) {
      clearTimeout(reconnectTimeoutRef.current);
    }
    reconnectAttemptsRef.current = 999;
    wsRef.current?.close();
  }, []);

  const send = useCallback((message: WSMessage): boolean => {
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify(message));
      return true;
    }
    return false;
  }, []);

  const createRoom = useCallback((roomName: string, roomType: string, settings?: any): boolean => {
    intentionallyLeftRef.current = false;
    return send({
      type: "create_room",
      payload: { roomName, roomType, settings },
    });
  }, [send]);

  const joinRoom = useCallback((roomCode: string): boolean => {
    intentionallyLeftRef.current = false;
    return send({
      type: "join_room",
      payload: { roomCode },
    });
  }, [send]);

  const leaveRoom = useCallback(() => {
    intentionallyLeftRef.current = true;
    send({
      type: "leave_room",
      payload: {},
    });
  }, [send]);

  const startGame = useCallback(() => {
    send({
      type: "start_game",
      payload: {},
    });
  }, [send]);

  const playCard = useCallback((cardId: string, chosenColor?: string) => {
    send({
      type: "play_card",
      payload: { cardId, chosenColor },
    });
  }, [send]);

  const drawCard = useCallback(() => {
    send({
      type: "draw_card",
      payload: {},
    });
  }, [send]);

  const callUno = useCallback(() => {
    send({
      type: "call_uno",
      payload: {},
    });
  }, [send]);

  const challengeUno = useCallback((targetPlayerId: string) => {
    send({
      type: "challenge_uno",
      payload: { targetPlayerId },
    });
  }, [send]);

  const swapHands = useCallback((targetPlayerId: string) => {
    send({
      type: "swap_hands",
      payload: { targetPlayerId },
    });
  }, [send]);

  const targetedDraw = useCallback((targetPlayerId: string) => {
    send({
      type: "targeted_draw",
      payload: { targetPlayerId },
    });
  }, [send]);

  const chooseColor = useCallback((color: string) => {
    send({
      type: "choose_color",
      payload: { color },
    });
  }, [send]);

  const kickPlayer = useCallback((targetPlayerId: string) => {
    send({
      type: "kick_player",
      payload: { targetPlayerId },
    });
  }, [send]);

  const sendChatMessage = useCallback((message: string) => {
    send({
      type: "chat_message",
      payload: { message },
    });
  }, [send]);

  const sendEmote = useCallback((emote: string) => {
    send({
      type: "send_emote",
      payload: { emote },
    });
  }, [send]);

  useEffect(() => {
    connect();
    return () => {
      disconnect();
    };
  }, [connect, disconnect]);

  return {
    status,
    connect,
    disconnect,
    send,
    createRoom,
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
  };
}
