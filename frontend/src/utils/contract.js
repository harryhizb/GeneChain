import { ethers } from "ethers";
// Static imports — Vite can bundle these at build time
import localhostDeployment from "../deployments/localhost.json";
import sepoliaDeployment from "../deployments/sepolia.json";

const DEPLOYMENTS = {
  31337: localhostDeployment,
  11155111: sepoliaDeployment,
};

function getDeploymentData(chainId) {
  const data = DEPLOYMENTS[chainId];
  if (!data || !data.address) {
    // Fallback: try localhost
    const local = DEPLOYMENTS[31337];
    if (local && local.address) return local;
    throw new Error(
      "Contract deployment not found. Please run 'npm run deploy:local' first."
    );
  }
  return data;
}

// ─── Provider / Signer ───────────────────────────────────────────────────────

export async function getProvider() {
  if (!window.ethereum) throw new Error("MetaMask not found. Please install MetaMask.");
  return new ethers.BrowserProvider(window.ethereum);
}

export async function getSigner() {
  const provider = await getProvider();
  return provider.getSigner();
}

async function getCurrentChainId() {
  if (!window.ethereum) return 31337;
  return parseInt(await window.ethereum.request({ method: "eth_chainId" }), 16);
}

// ─── Network Switching ───────────────────────────────────────────────────────

export async function ensureCorrectNetwork() {
  if (!window.ethereum) throw new Error("MetaMask not found.");
  const chainId = await getCurrentChainId();
  const supported = [31337, 11155111];
  const preferred = Number(import.meta.env.VITE_NETWORK_ID || 11155111);
  if (chainId === preferred) return;
  if (supported.includes(chainId) && !preferred) return;
  if (preferred === 11155111) {
    try {
      await window.ethereum.request({
        method: "wallet_switchEthereumChain",
        params: [{ chainId: "0xaa36a7" }],
      });
      return;
    } catch (switchError) {
      if (switchError.code === 4902) {
        await window.ethereum.request({
          method: "wallet_addEthereumChain",
          params: [{
            chainId: "0xaa36a7",
            chainName: "Sepolia",
            rpcUrls: ["https://rpc.sepolia.org"],
            blockExplorerUrls: ["https://sepolia.etherscan.io"],
            nativeCurrency: { name: "Sepolia ETH", symbol: "ETH", decimals: 18 },
          }],
        });
        return;
      }
      throw switchError;
    }
  }
  try {
    await window.ethereum.request({
      method: "wallet_switchEthereumChain",
      params: [{ chainId: "0x7a69" }], // 31337
    });
  } catch (switchError) {
    if (switchError.code === 4902) {
      await window.ethereum.request({
        method: "wallet_addEthereumChain",
        params: [{
          chainId: "0x7a69",
          chainName: "Hardhat Local",
          rpcUrls: ["http://127.0.0.1:8545"],
          nativeCurrency: { name: "ETH", symbol: "ETH", decimals: 18 },
        }],
      });
    } else throw switchError;
  }
}

// ─── Contract Factory ─────────────────────────────────────────────────────────

export async function getContract(signerOrProvider) {
  const chainId = await getCurrentChainId();
  const deployment = getDeploymentData(chainId);
  if (!deployment.abi || deployment.abi.length === 0) {
    throw new Error("Contract ABI is empty. Please run 'npm run compile && npm run deploy:local' first.");
  }
  return new ethers.Contract(deployment.address, deployment.abi, signerOrProvider);
}

async function getReadContract() {
  const provider = await getProvider();
  return getContract(provider);
}

async function getWriteContract() {
  await ensureCorrectNetwork();
  const signer = await getSigner();
  return getContract(signer);
}

// ─── Read Functions ───────────────────────────────────────────────────────────

export async function getAllEdits() {
  try {
    const contract = await getReadContract();
    const tokenIds = await contract.getAllTokenIds();
    const edits = await Promise.all(
      tokenIds.map(async (id) => {
        try {
          const details = await contract.getEditDetails(id);
          const owner = await contract.ownerOf(id);
          return {
            tokenId: id.toString(),
            ipfsCID: details.ipfsCID,
            sequenceHash: details.sequenceHash,
            licenseType: details.licenseType,
            metadata: safeParseMetadata(details.metadata),
            timestamp: Number(details.timestamp),
            author: details.author,
            isActive: details.isActive,
            owner,
          };
        } catch { return null; }
      })
    );
    return edits.filter(Boolean);
  } catch (err) {
    console.error("getAllEdits error:", err);
    throw err;
  }
}

export async function getEditDetails(tokenId) {
  try {
    const contract = await getReadContract();
    const details = await contract.getEditDetails(tokenId);
    const owner = await contract.ownerOf(tokenId);
    return {
      tokenId: tokenId.toString(),
      ipfsCID: details.ipfsCID,
      sequenceHash: details.sequenceHash,
      licenseType: details.licenseType,
      metadata: safeParseMetadata(details.metadata),
      timestamp: Number(details.timestamp),
      author: details.author,
      isActive: details.isActive,
      owner,
    };
  } catch (err) { console.error("getEditDetails error:", err); throw err; }
}

export async function getUserEdits(address) {
  try {
    const contract = await getReadContract();
    const tokenIds = await contract.getUserTokenIds(address);
    const edits = await Promise.all(
      tokenIds.map(async (id) => {
        try {
          const details = await contract.getEditDetails(id);
          const pending = await contract.getPendingRequests(id);
          const approved = await contract.getApprovedLicensees(id);
          return {
            tokenId: id.toString(),
            ipfsCID: details.ipfsCID,
            sequenceHash: details.sequenceHash,
            licenseType: details.licenseType,
            metadata: safeParseMetadata(details.metadata),
            timestamp: Number(details.timestamp),
            author: details.author,
            isActive: details.isActive,
            pendingCount: pending.length,
            approvedCount: approved.length,
          };
        } catch { return null; }
      })
    );
    return edits.filter(Boolean);
  } catch (err) { console.error("getUserEdits error:", err); throw err; }
}

export async function getTotalRegistrations() {
  try {
    const contract = await getReadContract();
    return Number(await contract.getTotalRegistrations());
  } catch { return 0; }
}

export async function getPendingRequests(tokenId) {
  try {
    const contract = await getReadContract();
    const reqs = await contract.getPendingRequests(tokenId);
    return reqs.map((r) => ({
      requester: r.requester,
      requestTime: Number(r.requestTime),
      purpose: r.purpose,
      isPending: r.isPending,
    }));
  } catch (err) { throw err; }
}

export async function findLicenseRequestTransaction(tokenId, requester, purpose) {
  try {
    const contract = await getReadContract();
    const provider = await getProvider();
    const latest = await provider.getBlockNumber();
    const events = await contract.queryFilter(contract.filters.LicenseRequested(tokenId, requester), Math.max(0, latest - 50000), "latest");
    const match = [...events].reverse().find((event) => !purpose || event.args?.[2] === purpose);
    return match?.transactionHash || null;
  } catch {
    return null;
  }
}

export async function getAllLicenseRequests(tokenId) {
  try {
    const contract = await getReadContract();
    const reqs = await contract.getAllLicenseRequests(tokenId);
    return reqs.map((r) => ({
      requester: r.requester,
      requestTime: Number(r.requestTime),
      purpose: r.purpose,
      isPending: r.isPending,
    }));
  } catch (err) { throw err; }
}

export async function isLicensed(tokenId, address) {
  try {
    const contract = await getReadContract();
    return await contract.isLicensed(tokenId, address);
  } catch (err) { throw err; }
}

export async function hashExists(sequenceHash) {
  try {
    const contract = await getReadContract();
    return await contract.hashExists(sequenceHash);
  } catch (err) { throw err; }
}

export async function getMyLicensedEdits(userAddress) {
  try {
    const allEdits = await getAllEdits();
    const licensed = [];
    for (const edit of allEdits) {
      try {
        const result = await isLicensed(edit.tokenId, userAddress);
        if (result && edit.author.toLowerCase() !== userAddress.toLowerCase()) {
          licensed.push(edit);
        }
      } catch { /* skip */ }
    }
    return licensed;
  } catch { return []; }
}

export async function getRegistrationEvents(limit = 20) {
  try {
    const provider = await getProvider();
    const contract = await getReadContract();
    const filter = contract.filters.EditRegistered();
    const latestBlock = await provider.getBlockNumber();
    const fromBlock = Math.max(0, latestBlock - 50000);
    const events = await contract.queryFilter(filter, fromBlock, "latest");
    return events.slice(-limit).reverse().map((e) => ({
      tokenId: e.args[0].toString(),
      author: e.args[1],
      hash: e.args[2],
      licenseType: e.args[3],
      timestamp: Number(e.args[4]),
      txHash: e.transactionHash,
      blockNumber: e.blockNumber,
    }));
  } catch { return []; }
}

// ─── Write Functions ──────────────────────────────────────────────────────────

export async function registerEdit(ipfsCID, seqHash, licenseType, metadataStr) {
  try {
    const contract = await getWriteContract();
    const tx = await contract.registerEdit(ipfsCID, seqHash, licenseType, metadataStr);
    const receipt = await tx.wait(1);
    const event = receipt.logs
      .map((log) => { try { return contract.interface.parseLog(log); } catch { return null; } })
      .find((e) => e && e.name === "EditRegistered");
    const tokenId = event ? event.args[0].toString() : null;
    return { receipt, tokenId, txHash: receipt.hash };
  } catch (err) { throw formatContractError(err); }
}

export async function requestLicense(tokenId, purpose) {
  try {
    const contract = await getWriteContract();
    const tx = await contract.requestLicense(tokenId, purpose);
    const receipt = await tx.wait(1);
    return { receipt, txHash: receipt.hash };
  } catch (err) { throw formatContractError(err); }
}

export async function approveLicense(tokenId, requester) {
  try {
    const contract = await getWriteContract();
    const tx = await contract.approveLicense(tokenId, requester);
    const receipt = await tx.wait(1);
    return { receipt, txHash: receipt.hash };
  } catch (err) { throw formatContractError(err); }
}

export async function rejectLicense(tokenId, requester) {
  try {
    const contract = await getWriteContract();
    const tx = await contract.rejectLicense(tokenId, requester);
    const receipt = await tx.wait(1);
    return { receipt, txHash: receipt.hash };
  } catch (err) { throw formatContractError(err); }
}

export async function deactivateEdit(tokenId) {
  try {
    const contract = await getWriteContract();
    const tx = await contract.deactivateEdit(tokenId);
    const receipt = await tx.wait(1);
    return { receipt, txHash: receipt.hash };
  } catch (err) { throw formatContractError(err); }
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function safeParseMetadata(str) {
  try { return JSON.parse(str); } catch { return { title: str || "Untitled", description: "", organism: "", loci: "" }; }
}

function formatContractError(err) {
  if (err.reason) return new Error(err.reason);
  if (err.message?.includes("user rejected")) return new Error("Transaction rejected by user.");
  if (err.message?.includes("insufficient funds")) return new Error("Insufficient ETH balance.");
  if (err.data?.message) return new Error(err.data.message);
  return err;
}

export function getEtherscanUrl(txHash, networkId) {
  if (networkId === 11155111) return `https://sepolia.etherscan.io/tx/${txHash}`;
  return null;
}

export function truncateAddress(address) {
  if (!address) return "";
  return `${address.slice(0, 6)}...${address.slice(-4)}`;
}
