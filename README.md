# Concordium Trusted Agent (CipherHouse)

An accountable AI agent that wraps the live [CipherHouse x402 API](https://cipherhouse-x402-api.pages.dev) with a Concordium testnet CIS-8004 / ERC-8004 Agent Card, sponsored-fee x402 payments, and verifiable on-chain audit logs. Built for the [Concordium Trusted Agents Hackathon](https://www.encodeclub.com/programmes/concordium-trusted-agents-hackathon) (Encode Club x Concordium) using Concordium testnet only ($0 spend, free faucet CCD, mock identity provider only).

> **Status:** Work in progress (`v0.1.0` pre-release). Official hackathon submission deadline: **2026-12-09 23:59 UTC (2026-12-10 08:59 KST)**; CipherHouse target completion: **2026-12-09 18:00 KST**. See [docs/HACKATHON.md](./docs/HACKATHON.md) for full rules, judging criteria, and the delivery schedule.

## Why This End-to-End Flow

The [Concordium hackathon brief](https://www.concordium.com/article/concordium-trusted-agents-hackathon-encode-club) prioritizes **integration depth**, **real product usage**, and a **credible path to production** by taking an agent/API that already runs and making it accountable. CipherHouse already runs a live x402 market-intelligence and token-security API (`https://cipherhouse-x402-api.pages.dev`), so wrapping it with one tight accountability loop directly hits every core Concordium pillar:

1. **Verifiable Identity (CIS-8004 / ERC-8004):** Register the agent card on Concordium testnet (`<12802, 0>`) with a SHA-256 metadata anchor and verify its status through Concordium's hosted Agent Registry MCP server.
2. **Sponsored-Fee x402 Payments:** Pair x402 pay-per-call HTTP challenges with Concordium testnet sponsored settlement so client agents do not need to manage native gas tokens.
3. **Verifiable Audit Logs:** Emit hash-chained audit entries anchored to Concordium testnet transaction memos that anyone can inspect on [CCDExplorer Testnet](https://ccdexplorer.io/testnet) and [CCDScan Testnet](https://testnet.ccdscan.io/).

## Architecture

```text
+-----------------------------------+        +-----------------------------------------+
|  Calling AI Agent / MCP Client    |        |  Concordium Agent Registry MCP Server   |
|  (discovers card & checks badge)  |<------>|  agent-registry-mcp.concordium.com/mcp  |
+-----------------+-----------------+        |  CIS-8004 <12802,0>  |  CIS-8 <12801,0> |
                  |                          +--------------------+--------------------+
                  | 1. Discover card + SHA-256                    |
                  v                                               | 2. Verify badge &
+-----------------------------------+                             |    build_register
|  concordium-trusted-agent (this)  |<----------------------------+
|  - agent-card.json (ERC-8004)     |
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

## What Works in `v0.1.0`

- **ERC-8004 / CIS-8004 Agent Card** ([`agent-card.json`](./agent-card.json)) with validator and canonical SHA-256 hash computation (`npm run card:verify`).
- **Live Concordium Testnet Registry MCP Client** ([`src/concordium-mcp.mjs`](./src/concordium-mcp.mjs)) querying `network_status`, `contract_info`, `list_agents`, `agent_of`, `check_badge`, `verify_agent_card`, and `build_register` directly against `https://agent-registry-mcp.concordium.com/mcp` (`npm run status`).
- **Sign-Ready Testnet Registration Dry-Run** (`npm run register:dry-run`) generating the exact CIS-8004 `register` wire payload and schema-typed JSON against `<12802, 0>` without broadcasting or committing any keys.
- **Read-Only CipherHouse x402 Discovery Bridge** ([`src/x402-bridge.mjs`](./src/x402-bridge.mjs)) inspecting live endpoints from `https://cipherhouse-x402-api.pages.dev` (`npm run x402:discover`).
- **Hash-Chained Audit Log & Explorer Link Builder** ([`src/audit-log.mjs`](./src/audit-log.mjs)) producing deterministic `ch-audit:v1:<hash>` memos and CCDExplorer / CCDScan testnet URLs (`npm run audit:demo`).

## How to Run

Requires **Node.js 20+** (zero external npm dependencies).

```bash
git clone https://github.com/cipherhouse-hq/concordium-trusted-agent.git
cd concordium-trusted-agent

# 1. Check live Concordium testnet status & CIS-8004 contract info via MCP
npm run status

# 2. Validate agent-card.json and compute its on-chain SHA-256 anchor
npm run card:verify

# 3. Build a sign-ready CIS-8004 register payload on testnet (dry run, no keys needed)
npm run register:dry-run

# 4. Discover live CipherHouse x402 API endpoints
npm run x402:discover

# 5. Generate and verify a hash-chained audit log sample
npm run audit:demo

# 6. Run the smoke test suite (local + live testnet MCP check)
npm test
```

> **Key Hygiene:** Never commit `.env`, wallet exports (`*.export`), or private keys. All local key paths are ignored in [`.gitignore`](./.gitignore); see [`.env.example`](./.env.example) for local environment variable names.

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
