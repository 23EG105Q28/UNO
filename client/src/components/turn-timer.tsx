import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";
import { Progress } from "@/components/ui/progress";
import { Clock } from "lucide-react";

interface TurnTimerProps {
  turnStartTime: number | null;
  turnTimeLimit: number;
  isMyTurn: boolean;
  className?: string;
}

export function TurnTimer({
  turnStartTime,
  turnTimeLimit,
  isMyTurn,
  className,
}: TurnTimerProps) {
  const [timeLeft, setTimeLeft] = useState(turnTimeLimit);
  const [progress, setProgress] = useState(100);

  useEffect(() => {
    if (!turnStartTime) {
      setTimeLeft(turnTimeLimit);
      setProgress(100);
      return;
    }

    const interval = setInterval(() => {
      const elapsed = (Date.now() - turnStartTime) / 1000;
      const remaining = Math.max(0, turnTimeLimit - elapsed);
      setTimeLeft(Math.ceil(remaining));
      setProgress((remaining / turnTimeLimit) * 100);
    }, 100);

    return () => clearInterval(interval);
  }, [turnStartTime, turnTimeLimit]);

  const isLow = timeLeft <= 10;
  const isCritical = timeLeft <= 5;

  return (
    <div className={cn("flex items-center gap-2", className)}>
      <Clock
        className={cn(
          "w-4 h-4",
          isCritical ? "text-destructive animate-pulse" : isLow ? "text-accent" : "text-muted-foreground"
        )}
      />
      <Progress
        value={progress}
        className={cn(
          "h-2 w-24",
          isCritical ? "[&>div]:bg-destructive" : isLow ? "[&>div]:bg-accent" : ""
        )}
      />
      <span
        className={cn(
          "text-sm font-mono w-8 text-right",
          isCritical ? "text-destructive font-bold" : isLow ? "text-accent" : "text-muted-foreground"
        )}
      >
        {timeLeft}s
      </span>
      {isMyTurn && (
        <span className="text-xs text-primary font-medium ml-1">Your turn!</span>
      )}
    </div>
  );
}
