import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { ThemeToggle } from "@/components/theme-toggle";
import { UnoCard, CardBack } from "@/components/uno-card";
import { Users, Zap, Shield, Globe, Clock, Settings } from "lucide-react";
import { Link } from "wouter";

const features = [
  {
    icon: Users,
    title: "2-20 Players",
    description: "Play with friends in small or large groups. Support for massive multiplayer rooms.",
  },
  {
    icon: Zap,
    title: "Real-Time Action",
    description: "Instant updates with WebSocket technology. No lag, no delays, pure fun.",
  },
  {
    icon: Shield,
    title: "Fair Play",
    description: "Server-authoritative gameplay prevents cheating. Everyone plays by the same rules.",
  },
  {
    icon: Globe,
    title: "Public & Private Rooms",
    description: "Join public games or create private rooms with invite codes.",
  },
  {
    icon: Clock,
    title: "Turn Timers",
    description: "Keep the game moving with customizable turn time limits.",
  },
  {
    icon: Settings,
    title: "House Rules",
    description: "Stack +2/+4, jump-in rule, 0 & 7 swap - play your way.",
  },
];

export function LandingPage() {
  return (
    <div className="min-h-screen flex flex-col">
      <header className="fixed top-0 left-0 right-0 z-50 backdrop-blur-md bg-background/80 border-b">
        <div className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-10 h-10 rounded-full bg-gradient-to-br from-red-500 via-yellow-500 via-green-500 to-blue-500 flex items-center justify-center">
              <span className="text-white font-bold text-sm">UNO</span>
            </div>
            <span className="font-bold text-xl">UNO Online</span>
          </div>
          <div className="flex items-center gap-2">
            <ThemeToggle />
            <Button variant="ghost" asChild data-testid="link-login">
              <a href="/api/login">Sign In</a>
            </Button>
            <Button asChild data-testid="link-play-now">
              <Link href="/lobby">Play Now</Link>
            </Button>
          </div>
        </div>
      </header>

      <main className="flex-1">
        <section className="pt-32 pb-20 px-4">
          <div className="max-w-7xl mx-auto">
            <div className="grid lg:grid-cols-2 gap-12 items-center">
              <div className="space-y-8">
                <div className="space-y-4">
                  <h1 className="text-5xl lg:text-6xl font-bold leading-tight">
                    Play <span className="text-primary">UNO</span> Online with Friends
                  </h1>
                  <p className="text-xl text-muted-foreground max-w-lg">
                    The classic card game, now playable in your browser. Create a room, invite friends, 
                    and enjoy real-time multiplayer gameplay with up to 20 players.
                  </p>
                </div>

                <div className="flex flex-wrap gap-4">
                  <Button size="lg" asChild data-testid="button-get-started">
                    <Link href="/lobby">Get Started - It's Free</Link>
                  </Button>
                  <Button size="lg" variant="outline" asChild data-testid="button-sign-in">
                    <a href="/api/login">Sign In to Track Stats</a>
                  </Button>
                </div>

                <div className="flex items-center gap-6 text-sm text-muted-foreground">
                  <div className="flex items-center gap-2">
                    <div className="w-2 h-2 rounded-full bg-green-500" />
                    <span>No download required</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="w-2 h-2 rounded-full bg-green-500" />
                    <span>Play as guest</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="w-2 h-2 rounded-full bg-green-500" />
                    <span>Mobile friendly</span>
                  </div>
                </div>
              </div>

              <div className="relative hidden lg:block">
                <div className="absolute inset-0 bg-gradient-to-br from-primary/20 via-accent/10 to-transparent rounded-3xl blur-3xl" />
                <div className="relative flex items-center justify-center py-8">
                  <div className="relative transform -rotate-6">
                    <UnoCard
                      card={{ id: "1", color: "red", type: "7" }}
                      size="lg"
                      className="absolute -left-8 top-4 -rotate-12 opacity-90"
                    />
                    <UnoCard
                      card={{ id: "2", color: "blue", type: "skip" }}
                      size="lg"
                      className="absolute left-8 -top-2 rotate-6 opacity-90"
                    />
                    <UnoCard
                      card={{ id: "3", color: "green", type: "reverse" }}
                      size="lg"
                      className="absolute -right-4 top-8 rotate-12 opacity-90"
                    />
                    <UnoCard
                      card={{ id: "4", color: "yellow", type: "draw2" }}
                      size="lg"
                      className="relative z-10"
                    />
                    <UnoCard
                      card={{ id: "5", color: "wild", type: "wild_draw4" }}
                      size="lg"
                      className="absolute right-8 -bottom-4 -rotate-6 opacity-90"
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="py-20 px-4 bg-card/50">
          <div className="max-w-7xl mx-auto">
            <div className="text-center mb-12">
              <h2 className="text-3xl font-bold mb-4">Everything You Need to Play</h2>
              <p className="text-muted-foreground max-w-2xl mx-auto">
                A full-featured UNO experience with all the classic rules and modern multiplayer features.
              </p>
            </div>

            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
              {features.map((feature) => (
                <Card key={feature.title} className="hover-elevate transition-all">
                  <CardContent className="p-6">
                    <div className="w-12 h-12 rounded-lg bg-primary/10 flex items-center justify-center mb-4">
                      <feature.icon className="w-6 h-6 text-primary" />
                    </div>
                    <h3 className="font-semibold text-lg mb-2">{feature.title}</h3>
                    <p className="text-muted-foreground text-sm">{feature.description}</p>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        </section>

        <section className="py-20 px-4">
          <div className="max-w-3xl mx-auto text-center">
            <h2 className="text-3xl font-bold mb-4">Ready to Play?</h2>
            <p className="text-muted-foreground mb-8">
              Jump into a game right now. No account required - just pick a name and start playing!
            </p>
            <Button size="lg" asChild data-testid="button-play-now-cta">
              <Link href="/lobby">Start Playing Now</Link>
            </Button>
          </div>
        </section>
      </main>

      <footer className="border-t py-8 px-4">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-full bg-gradient-to-br from-red-500 via-yellow-500 via-green-500 to-blue-500 flex items-center justify-center">
              <span className="text-white font-bold text-xs">UNO</span>
            </div>
            <span className="text-sm text-muted-foreground">
              UNO Online - Play the classic card game with friends
            </span>
          </div>
          <div className="text-sm text-muted-foreground">
            Not affiliated with Mattel. UNO is a registered trademark.
          </div>
        </div>
      </footer>
    </div>
  );
}
