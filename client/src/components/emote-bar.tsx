import { Button } from "@/components/ui/button";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Smile } from "lucide-react";
import { cn } from "@/lib/utils";
import type { EmoteType } from "@shared/schema";

const EMOTES: { type: EmoteType; emoji: string; label: string }[] = [
  { type: "thumbsUp", emoji: "👍", label: "Thumbs Up" },
  { type: "thumbsDown", emoji: "👎", label: "Thumbs Down" },
  { type: "laugh", emoji: "😂", label: "Laugh" },
  { type: "thinking", emoji: "🤔", label: "Thinking" },
  { type: "clap", emoji: "👏", label: "Clap" },
  { type: "fire", emoji: "🔥", label: "Fire" },
  { type: "sad", emoji: "😢", label: "Sad" },
  { type: "angry", emoji: "😠", label: "Angry" },
];

interface EmoteBarProps {
  onSendEmote: (emote: EmoteType) => void;
  className?: string;
}

export function EmoteBar({ onSendEmote, className }: EmoteBarProps) {
  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          size="icon"
          className={className}
          data-testid="button-open-emotes"
        >
          <Smile className="h-5 w-5" />
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-auto p-2" align="end">
        <div className="grid grid-cols-4 gap-1">
          {EMOTES.map((emote) => (
            <Button
              key={emote.type}
              variant="ghost"
              size="icon"
              className="text-xl hover:bg-muted"
              onClick={() => onSendEmote(emote.type)}
              title={emote.label}
              data-testid={`button-emote-${emote.type}`}
            >
              {emote.emoji}
            </Button>
          ))}
        </div>
      </PopoverContent>
    </Popover>
  );
}

interface FloatingEmoteProps {
  emote: EmoteType;
  playerName: string;
  position: { x: number; y: number };
  onComplete: () => void;
}

export function FloatingEmote({ emote, playerName, position, onComplete }: FloatingEmoteProps) {
  const emoji = EMOTES.find((e) => e.type === emote)?.emoji || "❓";

  return (
    <div
      className="fixed pointer-events-none animate-emote-float z-50"
      style={{ left: position.x, top: position.y }}
      onAnimationEnd={onComplete}
    >
      <div className="bg-background/90 backdrop-blur-sm rounded-full px-3 py-2 shadow-lg flex items-center gap-2">
        <span className="text-2xl">{emoji}</span>
        <span className="text-xs font-medium">{playerName}</span>
      </div>
    </div>
  );
}
