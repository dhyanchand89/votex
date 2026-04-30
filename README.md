# VoteChain X

Tagline: Securing Democracy Through Blockchain

VoteChain X is a full-stack decentralized voting system that demonstrates confidentiality, integrity, authenticity, and transparency using AES-256, SHA-3, ECDSA, and smart contracts.

## Features

- MetaMask wallet authentication (Sepolia)
- AES-256 encrypted ballots stored on-chain
- SHA-3 (Keccak-256) integrity hash
- ECDSA signature verification
- Admin and voter dashboards
- Cyber attack simulation page
- Results analytics + PDF export

## How It Works

1. Voter registers and connects MetaMask.
2. Admin whitelists voter wallet on-chain.
3. Voter selects a candidate in the frontend.
4. The vote is AES-256 encrypted client-side and hashed with SHA-3.
5. The voter signs the hash with ECDSA (wallet signature).
6. The encrypted vote, hash, and signature are submitted to the smart contract.
7. Backend stores metadata in MongoDB and enforces admin-only flows.
8. Admin decrypts final vote set for tallying and results are displayed.

## Folder Structure

```
votechain-x/
  smart_contract/
  backend/
  frontend/
  docs/
```

## Prerequisites

- Node.js 18+
- MongoDB (local or cloud)
- MetaMask installed

## Quick Start (Local)

1. Start a local Hardhat node.
2. Deploy the contract to localhost.
3. Set contract address + RPC URL in backend/frontend env files.
4. Run backend and frontend servers.

## Phase 1: Smart Contract

1. Configure environment if needed
2. Install dependencies

```bash
cd smart_contract
npm install
npm test
```

### Localhost Blockchain

```bash
cd smart_contract
npx hardhat node
```

In a new terminal:

```bash
cd smart_contract
npx hardhat run scripts/deploy.js --network localhost
```

## Phase 2: Backend

1. Copy environment variables

```bash
cd backend
cp .env.example .env
```

2. Update `MONGO_URI`, `JWT_SECRET`, `AES_MASTER_KEY`, `RPC_URL`, `CONTRACT_ADDRESS`, `ADMIN_PRIVATE_KEY`

3. Install and run

```bash
npm install
npm run dev
```

API base: `http://localhost:4000/api`

## Phase 3: Frontend

1. Copy environment variables

```bash
cd frontend
cp .env.example .env
```

2. Update `VITE_API_BASE_URL`, `VITE_CONTRACT_ADDRESS`, `VITE_RPC_URL`

3. Install and run

```bash
npm install
npm run dev
```

## Localhost Quick Start

1. Start Hardhat local node
2. Deploy contract to localhost
3. Update backend/frontend `.env` with contract address
4. Start backend and frontend servers

Default ports:

- Backend: http://localhost:4000
- Frontend: http://localhost:5173
- Hardhat RPC: http://127.0.0.1:8545

Open: `http://localhost:5173`

## MetaMask Setup

- Add Sepolia testnet
- Fund wallet from Sepolia faucet
- Ensure contract address is deployed and set in `.env`

## Database Setup

- Local MongoDB: `mongodb://localhost:27017/votechain_x`
- Cloud: Use MongoDB Atlas

## Testing

- Smart contract unit tests: `smart_contract/npm test`
- Duplicate vote prevention, invalid wallet, admin-only tests included

## Security Notes

- Votes are AES-256 encrypted off-chain
- Hash is generated with SHA-3
- ECDSA signatures ensure wallet authenticity
- Only admin can decrypt final vote set

## Deployment Guide (High-level)

1. Deploy smart contract to Sepolia
2. Set contract address in backend and frontend
3. Host backend (Render, Railway, or VPS)
4. Host frontend (Netlify or Vercel)

## Docs

- Architecture diagram in docs/architecture.md
- Presentation outline in docs/presentation-outline.md
- Viva questions in docs/viva-questions.md

## Demo Flow

1. Register voter
2. Admin registers voter wallet on-chain
3. Login and verify
4. Encrypt vote, sign hash, submit to smart contract
5. Admin decrypts and records aggregated results
6. Results displayed transparently

## Run Commands (Recap)

Smart contract (local node + deploy):

```bash
cd smart_contract
npx hardhat node
```

In a new terminal:

```bash
cd smart_contract
npx hardhat run scripts/deploy.js --network localhost
```

Backend:

```bash
cd backend
npm install
npm run dev
```

Frontend:

```bash
cd frontend
npm install
npm run dev
```
