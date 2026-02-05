import type { Card, CardColor, GameState } from "@shared/schema";
import { canPlayCard } from "./deck";

export interface BotPlayer {
  odic: string;
  odisplayName: string;
  isBot: true;
  difficulty: "easy" | "medium" | "hard";
}

export function createBot(difficulty: "easy" | "medium" | "hard" = "medium"): BotPlayer {
  const botId = `bot_${Date.now()}_${Math.random().toString(36).substr(2, 6)}`;
  const botNames = ["UNO Bot", "Card Master", "Quick Draw", "Wild Card", "Deck Destroyer"];
  const botName = botNames[Math.floor(Math.random() * botNames.length)];
  
  return {
    odic: botId,
    odisplayName: botName,
    isBot: true,
    difficulty,
  };
}

export function selectBotCard(
  botCards: Card[],
  topCard: Card,
  currentColor: CardColor,
  pendingDrawCount: number,
  settings: GameState["settings"],
  difficulty: "easy" | "medium" | "hard"
): { cardId: string; chosenColor?: CardColor } | null {
  const playableCards = botCards.filter(card => 
    canPlayCard(card, topCard, currentColor, pendingDrawCount, settings)
  );
  
  if (playableCards.length === 0) {
    return null;
  }
  
  let selectedCard: Card;
  
  switch (difficulty) {
    case "easy":
      selectedCard = playableCards[Math.floor(Math.random() * playableCards.length)];
      break;
    
    case "medium":
      selectedCard = selectMediumDifficultyCard(playableCards, botCards);
      break;
    
    case "hard":
      selectedCard = selectHardDifficultyCard(playableCards, botCards, pendingDrawCount);
      break;
    
    default:
      selectedCard = playableCards[0];
  }
  
  const chosenColor = selectedCard.color === "wild" ? chooseBestColor(botCards) : undefined;
  
  return {
    cardId: selectedCard.id,
    chosenColor,
  };
}

function selectMediumDifficultyCard(playableCards: Card[], allCards: Card[]): Card {
  const priorityOrder = ["draw10", "draw6", "wild_draw4", "draw2", "skip", "reverse", "wild_targeted_draw", "wild_swap_hands", "skip_all"];
  
  for (const type of priorityOrder) {
    const card = playableCards.find(c => c.type === type);
    if (card) return card;
  }
  
  const numberedCards = playableCards.filter(c => /^\d$/.test(c.type));
  if (numberedCards.length > 0) {
    return numberedCards.reduce((highest, card) => 
      parseInt(card.type) > parseInt(highest.type) ? card : highest
    );
  }
  
  return playableCards[0];
}

function selectHardDifficultyCard(playableCards: Card[], allCards: Card[], pendingDrawCount: number): Card {
  if (pendingDrawCount > 0) {
    const stackableCards = playableCards.filter(c => 
      c.type === "draw2" || c.type === "wild_draw4" || c.type === "draw6" || c.type === "draw10"
    );
    if (stackableCards.length > 0) {
      return stackableCards.reduce((best, card) => {
        const getDrawValue = (type: string) => {
          switch (type) {
            case "draw10": return 10;
            case "draw6": return 6;
            case "wild_draw4": return 4;
            case "draw2": return 2;
            default: return 0;
          }
        };
        return getDrawValue(card.type) > getDrawValue(best.type) ? card : best;
      });
    }
  }
  
  const colorCounts: Record<string, number> = {};
  for (const card of allCards) {
    if (card.color !== "wild") {
      colorCounts[card.color] = (colorCounts[card.color] || 0) + 1;
    }
  }
  
  const nonWildPlayable = playableCards.filter(c => c.color !== "wild");
  if (nonWildPlayable.length > 0) {
    const sortedByColorCount = nonWildPlayable.sort((a, b) => 
      (colorCounts[b.color] || 0) - (colorCounts[a.color] || 0)
    );
    
    const sameColorCards = sortedByColorCount.filter(c => c.color === sortedByColorCount[0].color);
    
    const actionCards = sameColorCards.filter(c => 
      ["skip", "reverse", "draw2", "draw6", "draw10", "skip_all"].includes(c.type)
    );
    if (actionCards.length > 0) {
      return actionCards[0];
    }
    
    return sameColorCards[0];
  }
  
  const wildCards = playableCards.filter(c => c.color === "wild");
  if (wildCards.length > 0) {
    const wildPriority = ["wild_draw4", "wild_targeted_draw", "wild_swap_hands", "wild"];
    for (const type of wildPriority) {
      const card = wildCards.find(c => c.type === type);
      if (card) return card;
    }
    return wildCards[0];
  }
  
  return playableCards[0];
}

function chooseBestColor(cards: Card[]): CardColor {
  const colorCounts: Record<CardColor, number> = {
    red: 0,
    blue: 0,
    green: 0,
    yellow: 0,
    wild: 0,
  };
  
  for (const card of cards) {
    if (card.color !== "wild") {
      colorCounts[card.color]++;
    }
  }
  
  let bestColor: CardColor = "red";
  let maxCount = 0;
  
  for (const color of ["red", "blue", "green", "yellow"] as CardColor[]) {
    if (colorCounts[color] > maxCount) {
      maxCount = colorCounts[color];
      bestColor = color;
    }
  }
  
  return bestColor;
}

export function shouldBotCallUno(cardCount: number): boolean {
  return cardCount === 2;
}

export function getBotThinkingDelay(difficulty: "easy" | "medium" | "hard"): number {
  switch (difficulty) {
    case "easy": return 2000 + Math.random() * 2000;
    case "medium": return 1000 + Math.random() * 1500;
    case "hard": return 500 + Math.random() * 1000;
  }
}
