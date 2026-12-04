# Concordium Trusted Agents Hackathon — Rules, Criteria & Build Plan

## Official Publisher Sources

- Encode Club Programme Page: https://www.encodeclub.com/programmes/concordium-trusted-agents-hackathon
- Concordium Launch Announcement: https://www.concordium.com/article/concordium-trusted-agents-hackathon-encode-club
- Concordium Developer Documentation: https://docs.concordium.com/
- Concordium Agent Registry Portal: https://agent-registry.concordium.com/
- Concordium Testnet Explorers:
  - CCDExplorer Testnet: https://ccdexplorer.io/testnet
  - CCDScan Testnet: https://testnet.ccdscan.io/

## Schedule & Deadlines

- **Programme Window:** November 2, 2026 – December 11, 2026 (6 weeks online; free to enter)
- **Build Window:** November 19, 2026 – December 9, 2026 (Concordium testnet, free test CCD)
- **Official Submission Deadline:** December 9, 2026, 23:59 UTC (December 10, 2026, 08:59 KST)
- **Judging Window:** December 10 – December 11, 2026 (Encode Club & Concordium)
- **CipherHouse Internal Target:** December 9, 2026, 18:00 KST (15-hour buffer before official close)

## Core Requirements

1. **Testnet Deployment:** Runs on Concordium testnet using free test CCD (no mainnet spend, no real KYC required; mock identity provider only).
2. **Meaningful Concordium Integration:** Must make meaningful use of at least one Concordium component:
   - **Verified by Concordium badge** (zero-knowledge proof that a verified human stands behind the agent without revealing personal data).
   - **Agent Registry (CIS-8004 / ERC-8004)** entry linked to the agent's existing address with an ERC-8004 Agent Card anchored by SHA-256 hash.
   - **x402 payments** between agents with Concordium sponsored transaction fees (users/agents do not need to manage native gas).
   - **Hosted MCP Server / A2A integration** (`https://agent-registry-mcp.concordium.com/mcp`) and verifiable audit trails (EU AI Act record-keeping alignment).
3. **Deliverables for Final Submission:**
   - Public GitHub repository with clear setup instructions and working code.
   - Short demo video (under 3 minutes) showing the end-to-end flow and on-chain verification.
   - Credible path from testnet prototype to mainnet/production usage.

## Judging Criteria

- **Integration Depth:** How deeply and cleanly the project uses Concordium's identity, Agent Registry (CIS-8004 / CIS-8), x402 sponsored payments, and verifiable audit trails.
- **Credible Path to Production:** Concrete architecture and migration plan from testnet to real-world mainnet operation.
- **Real Usage Over Vanity Metrics:** Practical, functional product utility rather than pitch-only concepts or synthetic transaction volume.
- **Grant Eligibility:** Strong hackathon entries may pitch for Concordium's 75M CCD grants programme, subject to programme terms.

## Chosen End-to-End Flow (Why This Scope)

Concordium's announcement highlights bringing an **existing live agent/API** and making it accountable. CipherHouse already operates a live x402 pay-per-call market-intelligence API (`https://cipherhouse-x402-api.pages.dev`). Instead of building a toy bot, we wrap our real x402 API with one complete, high-signal Concordium accountability loop:

1. **Identity & Discovery (CIS-8004 / ERC-8004):** Publish `agent-card.json`, hash it with SHA-256, register the agent NFT on Concordium testnet (`<12802, 0>`), and verify its badge via Concordium's hosted MCP server.
2. **Sponsored x402 Payment on Testnet:** Negotiate an HTTP 402 payment challenge and settle on Concordium testnet with sponsored fees.
3. **Verifiable On-Chain Audit Log:** Emit a deterministic, hash-chained audit record (agent token ID, request digest, payment tx hash, timestamp) anchored on Concordium testnet and inspectable on CCDExplorer (`https://ccdexplorer.io/testnet`).

## Delivery Plan to 2026-12-09 18:00 KST

| Target Date (KST) | Milestone | Status |
|---|---|---|
| **2026-12-04 (v0.1.0)** | Public repo, `docs/HACKATHON.md`, ERC-8004/CIS-8004 `agent-card.json`, live Concordium testnet MCP client, `build_register` dry-run, x402 discovery bridge, hash-chained audit log builder, smoke tests, `v0.1.0` prerelease | **Done (v0.1.0)** |
| **2026-12-05 – 2026-12-06 (v0.2.0)** | Create local testnet wallet (mock ID provider, free faucet CCD), mint CIS-8004 agent NFT on `<12802, 0>`, bind SHA-256 card hash, verify via `check_badge` & `verify_agent_card` | Next |
| **2026-12-07 – 2026-12-08 (v0.3.0)** | End-to-end x402 Concordium testnet sponsored-fee payment + on-chain audit memo tx verifiable on CCDExplorer testnet | Planned |
| **2026-12-09 18:00 KST (v1.0.0)** | Live demo script, CCDExplorer testnet links in README, <3-minute walkthrough video, mainnet production plan, final submission readiness | Planned |
