import { cn } from "@/lib/utils";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import type { CardColor } from "@shared/schema";

interface ColorPickerProps {
  open: boolean;
  onSelect: (color: CardColor) => void;
}

const colors: { value: CardColor; label: string; className: string }[] = [
  { value: "red", label: "Red", className: "bg-[hsl(var(--uno-red))] hover:bg-[hsl(0_75%_45%)]" },
  { value: "blue", label: "Blue", className: "bg-[hsl(var(--uno-blue))] hover:bg-[hsl(210_75%_40%)]" },
  { value: "green", label: "Green", className: "bg-[hsl(var(--uno-green))] hover:bg-[hsl(120_50%_30%)]" },
  { value: "yellow", label: "Yellow", className: "bg-[hsl(var(--uno-yellow))] hover:bg-[hsl(45_85%_45%)]" },
];

export function ColorPicker({ open, onSelect }: ColorPickerProps) {
  return (
    <Dialog open={open}>
      <DialogContent className="sm:max-w-md" hideCloseButton>
        <DialogHeader>
          <DialogTitle className="text-center">Choose a Color</DialogTitle>
        </DialogHeader>
        <div className="grid grid-cols-2 gap-4 p-4">
          {colors.map((color) => (
            <button
              key={color.value}
              onClick={() => onSelect(color.value)}
              className={cn(
                "h-24 rounded-lg transition-all shadow-lg hover:shadow-xl hover:brightness-110",
                "flex items-center justify-center text-white font-bold text-xl",
                color.className
              )}
              data-testid={`color-picker-${color.value}`}
            >
              {color.label}
            </button>
          ))}
        </div>
      </DialogContent>
    </Dialog>
  );
}
