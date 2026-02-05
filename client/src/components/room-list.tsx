import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Users, Lock, Globe, User, PlayCircle, Clock } from "lucide-react";
import type { RoomListItem } from "@shared/schema";

interface RoomListProps {
  rooms: RoomListItem[];
  onJoinRoom: (roomCode: string) => void;
  isLoading?: boolean;
  className?: string;
}

const statusColors = {
  waiting: "bg-green-500/10 text-green-600 dark:text-green-400",
  playing: "bg-yellow-500/10 text-yellow-600 dark:text-yellow-400",
  finished: "bg-muted text-muted-foreground",
};

const statusIcons = {
  waiting: Clock,
  playing: PlayCircle,
  finished: Clock,
};

export function RoomList({ rooms, onJoinRoom, isLoading, className }: RoomListProps) {
  if (rooms.length === 0) {
    return (
      <div className={cn("flex flex-col items-center justify-center py-12 text-center", className)}>
        <div className="w-16 h-16 rounded-full bg-muted flex items-center justify-center mb-4">
          <Users className="w-8 h-8 text-muted-foreground" />
        </div>
        <h3 className="font-semibold text-lg mb-2">No rooms available</h3>
        <p className="text-muted-foreground text-sm max-w-sm">
          Be the first to create a room and start playing UNO with friends!
        </p>
      </div>
    );
  }

  return (
    <div className={cn("grid gap-3", className)}>
      {rooms.map((room) => {
        const StatusIcon = statusIcons[room.status];
        const isFull = room.playerCount >= room.maxPlayers;
        const canJoin = room.status === "waiting" && !isFull;

        return (
          <Card
            key={room.roomId}
            className={cn(
              "hover-elevate transition-all",
              !canJoin && "opacity-60"
            )}
          >
            <CardContent className="p-4">
              <div className="flex items-center justify-between gap-4">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    {room.roomType === "private" ? (
                      <Lock className="w-4 h-4 text-muted-foreground" />
                    ) : (
                      <Globe className="w-4 h-4 text-muted-foreground" />
                    )}
                    <h4 className="font-semibold truncate">{room.roomName}</h4>
                    <Badge variant="outline" className={statusColors[room.status]}>
                      <StatusIcon className="w-3 h-3 mr-1" />
                      {room.status === "waiting" ? "Waiting" : room.status === "playing" ? "In Game" : "Finished"}
                    </Badge>
                  </div>
                  <div className="flex items-center gap-4 text-sm text-muted-foreground">
                    <span className="flex items-center gap-1">
                      <User className="w-3 h-3" />
                      Host: {room.hostName}
                    </span>
                    <span className="flex items-center gap-1">
                      <Users className="w-3 h-3" />
                      {room.playerCount}/{room.maxPlayers}
                    </span>
                    <span className="font-mono text-xs bg-muted px-2 py-0.5 rounded">
                      {room.roomCode}
                    </span>
                  </div>
                </div>
                <Button
                  onClick={() => onJoinRoom(room.roomCode)}
                  disabled={!canJoin || isLoading}
                  variant={canJoin ? "default" : "secondary"}
                  size="sm"
                  data-testid={`button-join-room-${room.roomCode}`}
                >
                  {isFull ? "Full" : room.status !== "waiting" ? "In Game" : "Join"}
                </Button>
              </div>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}
