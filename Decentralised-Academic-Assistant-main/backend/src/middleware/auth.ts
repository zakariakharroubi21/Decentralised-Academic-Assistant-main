import { Request, Response, NextFunction } from "express";
import { getRole, getGroup } from "../services/blockchain";

// Extends Express Request to carry wallet info
declare global {
  namespace Express {
    interface Request {
      walletAddress?: string;
      walletRole?: string;
      walletGroup?: string;
    }
  }
}

/**
 * Reads the wallet address from the request header,
 * looks up the role and group from the blockchain,
 * and attaches them to the request object.
 *
 * Frontend must send: { headers: { "x-wallet-address": "0x..." } }
 */
export async function authMiddleware(req: Request, res: Response, next: NextFunction) {
  const address = req.headers["x-wallet-address"] as string;

  if (!address) {
    res.status(401).json({ error: "Missing x-wallet-address header" });
    return;
  }

  try {
    const role  = await getRole(address);
    const group = await getGroup(address);

    req.walletAddress = address;
    req.walletRole    = role;
    req.walletGroup   = group;

    next();
  } catch (err) {
    res.status(500).json({ error: "Failed to verify wallet on blockchain" });
  }
}

// Only allow professors
export function requireProfessor(req: Request, res: Response, next: NextFunction) {
  if (req.walletRole !== "PROFESSOR" && req.walletRole !== "ADMIN") {
    res.status(403).json({ error: "Professor role required" });
    return;
  }
  next();
}

// Only allow students
export function requireStudent(req: Request, res: Response, next: NextFunction) {
  if (req.walletRole !== "STUDENT") {
    res.status(403).json({ error: "Student role required" });
    return;
  }
  next();
}