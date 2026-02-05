import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

interface JoinRoomFormProps {
  onSubmit: (roomCode: string) => void;
  isLoading?: boolean;
}

export function JoinRoomForm({ onSubmit, isLoading }: JoinRoomFormProps) {
  const [roomCode, setRoomCode] = useState("");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (roomCode.length === 6) {
      onSubmit(roomCode.toUpperCase());
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="space-y-2">
        <Label htmlFor="room-code">Room Code</Label>
        <Input
          id="room-code"
          placeholder="Enter 6-character code"
          value={roomCode}
          onChange={(e) => setRoomCode(e.target.value.toUpperCase().slice(0, 6))}
          maxLength={6}
          className="text-center text-2xl tracking-widest font-mono uppercase"
          data-testid="input-room-code"
        />
      </div>
      <Button
        type="submit"
        className="w-full"
        disabled={roomCode.length !== 6 || isLoading}
        data-testid="button-join-room"
      >
        {isLoading ? "Joining..." : "Join Room"}
      </Button>
    </form>
  );
}
