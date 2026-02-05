import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Volume2, VolumeX } from "lucide-react";

interface SoundToggleProps {
  onToggle?: (enabled: boolean) => void;
}

export function SoundToggle({ onToggle }: SoundToggleProps) {
  const [enabled, setEnabled] = useState(true);

  useEffect(() => {
    const saved = localStorage.getItem("soundEnabled");
    setEnabled(saved !== "false");
  }, []);

  const toggle = () => {
    const newValue = !enabled;
    setEnabled(newValue);
    localStorage.setItem("soundEnabled", String(newValue));
    onToggle?.(newValue);
  };

  return (
    <Button
      variant="ghost"
      size="icon"
      onClick={toggle}
      data-testid="button-toggle-sound"
      title={enabled ? "Mute sounds" : "Enable sounds"}
    >
      {enabled ? (
        <Volume2 className="h-5 w-5" />
      ) : (
        <VolumeX className="h-5 w-5 text-muted-foreground" />
      )}
    </Button>
  );
}
