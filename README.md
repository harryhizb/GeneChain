# GeneChain — Decentralized Platform for Protecting & Licensing Gene Edits Using Blockchain

> Final Year Project (FYP) — Prototype Implementation
> Blockchain-based NFT registry for gene edit sequences with IPFS storage, AES-256 encryption, k-mer similarity detection, and a full licensing workflow.

---

## Tech Stack

| Layer | Technology |
|---|---|
| Smart Contracts | Solidity ^0.8.20 (ERC-721), OpenZeppelin |
| Blockchain Framework | Hardhat (local + Sepolia) |
| Frontend | React 18 + Vite + Tailwind CSS |
| Blockchain Integration | Ethers.js v6 |
| Wallet | MetaMask |
| Storage | Pinata IPFS (REST API) |
| Encryption | CryptoJS AES-256 |
| Similarity Detection | K-mer (Jaccard) algorithm |
| Backend | Node.js + Express |

---

## Prerequisites

- **Node.js** >= 18 (`node --version`)
- **npm** >= 9 (`npm --version`)
- **MetaMask** browser extension installed
- A **Pinata** account (free tier) — https://app.pinata.cloud
- Optional: Infura account for Sepolia deployment — https://infura.io

---

## Project Structure

```
fyp-gene-blockchain/
├── hardhat.config.js          ← Hardhat config (networks, paths)
├── package.json               ← Root package (Hardhat + OpenZeppelin)
├── .env                       ← Root secrets (PRIVATE_KEY, PINATA_JWT)
├── contracts/
│   └── GeneEditRegistry.sol   ← ERC-721 smart contract
├── scripts/
│   ├── deploy.js              ← Deployment script (auto-updates .env files)
│   └── verify.js              ← Optional Etherscan verification
├── test/
│   └── GeneEditRegistry.test.js
├── frontend/                  ← React + Vite app
│   ├── src/
│   │   ├── components/        ← All 7 UI pages
│   │   └── utils/             ← contract.js, encryption.js, ipfs.js, similarity.js
│   └── .env                   ← Auto-updated by deploy script
├── backend/                   ← Express API server
│   ├── server.js
│   └── routes/
├── deployments/               ← Auto-generated deployment JSONs
├── samples/                   ← 3 demo FASTA files
└── README.md
```

---

## Installation

### 1. Install root dependencies (Hardhat)

```bash
cd fyp-gene-blockchain
npm install
```

### 2. Install frontend dependencies

```bash
cd frontend
npm install
cd ..
```

### 3. Install backend dependencies

```bash
cd backend
npm install
cd ..
```

---

## Environment Setup

### Root `.env` (Hardhat + Pinata)

```bash
cp .env.example .env
```

Edit `.env`:

```env
SEPOLIA_RPC_URL=https://sepolia.infura.io/v3/YOUR_INFURA_KEY
PRIVATE_KEY=your_metamask_private_key_here
ETHERSCAN_API_KEY=optional_for_verification
PINATA_JWT=your_pinata_jwt_here
```

> ⚠ **Never commit your `.env` file. It contains your private key.**

### Frontend `frontend/.env`

The deploy script auto-fills `VITE_CONTRACT_ADDRESS`. You only need to set:

```env
VITE_PINATA_JWT=your_pinata_jwt_here
```

### Backend `backend/.env`

The deploy script auto-fills `CONTRACT_ADDRESS`. You only need to set:

```env
PINATA_JWT=your_pinata_jwt_here
```

---

## Running Locally (No Real ETH Required)

Open **4 separate terminals**:

### Terminal 1 — Start Local Hardhat Node

```bash
npm run node
```

This starts a local Ethereum node at `http://127.0.0.1:8545` with 20 funded test accounts.

> Keep this terminal running at all times.

### Terminal 2 — Compile & Deploy Contract

```bash
npm run compile
npm run deploy:local
```

This will:
- Compile `GeneEditRegistry.sol`
- Deploy to local Hardhat node
- Save address + ABI to `deployments/localhost.json`
- Auto-update `frontend/.env` with `VITE_CONTRACT_ADDRESS`
- Auto-update `backend/.env` with `CONTRACT_ADDRESS`

### Terminal 3 — Start Backend API

```bash
cd backend
npm start
```

API runs at `http://localhost:3001`

Test it: `curl http://localhost:3001/api/health`

### Terminal 4 — Start Frontend

```bash
cd frontend
npm run dev
```

App runs at `http://localhost:5173`

---

## MetaMask Configuration for Local Development

Add the Hardhat local network to MetaMask:

| Setting | Value |
|---|---|
| Network Name | Hardhat Local |
| RPC URL | `http://127.0.0.1:8545` |
| Chain ID | `31337` |
| Currency Symbol | ETH |

### Import a test account

When you run `npm run node`, Hardhat prints 20 funded accounts with private keys. Copy any private key and import it into MetaMask:

> MetaMask → Account → Import Account → Paste private key

Each account has **10,000 test ETH** — no faucet needed.

---

## Deploy to Sepolia Testnet

### 1. Get Sepolia test ETH

https://sepoliafaucet.com — requires Alchemy account (free)

### 2. Configure `.env`

```env
SEPOLIA_RPC_URL=https://sepolia.infura.io/v3/YOUR_KEY
PRIVATE_KEY=your_real_metamask_private_key
```

### 3. Deploy

```bash
npm run deploy:sepolia
```

### 4. (Optional) Verify on Etherscan

```bash
ETHERSCAN_API_KEY=your_key npx hardhat run scripts/verify.js --network sepolia
```

---

## Running Tests

```bash
npm test
```

Tests cover:
- `registerEdit` — success and duplicate hash rejection
- `requestLicense` — success, owner self-request blocked
- `approveLicense` / `rejectLicense` — owner-only access
- `isLicensed` — correct boolean returns
- `getAllTokenIds` — correct array
- `deactivateEdit` — owner-only, prevents re-deactivation

---

## Demo Walkthrough

### Step 1 — Connect Wallet
Click **Connect Wallet** in the sidebar. Select your imported Hardhat test account.

### Step 2 — Register a Gene Edit
Navigate to **Register Edit**:
1. Upload one of the sample files from `/samples/` (e.g. `edit1.fasta`)
2. The similarity checker runs automatically
3. Fill in the metadata form (title, organism, etc.)
4. Click **Register & Mint NFT** — MetaMask will pop up
5. Confirm the transaction — the NFT is minted!

### Step 3 — Request a License
Switch to a different MetaMask account (import a second Hardhat key).
Navigate to **Explore** → find a registered edit → click **License** → enter purpose → submit.

### Step 4 — Approve/Reject
Switch back to the original account. Go to **My Edits** → **Pending Requests** tab.
Click **Approve** — MetaMask will confirm the transaction.

### Step 5 — View Provenance
Navigate to **Provenance** → enter the Token ID → see full audit trail.
Click **Download Proof of Registration** to get a `.txt` certificate.

---

## API Endpoints (Backend)

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/health` | Server status and config |
| GET | `/api/registrations` | All registered gene edits |
| GET | `/api/registrations/events` | Raw blockchain events |
| GET | `/api/registrations/token/:id` | Single token details |
| GET | `/api/registrations/user/:address` | Tokens by wallet address |
| POST | `/api/similarity` | K-mer similarity check |
| POST | `/api/upload` | Proxy file upload to Pinata |
| POST | `/api/upload/json` | Proxy JSON upload to Pinata |

---

## Key Design Decisions

### Why ERC-721 (NFT)?
Each gene edit is unique. NFT ownership = provenance proof. Transfer = assignment of rights.

### Why IPFS + Encryption?
The actual sequence is too large and sensitive for on-chain storage. IPFS stores the encrypted file; only the IPFS CID and keccak256 hash go on-chain.

### Why K-mer Similarity?
K-mer Jaccard similarity is an established bioinformatics technique for fast, alignment-free sequence comparison — ideal for a prototype without requiring full BLAST.

### Why Wallet-Derived Encryption Key?
The encryption key is derived from the wallet signature. This ensures only the wallet owner can decrypt their sequences — no separate key management needed.

---

## Troubleshooting

**"Contract deployment not found"**
→ Run `npm run compile && npm run deploy:local` first.

**"MetaMask not found"**
→ Install the MetaMask browser extension and refresh.

**"Pinata JWT not configured"**
→ Set `VITE_PINATA_JWT` in `frontend/.env` and `PINATA_JWT` in `backend/.env`.

**"Wrong network"**
→ Switch MetaMask to Hardhat Local (Chain ID 31337) or Sepolia (Chain ID 11155111).

**Transaction fails with "Duplicate sequence"**
→ The keccak256 hash of your sequence already exists on-chain. The same sequence cannot be registered twice.

**Frontend shows blank / no data**
→ Ensure the Hardhat node is running (`npm run node`) and the contract is deployed (`npm run deploy:local`).

---

## License

This project is built as a Final Year Project prototype for academic purposes only.
All gene sequences used are **synthetic and non-human** — for demonstration only.
