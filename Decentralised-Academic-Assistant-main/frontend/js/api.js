const API_BASE = "http://localhost:3001/api";

// ── wallet state ──────────────────────────────────────────────────────────────
let walletAddress = null;

export function getWallet() { return walletAddress; }

// ── MetaMask connection ───────────────────────────────────────────────────────
export async function connectWallet() {
  if (!window.ethereum) {
    alert("MetaMask not found. Please install it from metamask.io");
    return null;
  }

  const accounts = await window.ethereum.request({ method: "eth_requestAccounts" });
  walletAddress  = accounts[0];

  // Switch to Sepolia if not already on it
  try {
    await window.ethereum.request({
      method: "wallet_switchEthereumChain",
      params: [{ chainId: "0xaa36a7" }], // Sepolia chain id
    });
  } catch (e) {
    console.warn("Could not switch to Sepolia:", e.message);
  }

  return walletAddress;
}

// ── API helpers ───────────────────────────────────────────────────────────────
async function apiFetch(path, options = {}) {
  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers: {
      "x-wallet-address": walletAddress,
      ...(options.headers || {}),
    },
  });
  return res.json();
}

// ── Announcements ─────────────────────────────────────────────────────────────
export async function getAnnouncements() {
  return apiFetch("/announcements");
}

export async function publishAnnouncement(content, category, targetGroup) {
  return apiFetch("/announcements", {
    method:  "POST",
    headers: { "Content-Type": "application/json" },
    body:    JSON.stringify({ content, category, targetGroup }),
  });
}

export async function verifyAnnouncement(id, hash) {
  return apiFetch(`/announcements/verify/${id}?hash=${hash}`);
}

// ── Documents ─────────────────────────────────────────────────────────────────
export async function uploadDocument(file, targetGroup) {
  const formData = new FormData();
  formData.append("file", file);
  formData.append("targetGroup", targetGroup);

  return apiFetch("/documents", {
    method: "POST",
    body:   formData,
  });
}

export async function verifyDocument(file, id) {
  const formData = new FormData();
  formData.append("file", file);
  formData.append("id", id);

  const res = await fetch(`${API_BASE}/documents/verify`, {
    method: "POST",
    body:   formData,
  });
  return res.json();
}

// ── Chat ──────────────────────────────────────────────────────────────────────
export async function sendChat(question) {
  return apiFetch("/chat", {
    method:  "POST",
    headers: { "Content-Type": "application/json" },
    body:    JSON.stringify({ question }),
  });
}

// ── Acknowledgments ───────────────────────────────────────────────────────────
export async function getAcknowledgers(announcementId) {
  return apiFetch(`/acknowledge/${announcementId}`);
}

export async function checkAcknowledged(announcementId) {
  return apiFetch(`/acknowledge/${announcementId}/check`);
}

// ── MetaMask on-chain acknowledge ─────────────────────────────────────────────
// Students sign the acknowledgment directly via MetaMask
export async function acknowledgeOnChain(announcementId) {
  if (!window.ethereum) throw new Error("MetaMask not found");

  const { ethers } = await import("https://cdn.jsdelivr.net/npm/ethers@6.13.0/dist/ethers.min.js");

  const provider = new ethers.BrowserProvider(window.ethereum);
  const signer   = await provider.getSigner();

  const abi = [
    "function acknowledge(uint256 announcementId) external"
  ];

  const contract = new ethers.Contract(
    "0x6b87cf9794e8dCd272F00C955a59509B8302CEE6", // AcknowledgmentLog
    abi,
    signer
  );

  const tx = await contract.acknowledge(announcementId);
  await tx.wait();
  return tx.hash;
}

// ── Helpers ───────────────────────────────────────────────────────────────────
export function shortenAddress(addr) {
  return addr ? `${addr.slice(0, 6)}...${addr.slice(-4)}` : "";
}

export function formatDate(timestamp) {
  return new Date(timestamp * 1000).toLocaleDateString("en-US", {
    month: "short", day: "numeric", year: "numeric",
    hour: "2-digit", minute: "2-digit"
  });
}

export function getCategoryTag(category) {
  const tags = {
    exam:     "tag-exam",
    homework: "tag-homework",
    schedule: "tag-schedule",
  };
  return tags[category] || "tag-general";
}