# Concordium Trusted Agent (CipherHouse)

An accountable AI agent that wraps the live [CipherHouse x402 API](https://cipherhouse-x402-api.pages.dev) with a Concordium testnet CIS-8004 / ERC-8004 Agent Card, a Verified-by-Concordium badge, sponsored-fee x402 payments, and verifiable on-chain audit logs. Built for the [Concordium Trusted Agents Hackathon](https://www.encodeclub.com/programmes/concordium-trusted-agents-hackathon) (Encode Club x Concordium) using Concordium testnet only ($0 spend, free faucet CCD, mock identity provider only).

> **Status:** Work in progress (`v0.2.0` pre-release — **live on Concordium testnet**, CIS-8004 token `#1726` / badge `JyP9XUPBKKFFfuT9d642p`). Official hackathon submission deadline: **2026-12-09 23:59 UTC (2026-12-10 08:59 KST)**; CipherHouse target completion: **2026-12-09 18:00 KST**. See [docs/HACKATHON.md](./docs/HACKATHON.md) for full rules, judging criteria, and the delivery schedule.

## Live Concordium Testnet Evidence (`v0.2.0`)

- **Testnet Account (Mock Identity Provider — Test IDP Personal):** `478a1QXRis8i7J7uSV9TPjMPM47oUGgPC6bw5GPCRJf4DWwS1P`
- **CIS-8004 Agent Registry Contract:** `<12802, 0>` (`ccd:4221332d34e1694168c2a0c0b3fd0f27:12802.0`)
- **Minted Agent Token ID:** `1726`
- **Canonical Badge Token Address (CIS-2):** `JyP9XUPBKKFFfuT9d642p`
- **Live Badge Verification Endpoint:** https://agent-registry-mcp.concordium.com/v1/badge-check/JyP9XUPBKKFFfuT9d642p

| Step | Tx Hash | CCDExplorer Testnet | CCDScan Testnet |
|---|---|---|---|
| 1. Mock-ID Testnet Account Creation | `dc61dbd739d6950c...54d826fd` | [View on CCDExplorer](https://ccdexplorer.io/testnet/transaction/dc61dbd739d6950cc83a5266082bfc69da3f3894fb6e266250d767df54d826fd) | [View on CCDScan](https://testnet.ccdscan.io/?dcount=1&dentity=transaction&dhash=dc61dbd739d6950cc83a5266082bfc69da3f3894fb6e266250d767df54d826fd) |
| 2. Free Testnet Faucet Drop (20,000 CCD) | `f0ed7e55b90235a6...01e46d53` | [View on CCDExplorer](https://ccdexplorer.io/testnet/transaction/f0ed7e55b90235a63d6c44236e0f3c8689c949a18c3b4c52c4780f8401e46d53) | [View on CCDScan](https://testnet.ccdscan.io/?dcount=1&dentity=transaction&dhash=f0ed7e55b90235a63d6c44236e0f3c8689c949a18c3b4c52c4780f8401e46d53) |
| 3. CIS-8004 `register` (Mint Agent `#1726`) | `b46c73455dce4105...ad6ee5e7` | [View on CCDExplorer](https://ccdexplorer.io/testnet/transaction/b46c73455dce4105f35e79105df8b890a8acfc6358f20e336f8749aadd6ee5e7) | [View on CCDScan](https://testnet.ccdscan.io/?dcount=1&dentity=transaction&dhash=b46c73455dce4105f35e79105df8b890a8acfc6358f20e336f8749aadd6ee5e7) |
| 4. CIS-8004 `setAgentURI` (Pin Verified-by-Concordium Badge, immutable SHA) | `3bbf223914e75fc2...6fec4794` | [View on CCDExplorer](https://ccdexplorer.io/testnet/transaction/3bbf223914e75fc2535eeb9f297c32fa3052626105cc33398a2dab2e6fec4794) | [View on CCDScan](https://testnet.ccdscan.io/?dcount=1&dentity=transaction&dhash=3bbf223914e75fc2535eeb9f297c32fa3052626105cc33398a2dab2e6fec4794) |

## Why This End-to-End Flow

The [Concordium hackathon brief](https://www.concordium.com/article/concordium-trusted-agents-hackathon-encode-club) prioritizes **integration depth**, **real product usage**, and a **credible path to production** by taking an agent/API that already runs and making it accountable. CipherHouse already runs a live x402 market-intelligence and token-security API (`https://cipherhouse-x402-api.pages.dev`), so wrapping it with one tight accountability loop directly hits every core Concordium pillar:

1. **Verifiable Identity (CIS-8004 / ERC-8004 + Verified-by-Concordium Badge):** Registered on Concordium testnet (`<12802, 0>`, token `#1726`, badge `JyP9XUPBKKFFfuT9d642p`) with a SHA-256 metadata anchor verified through Concordium's hosted Agent Registry MCP server.
2. **Sponsored-Fee x402 Payments (`v0.3.0` next):** Pair x402 pay-per-call HTTP challenges with Concordium testnet sponsored settlement so client agents do not need to manage native gas tokens.
3. **Verifiable Audit Logs (`v0.3.0` next):** Emit hash-chained audit entries anchored to Concordium testnet transaction memos inspectable on [CCDExplorer Testnet](https://ccdexplorer.io/testnet) and [CCDScan Testnet](https://testnet.ccdscan.io/).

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

## What Works in `v0.2.0`

- **Live Registered CIS-8004 Agent `#1726`** on Concordium testnet (`<12802, 0>`) owned by our mock-identity testnet account (`478a1QXRis8i7J7uSV9TPjMPM47oUGgPC6bw5GPCRJf4DWwS1P`, funded with free faucet CCD).
- **Verified-by-Concordium A2A Badge** (`JyP9XUPBKKFFfuT9d642p`) embedded in [`agent-card.json`](./agent-card.json), pinned on-chain via `CIS-8004.setAgentURI`, and verified live via `npm run badge:check` and `npm test`.
- **Live Concordium Testnet Registry MCP Client** ([`src/concordium-mcp.mjs`](./src/concordium-mcp.mjs)) querying `network_status`, `contract_info`, `agent_of`, `agent_history`, `check_badge`, `verify_agent_card`, `build_register`, and `build_set_agent_uri`.
- **Read-Only CipherHouse x402 Discovery Bridge** ([`src/x402-bridge.mjs`](./src/x402-bridge.mjs)) inspecting live endpoints from `https://cipherhouse-x402-api.pages.dev`.
- **Hash-Chained Audit Log & Explorer Link Builder** ([`src/audit-log.mjs`](./src/audit-log.mjs)) producing deterministic `ch-audit:v1:<hash>` memos and CCDExplorer / CCDScan testnet URLs.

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
