export interface InsertShare {
  type: "text" | "file";
  title: string;
  content: string | null; // for text shares
  fileName: string | null; // for file shares
  filePath: string | null; // for file shares
  fileSize: number | null; // for file shares
  mimeType: string | null; // for file shares
  expiresAt: number; // timestamp in milliseconds
  autoExpire: boolean;
}

export type Share = InsertShare & { id: string };
