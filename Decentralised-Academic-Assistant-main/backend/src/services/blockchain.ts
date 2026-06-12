import dotenv from "dotenv";
dotenv.config();

import { createPublicClient, createWalletClient, http, parseAbiItem } from "viem";
import { privateKeyToAccount } from "viem/accounts";
import { sepolia } from "viem/chains";
import { CONTRACT_ADDRESSES, SEPOLIA_RPC_URL, PRIVATE_KEY } from "../config/contracts";

// ─── ABIs ────────────────────────────────────────────────────────────────────
// We only include the functions we actually call from the backend

const roleManagerAbi = [
  {
    name: "assignRole",
    type: "function",
    stateMutability: "nonpayable",
    inputs: [{ name: "account", type: "address" }, { name: "role", type: "bytes32" }],
    outputs: [],
  },
  {
    name: "assignGroup",
    type: "function",
    stateMutability: "nonpayable",
    inputs: [{ name: "account", type: "address" }, { name: "group", type: "string" }],
    outputs: [],
  },
  {
    name: "getRole",
    type: "function",
    stateMutability: "view",
    inputs: [{ name: "account", type: "address" }],
    outputs: [{ name: "", type: "string" }],
  },
  {
    name: "getGroup",
    type: "function",
    stateMutability: "view",
    inputs: [{ name: "account", type: "address" }],
    outputs: [{ name: "", type: "string" }],
  },
] as const;

const announcementLogAbi = [
  {
    name: "publish",
    type: "function",
    stateMutability: "nonpayable",
    inputs: [
      { name: "contentHash", type: "bytes32" },
      { name: "category",    type: "string"  },
      { name: "targetGroup", type: "string"  },
    ],
    outputs: [{ name: "", type: "uint256" }],
  },
  {
    name: "verify",
    type: "function",
    stateMutability: "view",
    inputs: [{ name: "id", type: "uint256" }, { name: "contentHash", type: "bytes32" }],
    outputs: [{ name: "", type: "bool" }],
  },
  {
    name: "getAnnouncement",
    type: "function",
    stateMutability: "view",
    inputs: [{ name: "id", type: "uint256" }],
    outputs: [
      {
        name: "",
        type: "tuple",
        components: [
          { name: "id",          type: "uint256"  },
          { name: "publisher",   type: "address"  },
          { name: "contentHash", type: "bytes32"  },
          { name: "category",    type: "string"   },
          { name: "targetGroup", type: "string"   },
          { name: "timestamp",   type: "uint256"  },
          { name: "exists",      type: "bool"     },
        ],
      },
    ],
  },
  {
    name: "getCount",
    type: "function",
    stateMutability: "view",
    inputs: [],
    outputs: [{ name: "", type: "uint256" }],
  },
] as const;

const documentRegistryAbi = [
  {
    name: "register",
    type: "function",
    stateMutability: "nonpayable",
    inputs: [
      { name: "fileHash",    type: "bytes32" },
      { name: "fileName",    type: "string"  },
      { name: "targetGroup", type: "string"  },
    ],
    outputs: [{ name: "", type: "uint256" }],
  },
  {
    name: "verifyDocument",
    type: "function",
    stateMutability: "view",
    inputs: [{ name: "id", type: "uint256" }, { name: "fileHash", type: "bytes32" }],
    outputs: [{ name: "", type: "bool" }],
  },
  {
    name: "getDocument",
    type: "function",
    stateMutability: "view",
    inputs: [{ name: "id", type: "uint256" }],
    outputs: [
      {
        name: "",
        type: "tuple",
        components: [
          { name: "id",          type: "uint256" },
          { name: "uploader",    type: "address" },
          { name: "fileHash",    type: "bytes32" },
          { name: "fileName",    type: "string"  },
          { name: "targetGroup", type: "string"  },
          { name: "timestamp",   type: "uint256" },
          { name: "exists",      type: "bool"    },
        ],
      },
    ],
  },
  {
    name: "getCount",
    type: "function",
    stateMutability: "view",
    inputs: [],
    outputs: [{ name: "", type: "uint256" }],
  },
] as const;

const acknowledgmentLogAbi = [
  {
    name: "acknowledge",
    type: "function",
    stateMutability: "nonpayable",
    inputs: [{ name: "announcementId", type: "uint256" }],
    outputs: [],
  },
  {
    name: "hasAcknowledged",
    type: "function",
    stateMutability: "view",
    inputs: [{ name: "announcementId", type: "uint256" }, { name: "student", type: "address" }],
    outputs: [{ name: "", type: "bool" }],
  },
  {
    name: "getAcknowledgers",
    type: "function",
    stateMutability: "view",
    inputs: [{ name: "announcementId", type: "uint256" }],
    outputs: [{ name: "", type: "address[]" }],
  },
  {
    name: "getAcknowledgmentCount",
    type: "function",
    stateMutability: "view",
    inputs: [{ name: "announcementId", type: "uint256" }],
    outputs: [{ name: "", type: "uint256" }],
  },
] as const;

// ─── Clients ─────────────────────────────────────────────────────────────────

// Public client — for reading from blockchain (free, no gas)
export const publicClient = createPublicClient({
  chain: sepolia,
  transport: http(SEPOLIA_RPC_URL),
});

// Wallet client — for writing to blockchain (costs gas, needs private key)
const account = privateKeyToAccount(PRIVATE_KEY as `0x${string}`);

export const walletClient = createWalletClient({
  account,
  chain: sepolia,
  transport: http(SEPOLIA_RPC_URL),
});

// ─── RoleManager functions ────────────────────────────────────────────────────

export async function getRole(address: string): Promise<string> {
  return await publicClient.readContract({
    address: CONTRACT_ADDRESSES.roleManager as `0x${string}`,
    abi: roleManagerAbi,
    functionName: "getRole",
    args: [address as `0x${string}`],
  }) as string;
}

export async function getGroup(address: string): Promise<string> {
  return await publicClient.readContract({
    address: CONTRACT_ADDRESSES.roleManager as `0x${string}`,
    abi: roleManagerAbi,
    functionName: "getGroup",
    args: [address as `0x${string}`],
  }) as string;
}

// ─── AnnouncementLog functions ────────────────────────────────────────────────

export async function publishAnnouncement(
  contentHash: `0x${string}`,
  category: string,
  targetGroup: string
): Promise<string> {
  const txHash = await walletClient.writeContract({
    address: CONTRACT_ADDRESSES.announcementLog as `0x${string}`,
    abi: announcementLogAbi,
    functionName: "publish",
    args: [contentHash, category, targetGroup],
  });
  return txHash;
}

export async function getAnnouncementCount(): Promise<number> {
  const count = await publicClient.readContract({
    address: CONTRACT_ADDRESSES.announcementLog as `0x${string}`,
    abi: announcementLogAbi,
    functionName: "getCount",
  });
  return Number(count);
}

export async function getAnnouncement(id: number): Promise<any> {
  return await publicClient.readContract({
    address: CONTRACT_ADDRESSES.announcementLog as `0x${string}`,
    abi: announcementLogAbi,
    functionName: "getAnnouncement",
    args: [BigInt(id)],
  });
}

export async function verifyAnnouncement(id: number, contentHash: `0x${string}`): Promise<boolean> {
  return await publicClient.readContract({
    address: CONTRACT_ADDRESSES.announcementLog as `0x${string}`,
    abi: announcementLogAbi,
    functionName: "verify",
    args: [BigInt(id), contentHash],
  }) as boolean;
}

// ─── DocumentRegistry functions ───────────────────────────────────────────────

export async function registerDocument(
  fileHash: `0x${string}`,
  fileName: string,
  targetGroup: string
): Promise<string> {
  const txHash = await walletClient.writeContract({
    address: CONTRACT_ADDRESSES.documentRegistry as `0x${string}`,
    abi: documentRegistryAbi,
    functionName: "register",
    args: [fileHash, fileName, targetGroup],
  });
  return txHash;
}

export async function verifyDocument(id: number, fileHash: `0x${string}`): Promise<boolean> {
  return await publicClient.readContract({
    address: CONTRACT_ADDRESSES.documentRegistry as `0x${string}`,
    abi: documentRegistryAbi,
    functionName: "verifyDocument",
    args: [BigInt(id), fileHash],
  }) as boolean;
}

// ─── AcknowledgmentLog functions ──────────────────────────────────────────────

export async function getAcknowledgers(announcementId: number): Promise<string[]> {
  const result = await publicClient.readContract({
    address: CONTRACT_ADDRESSES.acknowledgmentLog as `0x${string}`,
    abi: acknowledgmentLogAbi,
    functionName: "getAcknowledgers",
    args: [BigInt(announcementId)],
  });
  return result as string[];
}

export async function hasAcknowledged(announcementId: number, student: string): Promise<boolean> {
  return await publicClient.readContract({
    address: CONTRACT_ADDRESSES.acknowledgmentLog as `0x${string}`,
    abi: acknowledgmentLogAbi,
    functionName: "hasAcknowledged",
    args: [BigInt(announcementId), student as `0x${string}`],
  }) as boolean;
}

export async function getDocumentCount(): Promise<number> {
  const count = await publicClient.readContract({
    address: CONTRACT_ADDRESSES.documentRegistry as `0x${string}`,
    abi: documentRegistryAbi,
    functionName: "getCount",
  });
  return Number(count);
}

export async function getDocumentById(id: number): Promise<any> {
  return await publicClient.readContract({
    address: CONTRACT_ADDRESSES.documentRegistry as `0x${string}`,
    abi: documentRegistryAbi,
    functionName: "getDocument",
    args: [BigInt(id)],
  });
}