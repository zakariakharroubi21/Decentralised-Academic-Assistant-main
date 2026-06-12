import { indexDocument } from "../services/rag";
import { Router, Request, Response } from "express";
import { keccak256, toHex, toBytes } from "viem";
import { authMiddleware, requireProfessor } from "../middleware/auth";
import {
  publishAnnouncement,
  getAnnouncementCount,
  getAnnouncement,
  verifyAnnouncement,
} from "../services/blockchain";


// In-memory store for announcement content
// (blockchain stores hashes, we store full text here)
const announcementStore: Map<number, { content: string; category: string; targetGroup: string }> = new Map();

const router = Router();

/**
 * POST /api/announcements
 * Professor publishes a new announcement.
 * Body: { content, category, targetGroup }
 */
router.post("/", authMiddleware, requireProfessor, async (req: Request, res: Response) => {
  const { content, category, targetGroup } = req.body;

  if (!content || !category || !targetGroup) {
    res.status(400).json({ error: "content, category, and targetGroup are required" });
    return;
  }

  try {
    // Compute keccak256 hash of the content
    const contentHash = keccak256(toHex(content)) as `0x${string}`;

    // Publish hash on-chain
    const txHash = await publishAnnouncement(contentHash, category, targetGroup);

    // Wait for transaction to be confirmed on-chain
    await new Promise(resolve => setTimeout(resolve, 3000));

    // Get the new id
    const count = await getAnnouncementCount();

    // Store full content in memory
    announcementStore.set(count, { content, category, targetGroup });

    // Index in RAG vector store for AI queries
    await indexDocument(
      `announcement-${count}`,
      content,
      "announcement",
      targetGroup,
      category,
      Date.now()
    );

    res.status(201).json({
      message: "Announcement published on-chain",
      id: count,
      txHash,
      contentHash,
    });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

/**
 * GET /api/announcements
 * Returns all announcements filtered by the student's group.
 */
router.get("/", authMiddleware, async (req: Request, res: Response) => {
  try {
    const count = await getAnnouncementCount();
    const results = [];

    for (let i = 1; i <= count; i++) {
      const onChain = await getAnnouncement(i);
      const local   = announcementStore.get(i);

      // Filter by group — show "all" or matching group
      if (
        onChain.targetGroup === "all" ||
        onChain.targetGroup === req.walletGroup ||
        req.walletRole === "PROFESSOR" ||
        req.walletRole === "ADMIN"
      ) {
        results.push({
          id:          Number(onChain.id),
          publisher:   onChain.publisher,
          contentHash: onChain.contentHash,
          category:    onChain.category,
          targetGroup: onChain.targetGroup,
          timestamp:   Number(onChain.timestamp),
          content:     local?.content || null,
        });
      }
    }

    res.json(results);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

/**
 * GET /api/announcements/verify/:id?hash=0x...
 * Verify an announcement's integrity against the blockchain.
 */
router.get("/verify/:id", async (req: Request, res: Response) => {
  const id   = parseInt(req.params.id as string);
  const hash = req.query.hash as `0x${string}`;

  if (!hash) {
    res.status(400).json({ error: "hash query parameter required" });
    return;
  }

  try {
    const isValid = await verifyAnnouncement(id, hash);
    res.json({ id, isValid });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

export default router;