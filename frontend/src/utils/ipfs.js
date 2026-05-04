const PINATA_JWT = import.meta.env.VITE_PINATA_JWT;
const PINATA_API = "https://api.pinata.cloud";
const PINATA_GATEWAY = "https://gateway.pinata.cloud/ipfs";

/**
 * Upload encrypted file content to IPFS via Pinata
 */
export async function uploadToIPFS(encryptedContent, filename = "gene_edit.enc") {
  if (!PINATA_JWT || PINATA_JWT === "your_pinata_jwt_here") {
    throw new Error("Pinata JWT not configured. Set VITE_PINATA_JWT in frontend/.env");
  }
  try {
    const blob = new Blob([encryptedContent], { type: "text/plain" });
    const formData = new FormData();
    formData.append("file", blob, filename);
    formData.append("pinataOptions", JSON.stringify({ cidVersion: 1 }));
    formData.append(
      "pinataMetadata",
      JSON.stringify({ name: filename, keyvalues: { type: "gene-edit-sequence" } })
    );
    const response = await fetch(`${PINATA_API}/pinning/pinFileToIPFS`, {
      method: "POST",
      headers: { Authorization: `Bearer ${PINATA_JWT}` },
      body: formData,
    });
    if (!response.ok) {
      const errBody = await response.text();
      throw new Error(`Pinata upload failed (${response.status}): ${errBody}`);
    }
    const result = await response.json();
    if (!result.IpfsHash) throw new Error("Pinata returned no IPFS hash");
    return result.IpfsHash;
  } catch (err) {
    console.error("uploadToIPFS error:", err);
    throw err;
  }
}

/**
 * Upload a metadata JSON object to IPFS via Pinata
 */
export async function uploadMetadataJSON(metadataObj) {
  if (!PINATA_JWT || PINATA_JWT === "your_pinata_jwt_here") {
    throw new Error("Pinata JWT not configured. Set VITE_PINATA_JWT in frontend/.env");
  }
  try {
    const body = {
      pinataContent: metadataObj,
      pinataMetadata: { name: `metadata-${Date.now()}.json` },
      pinataOptions: { cidVersion: 1 },
    };
    const response = await fetch(`${PINATA_API}/pinning/pinJSONToIPFS`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${PINATA_JWT}` },
      body: JSON.stringify(body),
    });
    if (!response.ok) {
      const errBody = await response.text();
      throw new Error(`Pinata JSON upload failed (${response.status}): ${errBody}`);
    }
    const result = await response.json();
    return result.IpfsHash;
  } catch (err) {
    console.error("uploadMetadataJSON error:", err);
    throw err;
  }
}

/**
 * Fetch content from IPFS via Pinata gateway with fallback gateways
 */
export async function fetchFromIPFS(cid) {
  if (!cid) throw new Error("CID is required to fetch from IPFS");
  const gateways = [
    `${PINATA_GATEWAY}/${cid}`,
    `https://ipfs.io/ipfs/${cid}`,
    `https://cloudflare-ipfs.com/ipfs/${cid}`,
  ];
  let lastError;
  for (const gateway of gateways) {
    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 15000);
      const response = await fetch(gateway, { signal: controller.signal });
      clearTimeout(timeout);
      if (response.ok) return await response.text();
    } catch (err) {
      lastError = err;
      console.warn(`Gateway ${gateway} failed:`, err.message);
    }
  }
  throw new Error(`Failed to fetch from IPFS: ${lastError?.message}`);
}

/**
 * Fetch and parse JSON metadata from IPFS
 */
export async function fetchMetadataFromIPFS(cid) {
  const content = await fetchFromIPFS(cid);
  try {
    return JSON.parse(content);
  } catch {
    return { raw: content };
  }
}

export function getIPFSUrl(cid) {
  return `${PINATA_GATEWAY}/${cid}`;
}

export function isPinataConfigured() {
  return Boolean(PINATA_JWT && PINATA_JWT !== "your_pinata_jwt_here" && PINATA_JWT.length > 10);
}
