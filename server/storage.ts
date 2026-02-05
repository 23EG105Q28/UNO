import { playerStats, type PlayerStats, type InsertPlayerStats } from "@shared/schema";
import { db } from "./db";
import { eq, desc, sql } from "drizzle-orm";

export interface IStorage {
  getPlayerStats(playerId: string): Promise<PlayerStats | undefined>;
  getPlayerStatsByGuestId(guestId: string): Promise<PlayerStats | undefined>;
  createOrUpdatePlayerStats(stats: InsertPlayerStats): Promise<PlayerStats>;
  incrementGamesPlayed(playerId: string): Promise<void>;
  incrementGamesWon(playerId: string): Promise<void>;
  incrementRageQuits(playerId: string): Promise<void>;
  getLeaderboard(limit?: number): Promise<PlayerStats[]>;
}

export class DatabaseStorage implements IStorage {
  async getPlayerStats(playerId: string): Promise<PlayerStats | undefined> {
    const [stats] = await db.select().from(playerStats).where(eq(playerStats.odic, playerId));
    return stats || undefined;
  }

  async getPlayerStatsByGuestId(guestId: string): Promise<PlayerStats | undefined> {
    const [stats] = await db.select().from(playerStats).where(eq(playerStats.guestId, guestId));
    return stats || undefined;
  }

  async createOrUpdatePlayerStats(stats: InsertPlayerStats): Promise<PlayerStats> {
    const [result] = await db
      .insert(playerStats)
      .values(stats)
      .onConflictDoUpdate({
        target: stats.odic ? playerStats.odic : playerStats.guestId,
        set: {
          displayName: stats.displayName,
          updatedAt: new Date(),
        },
      })
      .returning();
    return result;
  }

  async incrementGamesPlayed(playerId: string): Promise<void> {
    const existing = await this.getPlayerStats(playerId);
    if (existing) {
      await db
        .update(playerStats)
        .set({ 
          gamesPlayed: (existing.gamesPlayed || 0) + 1,
          updatedAt: new Date() 
        })
        .where(eq(playerStats.odic, playerId));
    }
  }

  async incrementGamesWon(playerId: string): Promise<void> {
    const existing = await this.getPlayerStats(playerId);
    if (existing) {
      await db
        .update(playerStats)
        .set({ 
          gamesWon: (existing.gamesWon || 0) + 1,
          updatedAt: new Date() 
        })
        .where(eq(playerStats.odic, playerId));
    }
  }

  async incrementRageQuits(playerId: string): Promise<void> {
    const existing = await this.getPlayerStats(playerId);
    if (existing) {
      await db
        .update(playerStats)
        .set({ 
          rageQuits: (existing.rageQuits || 0) + 1,
          updatedAt: new Date() 
        })
        .where(eq(playerStats.odic, playerId));
    }
  }

  async getLeaderboard(limit: number = 10): Promise<PlayerStats[]> {
    const leaders = await db
      .select()
      .from(playerStats)
      .where(sql`${playerStats.gamesPlayed} > 0`)
      .orderBy(desc(playerStats.gamesWon), desc(playerStats.gamesPlayed))
      .limit(limit);
    return leaders;
  }
}

export class MemStorage implements IStorage {
  private stats: Map<string, PlayerStats>;

  constructor() {
    this.stats = new Map();
  }

  async getPlayerStats(playerId: string): Promise<PlayerStats | undefined> {
    return Array.from(this.stats.values()).find(p => p.odic === playerId);
  }

  async getPlayerStatsByGuestId(guestId: string): Promise<PlayerStats | undefined> {
    return Array.from(this.stats.values()).find(p => p.guestId === guestId);
  }

  async createOrUpdatePlayerStats(insertStats: InsertPlayerStats): Promise<PlayerStats> {
    const id = (insertStats.odic || insertStats.guestId) as string;
    const existing = await (insertStats.odic ? this.getPlayerStats(insertStats.odic) : this.getPlayerStatsByGuestId(insertStats.guestId!));
    
    if (existing) {
      const updated = { ...existing, ...insertStats, updatedAt: new Date() };
      this.stats.set(existing.id, updated);
      return updated;
    }

    const newStats: PlayerStats = {
      id: Math.random().toString(36).substring(7),
      odic: insertStats.odic || null,
      guestId: insertStats.guestId || null,
      displayName: insertStats.displayName,
      gamesPlayed: insertStats.gamesPlayed || 0,
      gamesWon: insertStats.gamesWon || 0,
      rageQuits: insertStats.rageQuits || 0,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    this.stats.set(newStats.id, newStats);
    return newStats;
  }

  async incrementGamesPlayed(playerId: string): Promise<void> {
    const stats = await this.getPlayerStats(playerId);
    if (stats) {
      stats.gamesPlayed++;
      stats.updatedAt = new Date();
      this.stats.set(stats.id, stats);
    }
  }

  async incrementGamesWon(playerId: string): Promise<void> {
    const stats = await this.getPlayerStats(playerId);
    if (stats) {
      stats.gamesWon++;
      stats.updatedAt = new Date();
      this.stats.set(stats.id, stats);
    }
  }

  async incrementRageQuits(playerId: string): Promise<void> {
    const stats = await this.getPlayerStats(playerId);
    if (stats) {
      stats.rageQuits++;
      stats.updatedAt = new Date();
      this.stats.set(stats.id, stats);
    }
  }

  async getLeaderboard(limit: number = 10): Promise<PlayerStats[]> {
    return Array.from(this.stats.values())
      .filter(p => p.gamesPlayed > 0)
      .sort((a, b) => {
        if (b.gamesWon !== a.gamesWon) return b.gamesWon - a.gamesWon;
        return b.gamesPlayed - a.gamesPlayed;
      })
      .slice(0, limit);
  }
}

export const storage = process.env.DATABASE_URL ? new DatabaseStorage() : new MemStorage();
