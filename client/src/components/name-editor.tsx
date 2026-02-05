import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Pencil } from "lucide-react";

interface NameEditorProps {
  currentName: string;
  onSave: (name: string) => void;
  isGuest: boolean;
}

export function NameEditor({ currentName, onSave, isGuest }: NameEditorProps) {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState(currentName);
  const [error, setError] = useState("");

  const handleSave = () => {
    const trimmed = name.trim();
    if (trimmed.length === 0) {
      setError("Name cannot be empty");
      return;
    }
    if (trimmed.length > 20) {
      setError("Name must be 20 characters or less");
      return;
    }
    onSave(trimmed);
    setOpen(false);
    setError("");
  };

  const handleOpen = (isOpen: boolean) => {
    setOpen(isOpen);
    if (isOpen) {
      setName(currentName);
      setError("");
    }
  };

  if (!isGuest) {
    return (
      <span className="font-medium" data-testid="player-name-display">
        {currentName}
      </span>
    );
  }

  return (
    <Dialog open={open} onOpenChange={handleOpen}>
      <DialogTrigger asChild>
        <Button 
          variant="ghost" 
          size="sm" 
          className="gap-2 px-2"
          data-testid="button-edit-name"
        >
          <span className="font-medium">{currentName}</span>
          <Pencil className="w-3 h-3 text-muted-foreground" />
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[360px]">
        <DialogHeader>
          <DialogTitle>Change Your Name</DialogTitle>
          <DialogDescription>
            Enter a new display name for the game.
          </DialogDescription>
        </DialogHeader>
        <div className="py-4">
          <Input
            value={name}
            onChange={(e) => {
              setName(e.target.value);
              setError("");
            }}
            placeholder="Enter your name"
            maxLength={20}
            data-testid="input-player-name"
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                handleSave();
              }
            }}
          />
          {error && (
            <p className="text-sm text-destructive mt-2" data-testid="name-error">
              {error}
            </p>
          )}
          <p className="text-xs text-muted-foreground mt-2">
            {name.length}/20 characters
          </p>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => setOpen(false)}>
            Cancel
          </Button>
          <Button onClick={handleSave} data-testid="button-save-name">
            Save
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
