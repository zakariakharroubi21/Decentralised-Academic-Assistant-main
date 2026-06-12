import { Router, Request, Response } from "express";
import { authMiddleware } from "../middleware/auth";
import { chat, getStoreStats } from "../services/rag";

const router = Router();

/**
 * POST /api/chat
 * Student sends a question — RAG pipeline retrieves context and LLM answers.
 * Body: { question }
 */
router.post("/", authMiddleware, async (req: Request, res: Response) => {
  const { question } = req.body;

  if (!question) {
    res.status(400).json({ error: "question is required" });
    return;
  }

  try {
    const result = await chat(
      question,
      req.walletGroup    || "all",
      req.walletAddress  || "unknown",
      req.walletRole     || "STUDENT"
    );

    res.json({
      question,
      answer:  result.answer,
      sources: result.sources,
    });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

/**
 * GET /api/chat/stats
 * Returns what's currently indexed in the vector store.
 */
router.get("/stats", async (req: Request, res: Response) => {
  res.json(getStoreStats());
});

export default router;