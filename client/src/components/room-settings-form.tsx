import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Slider } from "@/components/ui/slider";
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
} from "@/components/ui/form";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { CreateRoomSchema, type RoomType } from "@shared/schema";

const formSchema = CreateRoomSchema.extend({
  settings: z.object({
    stackDrawCards: z.boolean().default(false),
    jumpInRule: z.boolean().default(false),
    zeroSevenRule: z.boolean().default(false),
    noMercyMode: z.boolean().default(false),
    turnTimeLimit: z.number().min(10).max(120).default(30),
    maxPlayers: z.number().min(2).max(20).default(10),
  }),
});

type FormData = z.infer<typeof formSchema>;

interface RoomSettingsFormProps {
  onSubmit: (data: FormData) => void;
  isLoading?: boolean;
}

export function RoomSettingsForm({ onSubmit, isLoading }: RoomSettingsFormProps) {
  const form = useForm<FormData>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      roomName: "",
      roomType: "public",
      settings: {
        stackDrawCards: false,
        jumpInRule: false,
        zeroSevenRule: false,
        noMercyMode: false,
        turnTimeLimit: 30,
        maxPlayers: 10,
      },
    },
  });

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
        <FormField
          control={form.control}
          name="roomName"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Room Name</FormLabel>
              <FormControl>
                <Input
                  placeholder="My UNO Room"
                  {...field}
                  data-testid="input-room-name"
                />
              </FormControl>
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="roomType"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Room Type</FormLabel>
              <Select onValueChange={field.onChange} defaultValue={field.value}>
                <FormControl>
                  <SelectTrigger data-testid="select-room-type">
                    <SelectValue placeholder="Select room type" />
                  </SelectTrigger>
                </FormControl>
                <SelectContent>
                  <SelectItem value="public">Public - Anyone can join</SelectItem>
                  <SelectItem value="private">Private - Invite code only</SelectItem>
                  <SelectItem value="friends">Friends Only</SelectItem>
                </SelectContent>
              </Select>
            </FormItem>
          )}
        />

        <div className="space-y-4">
          <h4 className="font-medium text-sm">Game Rules</h4>

          <FormField
            control={form.control}
            name="settings.stackDrawCards"
            render={({ field }) => (
              <FormItem className="flex items-center justify-between rounded-lg border p-3">
                <div className="space-y-0.5">
                  <FormLabel className="text-base">Stack +2/+4</FormLabel>
                  <FormDescription>
                    Allow stacking Draw 2 and Wild Draw 4 cards
                  </FormDescription>
                </div>
                <FormControl>
                  <Switch
                    checked={field.value}
                    onCheckedChange={field.onChange}
                    data-testid="switch-stack-draw"
                  />
                </FormControl>
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="settings.jumpInRule"
            render={({ field }) => (
              <FormItem className="flex items-center justify-between rounded-lg border p-3">
                <div className="space-y-0.5">
                  <FormLabel className="text-base">Jump-In Rule</FormLabel>
                  <FormDescription>
                    Play an identical card out of turn
                  </FormDescription>
                </div>
                <FormControl>
                  <Switch
                    checked={field.value}
                    onCheckedChange={field.onChange}
                    data-testid="switch-jump-in"
                  />
                </FormControl>
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="settings.zeroSevenRule"
            render={({ field }) => (
              <FormItem className="flex items-center justify-between rounded-lg border p-3">
                <div className="space-y-0.5">
                  <FormLabel className="text-base">0 & 7 Rule</FormLabel>
                  <FormDescription>
                    0 = swap hands with all, 7 = swap with one player
                  </FormDescription>
                </div>
                <FormControl>
                  <Switch
                    checked={field.value}
                    onCheckedChange={field.onChange}
                    data-testid="switch-zero-seven"
                  />
                </FormControl>
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="settings.noMercyMode"
            render={({ field }) => (
              <FormItem className="flex items-center justify-between rounded-lg border p-3 border-red-500/50 bg-red-500/5">
                <div className="space-y-0.5">
                  <FormLabel className="text-base text-red-500 dark:text-red-400">No Mercy Mode</FormLabel>
                  <FormDescription className="text-red-400/80 dark:text-red-300/70">
                    Brutal UNO: +6, +10, Skip All, Swap Hands, Targeted Draw cards. 25+ cards = instant loss!
                  </FormDescription>
                </div>
                <FormControl>
                  <Switch
                    checked={field.value}
                    onCheckedChange={field.onChange}
                    data-testid="switch-no-mercy"
                  />
                </FormControl>
              </FormItem>
            )}
          />
        </div>

        <FormField
          control={form.control}
          name="settings.turnTimeLimit"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Turn Time Limit: {field.value}s</FormLabel>
              <FormControl>
                <Slider
                  min={10}
                  max={120}
                  step={5}
                  value={[field.value]}
                  onValueChange={(v) => field.onChange(v[0])}
                  data-testid="slider-turn-time"
                />
              </FormControl>
              <FormDescription>
                Time in seconds before auto-skip
              </FormDescription>
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="settings.maxPlayers"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Max Players: {field.value}</FormLabel>
              <FormControl>
                <Slider
                  min={2}
                  max={20}
                  step={1}
                  value={[field.value]}
                  onValueChange={(v) => field.onChange(v[0])}
                  data-testid="slider-max-players"
                />
              </FormControl>
              <FormDescription>
                Maximum number of players (2-20)
              </FormDescription>
            </FormItem>
          )}
        />

        <Button type="submit" className="w-full" disabled={isLoading} data-testid="button-create-room">
          {isLoading ? "Creating..." : "Create Room"}
        </Button>
      </form>
    </Form>
  );
}
