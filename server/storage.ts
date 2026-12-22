import { type Share, type InsertShare } from "@shared/schema";
import { randomUUID } from "crypto";
import { nanoid } from "nanoid";
import { rm } from "fs/promises";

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
      content: insertShare.content ?? null,
      autoExpire: insertShare.autoExpire ?? true,
      fileName: insertShare.fileName ?? null,
      filePath: insertShare.filePath ?? null,
      fileSize: insertShare.fileSize ?? null,
      mimeType: insertShare.mimeType ?? null,
      expiresAt: insertShare.expiresAt || Date.now() + (30 * 60 * 1000) // 30 minutes default
    };
    this.shares.set(id, share);
    return share;
  }

  async getShare(id: string): Promise<Share | undefined> {
    const share = this.shares.get(id);
    if (share && share.expiresAt < Date.now()) {
      await this.deleteShare(id);
      return undefined;
    }
    return share;
  }

  async getAllShares(): Promise<Share[]> {
    const now = Date.now();
    const validShares = Array.from(this.shares.values()).filter(share => {
      if (share.expiresAt < now) {
        void this.deleteShare(share.id);
        return false;
      }
      return true;
    });
    return validShares.sort((a, b) => b.expiresAt - a.expiresAt);
  }

  async deleteShare(id: string): Promise<boolean> {
    // Remove the uploaded file along with the share
    const filePath = this.shares.get(id)?.filePath;
    const deleted = this.shares.delete(id);
    if (filePath) await rm(filePath, { force: true });
    return deleted;
  }

  async deleteExpiredShares(): Promise<void> {
    const now = Date.now();
    for (const [id, share] of this.shares.entries()) {
      if (share.expiresAt < now) {
        await this.deleteShare(id);
      }
    }
  }

  async clearAllShares(): Promise<void> {
    for (const id of Array.from(this.shares.keys())) {
      await this.deleteShare(id);
    }
  }
}

export const storage = new MemStorage();
