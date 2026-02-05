import { randomUUID } from "crypto";
import type { Card, CardColor, CardType, RoomSettings } from "@shared/schema";

const COLORS: CardColor[] = ["red", "blue", "green", "yellow"];
const NUMBER_TYPES: CardType[] = ["0", "1", "2", "3", "4", "5", "6", "7", "8", "9"];
const ACTION_TYPES: CardType[] = ["skip", "reverse", "draw2"];

export function createDeck(noMercyMode: boolean = false): Card[] {
  const deck: Card[] = [];

  for (const color of COLORS) {
    deck.push({ id: randomUUID(), color, type: "0" });

    for (const type of NUMBER_TYPES.slice(1)) {
      deck.push({ id: randomUUID(), color, type });
      deck.push({ id: randomUUID(), color, type });
    }

    for (const type of ACTION_TYPES) {
      deck.push({ id: randomUUID(), color, type });
      deck.push({ id: randomUUID(), color, type });
    }
    
    if (noMercyMode) {
      deck.push({ id: randomUUID(), color, type: "draw6" });
      deck.push({ id: randomUUID(), color, type: "skip_all" });
    }
  }

  for (let i = 0; i < 4; i++) {
    deck.push({ id: randomUUID(), color: "wild", type: "wild" });
    deck.push({ id: randomUUID(), color: "wild", type: "wild_draw4" });
  }
  
  if (noMercyMode) {
    for (let i = 0; i < 2; i++) {
      deck.push({ id: randomUUID(), color: "wild", type: "draw10" });
      deck.push({ id: randomUUID(), color: "wild", type: "wild_swap_hands" });
      deck.push({ id: randomUUID(), color: "wild", type: "wild_targeted_draw" });
    }
  }

  return deck;
}

export function shuffleDeck(deck: Card[]): Card[] {
  const shuffled = [...deck];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
}

export function dealCards(deck: Card[], numCards: number): { dealt: Card[]; remaining: Card[] } {
  const dealt = deck.slice(0, numCards);
  const remaining = deck.slice(numCards);
  return { dealt, remaining };
}

const DRAW_CARD_TYPES = ["draw2", "wild_draw4", "draw6", "draw10"];

export function isDrawCard(type: CardType): boolean {
  return DRAW_CARD_TYPES.includes(type);
}

export function getDrawAmount(type: CardType): number {
  switch (type) {
    case "draw2": return 2;
    case "wild_draw4": return 4;
    case "draw6": return 6;
    case "draw10": return 10;
    default: return 0;
  }
}

export function canPlayCard(
  card: Card,
  topCard: Card | null,
  currentColor: CardColor | null,
  pendingDrawCount: number,
  settings: { stackDrawCards: boolean; noMercyMode?: boolean }
): boolean {
  if (!topCard) return true;

  const noMercy = settings.noMercyMode || false;
  
  if (pendingDrawCount > 0) {
    if (noMercy) {
      if (isDrawCard(card.type)) return true;
      return false;
    }
    
    if (settings.stackDrawCards) {
      if (topCard.type === "draw2" && card.type === "draw2") return true;
      if (topCard.type === "wild_draw4" && card.type === "wild_draw4") return true;
      return false;
    }
    
    return false;
  }

  if (card.color === "wild") return true;

  const matchColor = currentColor || topCard.color;
  if (card.color === matchColor) return true;

  if (card.type === topCard.type) return true;

  return false;
}

export function getPlayableCards(
  hand: Card[],
  topCard: Card | null,
  currentColor: CardColor | null,
  pendingDrawCount: number,
  settings: { stackDrawCards: boolean }
): Card[] {
  return hand.filter((card) =>
    canPlayCard(card, topCard, currentColor, pendingDrawCount, settings)
  );
}
