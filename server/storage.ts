import { type Share, type InsertShare } from "@shared/schema";
import { randomUUID } from "crypto";
import { nanoid } from "nanoid";

export interface IStorage {
  createShare(share: InsertShare): Promise<Share>;
  getShare(id: string): Promise<Share | undefined>;
  getAllShares(): Promise<Share[]>;
  deleteShare(id: string): Promise<boolean>;
  deleteExpiredShares(): Promise<void>;
  clearAllShares(): Promise<void>;
}

export class MemStorage implements IStorage {
  private shares: Map<string, Share>;
  private cleanupInterval: NodeJS.Timeout;

  constructor() {
    this.shares = new Map();
    // Clean up expired shares every minute
    this.cleanupInterval = setInterval(() => {
      this.deleteExpiredShares();
    }, 60000);
  }

  async createShare(insertShare: InsertShare): Promise<Share> {
    const id = nanoid(8);
    const share: Share = { 
      ...insertShare, 
      id,
      expiresAt: insertShare.expiresAt || Date.now() + (30 * 60 * 1000) // 30 minutes default
    };
    this.shares.set(id, share);
    return share;
  }

  async getShare(id: string): Promise<Share | undefined> {
    const share = this.shares.get(id);
    if (share && share.expiresAt < Date.now()) {
      this.shares.delete(id);
      return undefined;
    }
    return share;
  }

  async getAllShares(): Promise<Share[]> {
    const now = Date.now();
    const validShares = Array.from(this.shares.values()).filter(share => {
      if (share.expiresAt < now) {
        this.shares.delete(share.id);
        return false;
      }
      return true;
    });
    return validShares.sort((a, b) => b.expiresAt - a.expiresAt);
  }

  async deleteShare(id: string): Promise<boolean> {
    return this.shares.delete(id);
  }

  async deleteExpiredShares(): Promise<void> {
    const now = Date.now();
    for (const [id, share] of this.shares.entries()) {
      if (share.expiresAt < now) {
        this.shares.delete(id);
      }
    }
  }

  async clearAllShares(): Promise<void> {
    this.shares.clear();
  }
}

export const storage = new MemStorage();
