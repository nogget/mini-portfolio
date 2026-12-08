# PairPlay

A video-sharing dApp where creators register, upload videos stored on IPFS, and get tipped in ETH. A smart contract holds roles, moderation status, and tip balances.

- **Live demo:** https://nogget.github.io/mini-portfolio/demos/pairplay/
- **Course:** CSC 146, Spring 2026, Group 13 (team project)

This is a copy of our team's code. The original class repository is private to the course's GitHub organization, so I put a copy here so the code can be read without signing in.

## Who built what

This was a group project. I worked on the **front end** (`frontend/`): the wallet connection, creator registration, video upload, tipping, moderation status, and the browse/Explore views. The smart contract (`contracts/PairPlay.sol`), its tests, and the deploy scripts were shared team work. Nothing here came from an instructor-provided scaffold. `ignition/modules/Counter.ts` is left over from the Hardhat project template.

## How it works

```
 Browser (React + ethers.js)  --MetaMask-->  PairPlay.sol on a testnet
        |                                      roles, videos, tips
        +--upload file--> Pinata (IPFS) --CID--> stored with the video
```

- **Roles:** Viewer, Creator, Moderator, Admin. The deployer becomes Admin and can assign roles.
- **Videos:** start as `Pending`. A moderator approves or rejects them. Reported videos can be removed. The contract blocks duplicate uploads by hashing the IPFS hash into `contentExists`.
- **Tips:** can only go to `Approved` videos. Tips build up as a balance, and the creator pulls them out with `withdrawTips()`. The balance is set to zero *before* the transfer, so a re-entrant call can't withdraw twice.

## Deployed contracts

| Network | Address |
|---|---|
| Arbitrum Sepolia (chain 421614), used by the demo | `0x487D85196E5D1C079A20b1c36449EC27a3105530` |
| Ethereum Sepolia (chain 11155111) | `0xE16e1E62Df383679135F3242961B2B7136e3c469` |

## Run it

The front end (Node 18+):

```bash
cd frontend
npm install
npm run dev
```

Browsing and tipping need MetaMask on Arbitrum Sepolia. Uploading a *file* needs a Pinata key in `frontend/.env` as `VITE_PINATA_JWT=...`. Without one, you can still upload by pasting an existing IPFS hash. The public demo is built without a key, on purpose.

The contract tests (15 tests: deployment, registration, upload, moderation, tipping, reporting, roles):

```bash
npm install
npx hardhat test
```

`hardhat.config.ts` reads the testnet RPC URLs and the deploy key from environment variables, and Hardhat refuses to start if they're missing. That happens even for local tests. For local runs, copy `.env.example` to `.env`. Its values are placeholders and are never used for the in-memory test network.

## What I'd improve

- Let the test command run without testnet variables, by making the networks optional in the config.
- Read the contract through a public RPC so visitors without MetaMask can still see the videos.
- Move the Pinata upload behind a small server, so the key is never shipped to the browser.
