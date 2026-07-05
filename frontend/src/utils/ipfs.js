const API = (import.meta.env.VITE_API_URL || import.meta.env.VITE_BACKEND_URL || "http://localhost:3001").replace(/\/$/, "");
const IPFS_GATEWAY = import.meta.env.VITE_IPFS_GATEWAY || "https://gateway.pinata.cloud/ipfs";

/**
 * Upload through the backend so the Pinata JWT is never bundled into frontend code.
 */
export async function uploadToIPFS(encryptedContent, filename = "gene_edit.enc") {
  const blob = new Blob([encryptedContent], { type: "text/plain" });
  const body = new FormData();
  body.append("file", blob, filename);
  const response = await fetch(`${API}/api/upload`, { method: "POST", body });
  const result = await response.json();
  if (!response.ok) throw new Error(result.error || "Encrypted IPFS upload failed.");
  return result.cid;
}

export async function uploadMetadataJSON(metadata) {
  const response = await fetch(`${API}/api/upload/json`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ metadata }),
  });
  const result = await response.json();
  if (!response.ok) throw new Error(result.error || "IPFS metadata upload failed.");
  return result.cid;
}

export async function fetchFromIPFS(cid) {
  if (!cid) throw new Error("CID is required to fetch from IPFS.");
  const gateways = [getIPFSUrl(cid), `https://ipfs.io/ipfs/${cid}`];
  let lastError;
  for (const url of gateways) {
    try {
      const response = await fetch(url);
      if (response.ok) return response.text();
    } catch (error) { lastError = error; }
  }
  throw new Error(`IPFS content is unavailable${lastError ? `: ${lastError.message}` : "."}`);
}

export async function fetchMetadataFromIPFS(cid) {
  const content = await fetchFromIPFS(cid);
  try { return JSON.parse(content); } catch { return { raw: content }; }
}

export function getIPFSUrl(cid) {
  return `${IPFS_GATEWAY.replace(/\/$/, "")}/${cid}`;
}

export function isPinataConfigured() {
  return Boolean(API);
}
