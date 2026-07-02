import CryptoJS from "crypto-js";
import { ethers } from "ethers";

/**
 * Encrypt file content using AES-256 (CryptoJS)
 * @param {string} fileContent - Raw file content
 * @param {string} secretKey - 32-byte hex key
 * @returns {string} Encrypted ciphertext string
 */
export function encryptFile(fileContent, secretKey) {
  try {
    const encrypted = CryptoJS.AES.encrypt(fileContent, secretKey);
    return encrypted.toString();
  } catch (err) {
    throw new Error(`Encryption failed: ${err.message}`);
  }
}

/**
 * Decrypt file content using AES-256 (CryptoJS)
 * @param {string} encryptedContent - Ciphertext string
 * @param {string} secretKey - 32-byte hex key
 * @returns {string} Decrypted file content
 */
export function decryptFile(encryptedContent, secretKey) {
  try {
    const bytes = CryptoJS.AES.decrypt(encryptedContent, secretKey);
    const decrypted = bytes.toString(CryptoJS.enc.Utf8);
    if (!decrypted) throw new Error("Decryption produced empty result — wrong key?");
    return decrypted;
  } catch (err) {
    throw new Error(`Decryption failed: ${err.message}`);
  }
}

/**
 * Generate a random 32-byte hex string as encryption key
 * @returns {string} 64-char hex string
 */
export function generateKey() {
  const array = new Uint8Array(32);
  crypto.getRandomValues(array);
  return Array.from(array)
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

/**
 * Hash a normalized DNA sequence using SHA-256 (for MongoDB and Solidity bytes32 storage)
 * Normalizes the sequence (uppercase, no whitespace) before hashing
 * @param {string} sequenceContent - Raw or FASTA file content
 * @returns {string} bytes32 hex string (0x-prefixed)
 */
export function hashSequence(sequenceContent) {
  try {
    const normalized = normalizeSequence(sequenceContent);
    if (!normalized || !/^[ACGTN]+$/i.test(normalized)) {
      throw new Error("Sequence must contain only A, C, G, T, or N.");
    }
    return `0x${CryptoJS.SHA256(normalized).toString(CryptoJS.enc.Hex)}`;
  } catch (err) {
    throw new Error(`Hash computation failed: ${err.message}`);
  }
}

/**
 * Normalize a DNA sequence: uppercase, strip whitespace, strip FASTA headers
 * @param {string} content - Raw sequence or FASTA content
 * @returns {string} Normalized sequence string
 */
export function normalizeSequence(content) {
  const lines = content.split("\n");
  const sequenceLines = lines
    .filter((line) => !line.startsWith(">") && line.trim().length > 0)
    .map((line) => line.trim().toUpperCase());
  return sequenceLines.join("");
}

/**
 * Sign a message with MetaMask wallet
 * @param {object} signer - ethers.js signer
 * @param {string} message - Message to sign
 * @returns {string} Signature hex string
 */
export async function signMessage(signer, message) {
  try {
    const signature = await signer.signMessage(message);
    return signature;
  } catch (err) {
    if (err.code === 4001 || err.message?.includes("rejected")) {
      throw new Error("Signature rejected by user.");
    }
    throw new Error(`Signing failed: ${err.message}`);
  }
}

/**
 * Derive an encryption key from wallet signature + tokenId
 * This ensures only the wallet owner can decrypt their own files
 * @param {object} signer - ethers.js signer
 * @param {string|number} tokenId - Token ID (use "new" before minting)
 * @returns {string} Derived hex key
 */
export async function deriveKeyFromSignature(signer, tokenId = "new") {
  try {
    const message = `GeneChain encryption key for token: ${tokenId}`;
    const signature = await signMessage(signer, message);
    // Derive key: keccak256(signature + tokenId)
    const combined = ethers.toUtf8Bytes(signature + tokenId.toString());
    const derivedKey = ethers.keccak256(combined);
    // Remove 0x prefix for CryptoJS
    return derivedKey.slice(2);
  } catch (err) {
    throw new Error(`Key derivation failed: ${err.message}`);
  }
}

/**
 * Hash content using SHA-256 (for integrity checks)
 * @param {string} content
 * @returns {string} hex string
 */
export function sha256Hash(content) {
  const hash = CryptoJS.SHA256(content);
  return hash.toString(CryptoJS.enc.Hex);
}

/**
 * Encrypt metadata JSON object
 * @param {object} metadata
 * @param {string} key
 * @returns {string} encrypted string
 */
export function encryptMetadata(metadata, key) {
  return encryptFile(JSON.stringify(metadata), key);
}

/**
 * Decrypt metadata JSON object
 * @param {string} encryptedMetadata
 * @param {string} key
 * @returns {object} parsed metadata
 */
export function decryptMetadata(encryptedMetadata, key) {
  const decrypted = decryptFile(encryptedMetadata, key);
  return JSON.parse(decrypted);
}
