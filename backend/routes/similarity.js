const express = require("express");
const router = express.Router();
const path = require("path");

// Simple in-memory cache for IPFS sequence data (avoids re-fetching)
const sequenceCache = new Map();
let lastCacheTime = 0;
const CACHE_TTL_MS = 60 * 1000; // 1 minute

/**
 * K-mer similarity (Jaccard) — mirrors frontend utility
 */
function getKmers(sequence, k = 5) {
  const kmers = new Set();
  if (!sequence || sequence.length < k) return kmers;
  for (let i = 0; i <= sequence.length - k; i++) {
    kmers.add(sequence.slice(i, i + k));
  }
  return kmers;
}

function kmerSimilarity(seq1, seq2, k = 5) {
  if (!seq1 || !seq2) return 0;
  const k1 = getKmers(seq1, k);
  const k2 = getKmers(seq2, k);
  if (k1.size === 0 || k2.size === 0) return 0;
  let intersection = 0;
  for (const kmer of k1) { if (k2.has(kmer)) intersection++; }
  const union = k1.size + k2.size - intersection;
  return union === 0 ? 0 : Math.round((intersection / union) * 100);
}

function parseFasta(content) {
  return content
    .split("\n")
    .filter((l) => !l.startsWith(">") && l.trim().length > 0)
    .map((l) => l.trim().toUpperCase().replace(/[^ATGCN]/g, ""))
    .join("");
}

/**
 * Load contract and get all edits with their sequence previews
 * Uses metadata.sequencePreview stored on-chain for similarity comparison
 */
async function getAllEditsWithSequences() {
  const now = Date.now();
  if (sequenceCache.size > 0 && now - lastCacheTime < CACHE_TTL_MS) {
    return Array.from(sequenceCache.values());
  }

  const network = process.env.NETWORK || "localhost";
  const deployPath = path.join(__dirname, `../../deployments/${network}.json`);

  let deployment;
  try {
    deployment = require(deployPath);
    // Clear module cache so changes to the file are picked up
    delete require.cache[require.resolve(deployPath)];
  } catch {
    throw new Error(`Deployment file not found for network '${network}'. Run npm run deploy:local first.`);
  }

  const { ethers } = require("ethers");
  const rpcUrl = network === "localhost" ? "http://127.0.0.1:8545" : (process.env.SEPOLIA_RPC_URL || "");
  const provider = new ethers.JsonRpcProvider(rpcUrl);
  const contract = new ethers.Contract(deployment.address, deployment.abi, provider);

  const tokenIds = await contract.getAllTokenIds();
  const edits = [];

  for (const id of tokenIds) {
    try {
      const details = await contract.getEditDetails(id);
      let metadata = {};
      try { metadata = JSON.parse(details.metadata); } catch { metadata = {}; }

      const entry = {
        tokenId: id.toString(),
        title: metadata.title || `Token #${id}`,
        author: details.author,
        licenseType: details.licenseType,
        isActive: details.isActive,
        ipfsCID: details.ipfsCID,
        timestamp: Number(details.timestamp),
        sequence: metadata.sequencePreview || "",
      };
      sequenceCache.set(id.toString(), entry);
      edits.push(entry);
    } catch (err) {
      console.warn(`Failed to fetch token ${id}:`, err.message);
    }
  }

  lastCacheTime = now;
  return edits;
}

/**
 * POST /api/similarity
 * Body: { sequence: string }
 * Returns: [{ tokenId, title, similarity, author }]
 */
router.post("/", async (req, res) => {
  try {
    const { sequence } = req.body;
    if (!sequence || typeof sequence !== "string" || sequence.trim().length < 5) {
      return res.status(400).json({ error: "Sequence must be at least 5 characters." });
    }

    const normalized = parseFasta(sequence) || sequence.toUpperCase().replace(/[^ATGCN]/g, "");
    if (normalized.length < 5) {
      return res.status(400).json({ error: "No valid DNA bases (ATGCN) found in sequence." });
    }

    const edits = await getAllEditsWithSequences();

    const results = edits
      .filter((e) => e.sequence && e.sequence.length >= 5)
      .map((e) => ({
        tokenId: e.tokenId,
        title: e.title,
        author: e.author,
        licenseType: e.licenseType,
        similarity: kmerSimilarity(normalized, e.sequence),
        isActive: e.isActive,
      }))
      .sort((a, b) => b.similarity - a.similarity);

    res.json({ results, totalCompared: edits.length, queryLength: normalized.length });
  } catch (err) {
    console.error("[similarity] Error:", err.message);
    res.status(500).json({ error: err.message });
  }
});

/**
 * DELETE /api/similarity/cache — Clear the sequence cache
 */
router.delete("/cache", (req, res) => {
  sequenceCache.clear();
  lastCacheTime = 0;
  res.json({ message: "Cache cleared." });
});

module.exports = router;
