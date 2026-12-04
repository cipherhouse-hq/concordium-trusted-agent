# Concordium Trusted Agent (CipherHouse)

An accountable AI agent that wraps the live [CipherHouse x402 API](https://cipherhouse-x402-api.pages.dev) with a Concordium testnet CIS-8004 / ERC-8004 Agent Card, a Verified-by-Concordium badge, Protocol 10 sponsored-fee x402 payments (0 CCD client gas), and verifiable on-chain audit memos. Built for the [Concordium Trusted Agents Hackathon](https://www.encodeclub.com/programmes/concordium-trusted-agents-hackathon) (Encode Club x Concordium) using Concordium testnet only ($0 spend, free faucet CCD, mock identity provider only).

- **Live Interactive Demo ($0 Cloudflare Pages):** https://cipherhouse-concordium-agent.pages.dev
- **Demo Video (1:06, 1280x720 MP4, local captures only):** [docs/demo.mp4](./docs/demo.mp4) · Captions: [docs/demo.srt](./docs/demo.srt) · Metadata: [docs/metadata.md](./docs/metadata.md)
- **Mainnet Go-Live Plan:** [docs/MAINNET.md](./docs/MAINNET.md)
- **Live Verified-by-Concordium Badge (`badge_valid: true`, 15/15):** https://agent-registry-mcp.concordium.com/v1/badge-check/JyP9XUPBKKFFfuT9d642p

> **Status:** **`v1.0.0` released** — full end-to-end flow live on Concordium testnet ahead of the **2026-12-09 23:59 UTC (2026-12-10 08:59 KST)** hackathon deadline. See [docs/HACKATHON.md](./docs/HACKATHON.md) for rules and judging criteria.

## Live Concordium Testnet Evidence (`v1.0.0`)

- **Sponsor / Facilitator & Agent Owner Account (Mock IDP):** `478a1QXRis8i7J7uSV9TPjMPM47oUGgPC6bw5GPCRJf4DWwS1P`
- **Calling AI Agent Client Account (Mock IDP, `credNumber: 1`):** `3SHb8NoTkQgji3jTcw3dkH7vvY48pQ4PATENdLHw3ukVerXDWf`
- **CIS-8004 Agent Registry Contract:** `<12802, 0>` (`ccd:4221332d34e1694168c2a0c0b3fd0f27:12802.0`)
- **Minted Agent Token ID:** `1726` | **Canonical Badge Address (CIS-2):** `JyP9XUPBKKFFfuT9d642p`
- **Live Badge Verification Endpoint:** https://agent-registry-mcp.concordium.com/v1/badge-check/JyP9XUPBKKFFfuT9d642p

| Step | Tx Hash | CCDExplorer Testnet | CCDScan Testnet |
|---|---|---|---|
| 1. Mock-ID Sponsor Account Creation | `dc61dbd739d6950c...54d826fd` | [View on CCDExplorer](https://ccdexplorer.io/testnet/transaction/dc61dbd739d6950cc83a5266082bfc69da3f3894fb6e266250d767df54d826fd) | [View on CCDScan](https://testnet.ccdscan.io/?dcount=1&dentity=transaction&dhash=dc61dbd739d6950cc83a5266082bfc69da3f3894fb6e266250d767df54d826fd) |
| 2. Free Testnet Faucet Drop (20,000 CCD) | `f0ed7e55b90235a6...01e46d53` | [View on CCDExplorer](https://ccdexplorer.io/testnet/transaction/f0ed7e55b90235a63d6c44236e0f3c8689c949a18c3b4c52c4780f8401e46d53) | [View on CCDScan](https://testnet.ccdscan.io/?dcount=1&dentity=transaction&dhash=f0ed7e55b90235a63d6c44236e0f3c8689c949a18c3b4c52c4780f8401e46d53) |
| 3. CIS-8004 `register` (Mint Agent `#1726`) | `b46c73455dce4105...ad6ee5e7` | [View on CCDExplorer](https://ccdexplorer.io/testnet/transaction/b46c73455dce4105f35e79105df8b890a8acfc6358f20e336f8749aadd6ee5e7) | [View on CCDScan](https://testnet.ccdscan.io/?dcount=1&dentity=transaction&dhash=b46c73455dce4105f35e79105df8b890a8acfc6358f20e336f8749aadd6ee5e7) |
| 4. CIS-8004 `setAgentURI` (Pin Verified-by-Concordium Badge) | `3bbf223914e75fc2...6fec4794` | [View on CCDExplorer](https://ccdexplorer.io/testnet/transaction/3bbf223914e75fc2535eeb9f297c32fa3052626105cc33398a2dab2e6fec4794) | [View on CCDScan](https://testnet.ccdscan.io/?dcount=1&dentity=transaction&dhash=3bbf223914e75fc2535eeb9f297c32fa3052626105cc33398a2dab2e6fec4794) |
| 5. Mock-ID Client Agent Account (`credNumber: 1`) | `dabbae0b739a3386...addab258` | [View on CCDExplorer](https://ccdexplorer.io/testnet/transaction/dabbae0b739a3386be7f1fcdcd27c888bad3cb08b03fb8b70965e579addab258) | [View on CCDScan](https://testnet.ccdscan.io/?dcount=1&dentity=transaction&dhash=dabbae0b739a3386be7f1fcdcd27c888bad3cb08b03fb8b70965e579addab258) |
| 6. **Protocol 10 Sponsored x402 Payment** (`0.1 CCD`, **0 CCD client gas**, memo `ch-audit:v1:03e016f2...`) | `e83fa1c56be7115b...99faf0f6` | [View on CCDExplorer](https://ccdexplorer.io/testnet/transaction/e83fa1c56be7115bfb2c07d04484255599603698192d33f2d08a7b6199faf0f6) | [View on CCDScan](https://testnet.ccdscan.io/?dcount=1&dentity=transaction&dhash=e83fa1c56be7115bfb2c07d04484255599603698192d33f2d08a7b6199faf0f6) |
| 7. **On-Chain Audit Log (`RegisterData`)** (memo `ch-audit:v1:b37fe18b...`) | `34213856a250ab88...20d9dc46` | [View on CCDExplorer](https://ccdexplorer.io/testnet/transaction/34213856a250ab88707b2d001d5fd6f7efc545d5733634d3eeac682520d9dc46) | [View on CCDScan](https://testnet.ccdscan.io/?dcount=1&dentity=transaction&dhash=34213856a250ab88707b2d001d5fd6f7efc545d5733634d3eeac682520d9dc46) |

## Why This End-to-End Flow

The [Concordium hackathon brief](https://www.concordium.com/article/concordium-trusted-agents-hackathon-encode-club) prioritizes **integration depth**, **real product usage**, and a **credible path to production** by taking an agent/API that already runs and making it accountable. CipherHouse already runs a live x402 market-intelligence and token-security API (`https://cipherhouse-x402-api.pages.dev`), so wrapping it with one tight accountability loop directly hits every core Concordium pillar:

1. **Verifiable Identity (CIS-8004 / ERC-8004 + Verified-by-Concordium Badge):** Registered on Concordium testnet (`<12802, 0>`, token `#1726`, badge `JyP9XUPBKKFFfuT9d642p`) with a SHA-256 metadata anchor verified through Concordium's hosted Agent Registry MCP server.
2. **Sponsored-Fee x402 Payments (live on testnet):** The resource server answers HTTP `402` with a Concordium payment requirement, and our facilitator co-signs the client's `TransferWithMemo` as Protocol 10 sponsor, so the calling agent pays 0 CCD in gas ([payment tx](https://ccdexplorer.io/testnet/transaction/e83fa1c56be7115bfb2c07d04484255599603698192d33f2d08a7b6199faf0f6)).
3. **Verifiable Audit Logs (live on testnet):** Each paid call adds a hash-chained audit entry whose hash is anchored in the payment memo and in a separate `RegisterData` transaction (`ch-audit:v1:<hash>`), inspectable on [CCDExplorer Testnet](https://ccdexplorer.io/testnet) and [CCDScan Testnet](https://testnet.ccdscan.io/) ([audit tx](https://ccdexplorer.io/testnet/transaction/34213856a250ab88707b2d001d5fd6f7efc545d5733634d3eeac682520d9dc46)).

## Architecture

```text
+-----------------------------------+        +-----------------------------------------+
|  Calling AI Agent / MCP Client    |        |  Concordium Agent Registry MCP Server   |
|  (discovers card & checks badge)  |<------>|  agent-registry-mcp.concordium.com/mcp  |
+-----------------+-----------------+        |  CIS-8004 <12802,0>  |  CIS-8 <12801,0> |
                  |                          |  Agent #1726 / JyP9XUPBKKFFfuT9d642p    |
                  | 1. Discover card + SHA-256 +------------------+--------------------+
                  v                                               | 2. Verify badge &
+-----------------------------------+                             |    on-chain hash
|  concordium-trusted-agent (this)  |<----------------------------+
|  - agent-card.json (ERC-8004+A2A) |
|  - src/concordium-mcp.mjs         |        +-----------------------------------------+
|  - src/x402-bridge.mjs            |------->|  Live CipherHouse x402 API (read-only)  |
|  - src/audit-log.mjs              |        |  https://cipherhouse-x402-api.pages.dev |
+-----------------+-----------------+        +-----------------------------------------+
                  |
                  | 3. Sponsored x402 testnet payment + audit memo (ch-audit:v1:<hash>)
                  v
+--------------------------------------------------------------------------------------+
|  Concordium Testnet (grpc.testnet.concordium.com:20000)                              |
|  Inspectable on https://ccdexplorer.io/testnet and https://testnet.ccdscan.io/       |
+--------------------------------------------------------------------------------------+
```

## What Works in `v1.0.0`

- **Public Live Testnet Demo** at https://cipherhouse-concordium-agent.pages.dev (static console + Cloudflare Pages Function `/api/badge`, `/api/x402-challenge`, `/api/tx`, `/api/cipherhouse-data`; verified on desktop 1280px and 390px phone views: [desktop](./docs/screenshots/desktop-1280.png), [mobile](./docs/screenshots/mobile-390.png), [CCDExplorer](./docs/screenshots/ccdexplorer-settlement.png)).
- **Live Registered CIS-8004 Agent `#1726`** on Concordium testnet (`<12802, 0>`) owned by our mock-identity testnet account (`478a1QXRis8i7J7uSV9TPjMPM47oUGgPC6bw5GPCRJf4DWwS1P`, funded with free faucet CCD).
- **Verified-by-Concordium A2A Badge** (`JyP9XUPBKKFFfuT9d642p`) embedded in [`agent-card.json`](./agent-card.json), pinned on-chain via `CIS-8004.setAgentURI`, and verified live via `npm run badge:check` (`badge_valid: true`, 15/15 checks).
- **Protocol 10 Sponsored-Fee x402 Resource Server & Facilitator** ([`src/concordium-x402.mjs`](./src/concordium-x402.mjs), [`src/resource-server.mjs`](./src/resource-server.mjs)) wrapping the live CipherHouse x402 API (read-only) with HTTP `402 Payment Required` challenges and Protocol 10 `AccountTransactionV1` sponsor co-signing (**0 CCD gas paid by the client agent**).
- **Verifiable On-Chain Audit Memos** (`ch-audit:v1:<hash>`) anchored both inside the sponsored `TransferWithMemo` payment and as a dedicated `RegisterData` transaction on Concordium testnet, inspectable on CCDExplorer and CCDScan.
- **Full Automated Test Suite** (`npm test` — 8/8 passing against local x402 HTTP flow + live Concordium testnet registry, badge, sponsored payment tx, and `RegisterData` audit tx).

## How to Run

Requires **Node.js 20+**.

```bash
git clone https://github.com/cipherhouse-hq/concordium-trusted-agent.git
cd concordium-trusted-agent
npm install

# 1. Check live Concordium testnet status & our registered agent #1726
npm run status

# 2. Validate local agent-card.json and compute its SHA-256 anchor
npm run card:verify

# 3. Verify the live Verified-by-Concordium badge on testnet (JyP9XUPBKKFFfuT9d642p)
npm run badge:check

# 4. Build a sign-ready CIS-8004 register payload on testnet (dry run, no keys needed)
npm run register:dry-run

# 5. Discover live CipherHouse x402 API endpoints
npm run x402:discover

# 6. Generate and verify a hash-chained audit log sample
npm run audit:demo

# 7. Run the full test suite (local + live testnet registry & badge checks)
npm test
```

> **Key Hygiene:** Never commit `.env`, wallet exports (`*.export`), or private keys. All local key paths (`secrets/`, `wallets/`, `*.key`, `*.export`) are ignored in [`.gitignore`](./.gitignore); see [`.env.example`](./.env.example) for local environment variable names.

## Hackathon & Ecosystem Links

- Hackathon Programme Page (Encode Club): https://www.encodeclub.com/programmes/concordium-trusted-agents-hackathon
- Hackathon Announcement (Concordium): https://www.concordium.com/article/concordium-trusted-agents-hackathon-encode-club
- Concordium Developer Docs: https://docs.concordium.com/
- Concordium Agent Registry: https://agent-registry.concordium.com/
- CCDExplorer Testnet: https://ccdexplorer.io/testnet
- Detailed Rules, Criteria & Roadmap: [docs/HACKATHON.md](./docs/HACKATHON.md)

## License & Contact

- **License:** [MIT](./LICENSE)
- **Project Home:** https://cipherhouse-hq.github.io/
- **Public Contact:** cipherhouse@ratingplay.cc
