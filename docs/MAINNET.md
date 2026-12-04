# Mainnet Go-Live Plan

This document outlines the concrete, honest migration path from our Concordium testnet deployment (`v1.0.0`) to production on Concordium mainnet.

## What Already Runs in Production vs. Testnet Today

- **Live in Production (unchanged):** CipherHouse x402 API at `https://cipherhouse-x402-api.pages.dev` (currently settling USDC on Base).
- **Live on Concordium Testnet (`v1.0.0`):**
  - CIS-8004 Agent Registry registration (`#1726` on `<12802, 0>`) with a Verified-by-Concordium badge (`JyP9XUPBKKFFfuT9d642p`, 15/15 checks passing).
  - Protocol 10 sponsored-fee x402 settlement (`AccountTransactionV1`, 0 CCD client gas) and `RegisterData` on-chain audit memos (`ch-audit:v1:<hash>`).
  - Mock Identity Provider (Concordium Test IDP Personal) and free testnet faucet CCD.

## 4-Step Migration to Concordium Mainnet

### 1. Real Identity Verification & Mainnet CIS-8004 Registration
- Complete one-time operator identity verification with a Concordium mainnet Identity Provider (no user PII is ever stored by CipherHouse).
- Register the CipherHouse agent on the mainnet CIS-8004 contract (`<10082, 0>`) and bind our existing Base x402 payout address via the mainnet CIS-8 External Key Registry (`<10081, 0>`).
- Pin the mainnet `agent-card.json` at an immutable release tag / content hash and verify `badge_valid: true` via `https://agent-registry-mcp.concordium.com/mcp`.

### 2. Stablecoin Settlement (PLT) + Sponsored-Fee Economics
- Switch the x402 asset from testnet CCD (`0.1 CCD`) to a mainnet Concordium Protocol-Level Token (PLT) stablecoin matching our existing USD pricing (`$0.002`–`$0.015` per call).
- Operate a dedicated mainnet Sponsor/Facilitator hot wallet with strict per-call caps:
  - Whitelist only `TransferWithMemo` / PLT transfers targeting the CipherHouse payout account and our audit `RegisterData` schema.
  - Enforce per-sender rate limits and expiry bounds (`<= 5 min`) before co-signing as sponsor to prevent gas-drain abuse.
  - Fund the sponsor wallet from a small slice of API revenue; Concordium's low deterministic fees keep sponsorship cost well below 1% of a `$0.01` API call.

### 3. Production Audit Pipeline & EU AI Act Alignment
- Batch high-frequency API call logs into a local Merkle / hash chain every 5 minutes and anchor the root hash on Concordium mainnet via `RegisterData` (`ch-audit:v1:<root>`), keeping per-call latency under 200ms while preserving tamper-evident on-chain auditability.
- Expose a public `/audit/verify?hash=...` endpoint so institutional clients can independently verify any API response against CCDExplorer mainnet.

### 4. Security, Key Management & Monitoring
- Move sponsor signing keys out of local files into an HSM / KMS signer (Cloudflare Worker -> isolated signing service with allowlisted transaction templates).
- Add alerts on sponsor CCD balance, gRPC node health (`grpc.mainnet.concordium.com:20000`), and `check_badge` drift.
- Roll out alongside the existing Base USDC x402 rail so callers can pick either `eip155:8453` or `ccd:mainnet` from the same `PAYMENT-REQUIRED` header.
