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

## Live Testnet Transactions (`v0.3.0`)

- **Sponsor / Agent Owner Account (Mock IDP):** `478a1QXRis8i7J7uSV9TPjMPM47oUGgPC6bw5GPCRJf4DWwS1P` (Concordium Test IDP Personal, zero real KYC)
- **Client AI Agent Account (Mock IDP, `credNumber: 1`):** `3SHb8NoTkQgji3jTcw3dkH7vvY48pQ4PATENdLHw3ukVerXDWf`
- **Minted CIS-8004 Agent:** Token `#1726` on `<12802, 0>`, canonical CIS-2 badge `JyP9XUPBKKFFfuT9d642p`
- **Live Badge Check:** https://agent-registry-mcp.concordium.com/v1/badge-check/JyP9XUPBKKFFfuT9d642p
- **Transactions:**
  1. Sponsor account creation: `dc61dbd739d6950cc83a5266082bfc69da3f3894fb6e266250d767df54d826fd` — [CCDExplorer](https://ccdexplorer.io/testnet/transaction/dc61dbd739d6950cc83a5266082bfc69da3f3894fb6e266250d767df54d826fd) | [CCDScan](https://testnet.ccdscan.io/?dcount=1&dentity=transaction&dhash=dc61dbd739d6950cc83a5266082bfc69da3f3894fb6e266250d767df54d826fd)
  2. Free faucet CCD (20,000 CCD): `f0ed7e55b90235a63d6c44236e0f3c8689c949a18c3b4c52c4780f8401e46d53` — [CCDExplorer](https://ccdexplorer.io/testnet/transaction/f0ed7e55b90235a63d6c44236e0f3c8689c949a18c3b4c52c4780f8401e46d53) | [CCDScan](https://testnet.ccdscan.io/?dcount=1&dentity=transaction&dhash=f0ed7e55b90235a63d6c44236e0f3c8689c949a18c3b4c52c4780f8401e46d53)
  3. CIS-8004 `register` (mint `#1726`): `b46c73455dce4105f35e79105df8b890a8acfc6358f20e336f8749aadd6ee5e7` — [CCDExplorer](https://ccdexplorer.io/testnet/transaction/b46c73455dce4105f35e79105df8b890a8acfc6358f20e336f8749aadd6ee5e7) | [CCDScan](https://testnet.ccdscan.io/?dcount=1&dentity=transaction&dhash=b46c73455dce4105f35e79105df8b890a8acfc6358f20e336f8749aadd6ee5e7)
  4. CIS-8004 `setAgentURI` (pin A2A badge, immutable commit SHA): `3bbf223914e75fc2535eeb9f297c32fa3052626105cc33398a2dab2e6fec4794` — [CCDExplorer](https://ccdexplorer.io/testnet/transaction/3bbf223914e75fc2535eeb9f297c32fa3052626105cc33398a2dab2e6fec4794) | [CCDScan](https://testnet.ccdscan.io/?dcount=1&dentity=transaction&dhash=3bbf223914e75fc2535eeb9f297c32fa3052626105cc33398a2dab2e6fec4794)
  5. Client AI Agent account creation (`credNumber: 1`): `dabbae0b739a3386be7f1fcdcd27c888bad3cb08b03fb8b70965e579addab258` — [CCDExplorer](https://ccdexplorer.io/testnet/transaction/dabbae0b739a3386be7f1fcdcd27c888bad3cb08b03fb8b70965e579addab258) | [CCDScan](https://testnet.ccdscan.io/?dcount=1&dentity=transaction&dhash=dabbae0b739a3386be7f1fcdcd27c888bad3cb08b03fb8b70965e579addab258)
  6. Protocol 10 Sponsored x402 Payment (`0.1 CCD`, **0 CCD client gas**, memo `ch-audit:v1:03e016f2462bd17c6cda55ad614a132b`): `e83fa1c56be7115bfb2c07d04484255599603698192d33f2d08a7b6199faf0f6` — [CCDExplorer](https://ccdexplorer.io/testnet/transaction/e83fa1c56be7115bfb2c07d04484255599603698192d33f2d08a7b6199faf0f6) | [CCDScan](https://testnet.ccdscan.io/?dcount=1&dentity=transaction&dhash=e83fa1c56be7115bfb2c07d04484255599603698192d33f2d08a7b6199faf0f6)
  7. Verifiable On-Chain Audit Log (`RegisterData`, memo `ch-audit:v1:b37fe18bf64012038b280e7ee12b06c2`): `34213856a250ab88707b2d001d5fd6f7efc545d5733634d3eeac682520d9dc46` — [CCDExplorer](https://ccdexplorer.io/testnet/transaction/34213856a250ab88707b2d001d5fd6f7efc545d5733634d3eeac682520d9dc46) | [CCDScan](https://testnet.ccdscan.io/?dcount=1&dentity=transaction&dhash=34213856a250ab88707b2d001d5fd6f7efc545d5733634d3eeac682520d9dc46)

## Delivery Plan to 2026-12-09 18:00 KST

| Target Date (KST) | Milestone | Status |
|---|---|---|
| **2026-12-04 (v0.1.0)** | Public repo, `docs/HACKATHON.md`, ERC-8004/CIS-8004 `agent-card.json`, live Concordium testnet MCP client, `build_register` dry-run, x402 discovery bridge, hash-chained audit log builder, smoke tests, `v0.1.0` prerelease | **Done (v0.1.0)** |
| **2026-12-04 (v0.2.0)** | Created local mock-ID testnet account (`478a1QXR...`), claimed 20,000 free faucet CCD, minted CIS-8004 agent `#1726` on `<12802, 0>`, pinned A2A Verified-by-Concordium badge (`JyP9XUPBKKFFfuT9d642p`) via `setAgentURI`, verified via `check_badge` & `verify_agent_card` | **Done (v0.2.0)** |
| **2026-12-04 (v0.3.0)** | Built local Concordium x402 resource server + Protocol 10 sponsor facilitator wrapping live CipherHouse x402 API, settled real sponsored x402 testnet payment (`0 CCD` client gas), broadcast verifiable `RegisterData` `ch-audit:v1` audit log tx, 8/8 tests passing | **Done (v0.3.0)** |
| **2026-12-04 (v1.0.0)** | Deployed public live demo (`https://cipherhouse-concordium-agent.pages.dev`) + Pages Function, rendered 1:06 local-capture demo video (`docs/demo.mp4` + `docs/demo.srt` + `docs/metadata.md`), wrote `docs/MAINNET.md`, captured desktop & 390px mobile screenshots, cut `v1.0.0` release | **Done (v1.0.0)** |
