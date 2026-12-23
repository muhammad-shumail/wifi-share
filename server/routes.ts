import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import multer from "multer";
import path from "path";
import fs from "fs";
import { networkInterfaces } from "os";

// Configure multer for file uploads
const upload = multer({
  dest: path.join(process.cwd(), 'uploads/'),
  limits: {
    fileSize: 100 * 1024 * 1024, // 100MB
  },
});

// Get local IP address
function getLocalIP(): string {
  const nets = networkInterfaces();
  for (const name of Object.keys(nets)) {
    const net = nets[name];
    if (!net) continue;
    
    for (const netInfo of net) {
      if (netInfo.family === 'IPv4' && !netInfo.internal) {
        return netInfo.address;
      }
    }
  }
  return 'localhost';
}

export async function registerRoutes(app: Express): Promise<Server> {
  // Get network info
  app.get("/api/network", async (req, res) => {
    try {
      const localIP = getLocalIP();
      const port = process.env.PORT || '5000';
      res.json({
        ip: localIP,
        port: port,
        fullAddress: `http://${localIP}:${port}`
      });
    } catch (error) {
      res.status(500).json({ message: "Failed to get network info" });
    }
  });

  // Create text share
  app.post("/api/shares/text", async (req, res) => {
    try {
      const { content, title, autoExpire } = req.body;
      
      if (typeof content !== "string" || typeof title !== "string" || !content || !title) {
        return res.status(400).json({ message: "Content and title are required" });
      }

      const expiresAt = autoExpire ? Date.now() + (30 * 60 * 1000) : Date.now() + (24 * 60 * 60 * 1000);
      
      const shareData = {
        type: 'text' as const,
        title,
        content,
        fileName: null,
        filePath: null,
        fileSize: null,
        mimeType: null,
        expiresAt,
        autoExpire: Boolean(autoExpire),
      };

      const share = await storage.createShare(shareData);
      res.json(share);
    } catch (error) {
      res.status(500).json({ message: "Failed to create text share" });
    }
  });

  // Create file share
  app.post("/api/shares/file", upload.single('file'), async (req, res) => {
    try {
      if (!req.file) {
        return res.status(400).json({ message: "No file uploaded" });
      }

      const { autoExpire } = req.body;
      // Multer reads file names as latin1; browsers send them as UTF-8
      const fileName = Buffer.from(req.file.originalname, 'latin1').toString('utf8');
      const expiresAt = autoExpire !== 'false' ? Date.now() + (30 * 60 * 1000) : Date.now() + (24 * 60 * 60 * 1000);

      const shareData = {
        type: 'file' as const,
        title: fileName,
        content: null,
        fileName,
        filePath: req.file.path,
        fileSize: req.file.size,
        mimeType: req.file.mimetype,
        expiresAt,
        autoExpire: autoExpire !== 'false',
      };

      const share = await storage.createShare(shareData);
      res.json(share);
    } catch (error) {
      res.status(500).json({ message: "Failed to create file share" });
    }
  });

  // Get all shares
  app.get("/api/shares", async (req, res) => {
    try {
      const shares = await storage.getAllShares();
      res.json(shares);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch shares" });
    }
  });

  // Get specific share
  app.get("/api/shares/:id", async (req, res) => {
    try {
      const share = await storage.getShare(req.params.id);
      if (!share) {
        return res.status(404).json({ message: "Share not found or expired" });
      }
      res.json(share);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch share" });
    }
  });

  // Download file
  app.get("/api/shares/:id/download", async (req, res) => {
    try {
      const share = await storage.getShare(req.params.id);
      if (!share || share.type !== 'file' || !share.filePath) {
        return res.status(404).json({ message: "File not found or expired" });
      }

      if (!fs.existsSync(share.filePath)) {
        return res.status(404).json({ message: "File no longer exists" });
      }

      res.setHeader('X-Content-Type-Options', 'nosniff');
      // attachment() encodes quotes and non-English characters safely
      res.attachment(share.fileName || 'download');
      res.setHeader('Content-Type', share.mimeType || 'application/octet-stream');
      
      const fileStream = fs.createReadStream(share.filePath);
      fileStream.pipe(res);
    } catch (error) {
      res.status(500).json({ message: "Failed to download file" });
    }
  });

  // Delete share
  app.delete("/api/shares/:id", async (req, res) => {
    try {
      const success = await storage.deleteShare(req.params.id);
      if (!success) {
        return res.status(404).json({ message: "Share not found" });
      }
      res.json({ message: "Share deleted successfully" });
    } catch (error) {
      res.status(500).json({ message: "Failed to delete share" });
    }
  });

  // Clear all shares
  app.delete("/api/shares", async (req, res) => {
    try {
      await storage.clearAllShares();
      res.json({ message: "All shares cleared successfully" });
    } catch (error) {
      res.status(500).json({ message: "Failed to clear shares" });
    }
  });

  // Serve share page
  app.get("/share/:id", async (req, res, next) => {
    try {
      const share = await storage.getShare(req.params.id);
      if (!share) {
        return res.status(404).send("Share not found or expired");
      }
      next();
    } catch (error) {
      res.status(500).send("Server error");
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}
