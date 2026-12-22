import { sql } from "drizzle-orm";
import { pgTable, text, varchar, integer, boolean } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const shares = pgTable("shares", {
  id: varchar("id").primaryKey(),
  type: varchar("type").notNull(), // 'text' or 'file'
  title: text("title").notNull(),
  content: text("content"), // for text shares
  fileName: text("file_name"), // for file shares
  filePath: text("file_path"), // for file shares
  fileSize: integer("file_size"), // for file shares
  mimeType: text("mime_type"), // for file shares
  expiresAt: integer("expires_at").notNull(), // timestamp
  autoExpire: boolean("auto_expire").default(true),
});

export const insertShareSchema = createInsertSchema(shares).omit({
  id: true,
});

export type InsertShare = z.infer<typeof insertShareSchema>;
export type Share = typeof shares.$inferSelect;
