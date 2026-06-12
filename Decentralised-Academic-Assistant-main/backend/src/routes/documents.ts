import { Router, Request, Response } from "express";
import { createHash } from "crypto";
import multer from "multer";
import { authMiddleware, requireProfessor } from "../middleware/auth";
import { registerDocument, verifyDocument } from "../services/blockchain";

const router   = Router();
const upload   = multer({ storage: multer.memoryStorage() }); // store file in memory

/**
 * POST /api/documents
 * Professor uploads a document. Backend computes SHA-256 hash and stores on-chain.
 * Form data: file, targetGroup
 */
router.post("/", authMiddleware, requireProfessor, upload.single("file"), async (req: Request, res: Response) => {
  if (!req.file) {
    res.status(400).json({ error: "No file uploaded" });
    return;
  }

  const targetGroup = req.body.targetGroup || "all";

  try {
    // Compute SHA-256 hash of the file buffer
    const sha256 = createHash("sha256").update(req.file.buffer).digest("hex");
    const fileHash = `0x${sha256}` as `0x${string}`;

    // Register hash on-chain
    const txHash = await registerDocument(fileHash, req.file.originalname, targetGroup);

    res.status(201).json({
      message: "Document registered on-chain",
      fileName: req.file.originalname,
      fileHash,
      targetGroup,
      txHash,
    });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

/**
 * POST /api/documents/verify
 * Verify a document by uploading it — backend recomputes hash and checks blockchain.
 * Form data: file, id
 */
router.post("/verify", upload.single("file"), async (req: Request, res: Response) => {
  if (!req.file) {
    res.status(400).json({ error: "No file uploaded" });
    return;
  }

  const id = parseInt(req.body.id);
  if (!id) {
    res.status(400).json({ error: "Document id required" });
    return;
  }

  try {
    const sha256   = createHash("sha256").update(req.file.buffer).digest("hex");
    const fileHash = `0x${sha256}` as `0x${string}`;
    const isValid  = await verifyDocument(id, fileHash);

    res.json({ id, isValid, fileHash });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

/**
 * GET /api/documents
 * Returns all registered documents count — used to find document ID
 */
router.get("/", async (req: Request, res: Response) => {
  try {
    const { getDocumentCount, getDocumentById } = await import("../services/blockchain");
    const count = await getDocumentCount();
    const docs = [];
    for (let i = 1; i <= count; i++) {
      const doc = await getDocumentById(i);
      docs.push({
        id:          Number(doc.id),
        fileName:    doc.fileName,
        fileHash:    doc.fileHash,
        targetGroup: doc.targetGroup,
        timestamp:   Number(doc.timestamp),
      });
    }
    res.json(docs);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

export default router;