import { Router, Request, Response } from "express";
import { authMiddleware, requireStudent } from "../middleware/auth";
import { getAcknowledgers, hasAcknowledged } from "../services/blockchain";

const router = Router();

/**
 * GET /api/acknowledge/:id
 * Get all acknowledgers for an announcement (professor view).
 */
router.get("/:id", authMiddleware, async (req: Request, res: Response) => {
  const id = parseInt(req.params.id as string);

  try {
    const acknowledgers = await getAcknowledgers(id);
    res.json({ announcementId: id, acknowledgers });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

/**
 * GET /api/acknowledge/:id/check
 * Check if the current wallet has acknowledged an announcement.
 */
router.get("/:id/check", authMiddleware, async (req: Request, res: Response) => {
  const id = parseInt(req.params.id as string);

  try {
    const acked = await hasAcknowledged(id, req.walletAddress!);
    res.json({ announcementId: id, acknowledged: acked });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

export default router;