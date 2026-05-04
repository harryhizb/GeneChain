/**
 * K-mer based DNA sequence similarity detection
 */

/**
 * Parse a FASTA file and extract the sequence string
 * @param {string} fileContent - Raw .fasta or .txt file content
 * @returns {string} DNA sequence (uppercase, no whitespace)
 */
export function parseFasta(fileContent) {
  const lines = fileContent.split("\n");
  const sequenceLines = lines
    .filter((line) => !line.startsWith(">") && line.trim().length > 0)
    .map((line) => line.trim().toUpperCase().replace(/[^ATGCN]/g, ""));
  return sequenceLines.join("");
}

/**
 * Get all k-mers from a sequence
 * @param {string} sequence - DNA sequence string
 * @param {number} k - k-mer length (default 5)
 * @returns {Set<string>} Set of k-mers
 */
export function getKmers(sequence, k = 5) {
  const kmers = new Set();
  if (!sequence || sequence.length < k) return kmers;
  for (let i = 0; i <= sequence.length - k; i++) {
    kmers.add(sequence.slice(i, i + k));
  }
  return kmers;
}

/**
 * Calculate Jaccard similarity between two sequences using k-mers
 * @param {string} seq1 - First DNA sequence
 * @param {string} seq2 - Second DNA sequence
 * @param {number} k - k-mer length (default 5)
 * @returns {number} Similarity percentage 0-100
 */
export function kmerSimilarity(seq1, seq2, k = 5) {
  if (!seq1 || !seq2) return 0;

  const kmers1 = getKmers(seq1, k);
  const kmers2 = getKmers(seq2, k);

  if (kmers1.size === 0 || kmers2.size === 0) return 0;

  // Jaccard similarity: |intersection| / |union|
  let intersectionCount = 0;
  for (const kmer of kmers1) {
    if (kmers2.has(kmer)) intersectionCount++;
  }

  const unionCount = kmers1.size + kmers2.size - intersectionCount;
  if (unionCount === 0) return 0;

  return Math.round((intersectionCount / unionCount) * 100);
}

/**
 * Check a new sequence against all registered sequences
 * @param {string} newSequence - The new sequence to check
 * @param {Array} allEdits - Array of {tokenId, metadata, sequence} objects
 * @param {number} k - k-mer length (default 5)
 * @returns {Array} Sorted array of {tokenId, title, similarity, isActive} objects
 */
export function checkSimilarity(newSequence, allEdits, k = 5) {
  if (!newSequence || !allEdits || allEdits.length === 0) return [];

  const normalizedNew = newSequence.toUpperCase().replace(/[^ATGCN]/g, "");
  if (normalizedNew.length === 0) return [];

  const results = allEdits
    .map((edit) => {
      if (!edit.sequence) return null;
      const normalizedExisting = edit.sequence.toUpperCase().replace(/[^ATGCN]/g, "");
      const similarity = kmerSimilarity(normalizedNew, normalizedExisting, k);
      return {
        tokenId: edit.tokenId,
        title: edit.metadata?.title || `Token #${edit.tokenId}`,
        author: edit.author || "",
        similarity,
        isActive: edit.isActive !== false,
        licenseType: edit.licenseType || "",
      };
    })
    .filter(Boolean)
    .sort((a, b) => b.similarity - a.similarity);

  return results;
}

/**
 * Determine similarity risk level
 * @param {number} similarity - Similarity percentage
 * @returns {{ level: string, color: string, label: string }}
 */
export function getSimilarityLevel(similarity) {
  if (similarity >= 80) {
    return { level: "high", color: "#ff4444", label: "High — Potential Duplicate", bgClass: "bg-red-500/20 text-red-400 border-red-500/30" };
  } else if (similarity >= 50) {
    return { level: "medium", color: "#ffaa00", label: "Medium — Similar Sequences", bgClass: "bg-yellow-500/20 text-yellow-400 border-yellow-500/30" };
  } else {
    return { level: "low", color: "#00ff88", label: "Low — Likely Unique", bgClass: "bg-green-500/20 text-green-400 border-green-500/30" };
  }
}

/**
 * Check if any result exceeds the duplicate threshold
 * @param {Array} results - Similarity results
 * @param {number} threshold - Threshold percentage (default 80)
 * @returns {boolean}
 */
export function hasPotentialDuplicate(results, threshold = 80) {
  return results.some((r) => r.similarity >= threshold);
}

/**
 * Get a summary of the similarity check results
 * @param {Array} results
 * @returns {{ max: number, count: number, duplicateCount: number }}
 */
export function getSimilaritySummary(results) {
  if (!results || results.length === 0) {
    return { max: 0, count: 0, duplicateCount: 0 };
  }
  const max = Math.max(...results.map((r) => r.similarity));
  const duplicateCount = results.filter((r) => r.similarity >= 80).length;
  return { max, count: results.length, duplicateCount };
}
