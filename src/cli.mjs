#!/usr/bin/env node
import { createHash } from "node:crypto";
import { loadAgentCard, validateAgentCard } from "./agent-card.mjs";
import { createAuditEntry, verifyAuditChain } from "./audit-log.mjs";
import { ConcordiumRegistryClient } from "./concordium-mcp.mjs";
import { discoverCipherHouseX402 } from "./x402-bridge.mjs";

export const REGISTERED_TESTNET_ACCOUNT = "478a1QXRis8i7J7uSV9TPjMPM47oUGgPC6bw5GPCRJf4DWwS1P";
export const REGISTERED_TOKEN_ID = 1726;
export const REGISTERED_TOKEN_ADDRESS = "JyP9XUPBKKFFfuT9d642p";
const DEFAULT_CARD_URI =
  "https://raw.githubusercontent.com/cipherhouse-hq/concordium-trusted-agent/main/agent-card.json";

async function main() {
  const cmd = process.argv[2] || "status";
  const client = new ConcordiumRegistryClient({ network: "testnet" });

  if (cmd === "status") {
    const [networkStatus, contractInfo, agent] = await Promise.all([
      client.networkStatus(),
      client.contractInfo(),
      client.agentOf(REGISTERED_TOKEN_ID)
    ]);
    console.log(
      JSON.stringify(
        {
          ok: true,
          networkStatus,
          contractInfo,
          registeredAgent: agent
        },
        null,
        2
      )
    );
    return;
  }

  if (cmd === "card-verify") {
    const { card, sha256, cardPath } = await loadAgentCard();
    const validation = validateAgentCard(card);
    console.log(JSON.stringify({ cardPath, sha256, ...validation }, null, 2));
    if (!validation.valid) process.exit(1);
    return;
  }

  if (cmd === "badge-check") {
    const badgeId = process.argv[3] || REGISTERED_TOKEN_ADDRESS;
    const [badge, cardCheck] = await Promise.all([
      client.checkBadge(badgeId),
      client.verifyAgentCard(REGISTERED_TOKEN_ID, { fetch: true })
    ]);
    console.log(
      JSON.stringify(
        {
          badgeId,
          badgeValid: badge.badge_valid,
          cardHashMatch: cardCheck.match,
          checks: badge.checks,
          issues: badge.issues || []
        },
        null,
        2
      )
    );
    if (!badge.badge_valid || !cardCheck.match) process.exit(1);
    return;
  }

  if (cmd === "register-dry-run") {
    const sender = process.env.CONCORDIUM_TESTNET_ACCOUNT || REGISTERED_TESTNET_ACCOUNT;
    const agentUri = process.env.AGENT_CARD_URI || DEFAULT_CARD_URI;
    const { card, sha256 } = await loadAgentCard();
    const validation = validateAgentCard(card);
    if (!validation.valid) {
      throw new Error(`Invalid agent-card.json: ${validation.errors.join("; ")}`);
    }
    const payload = await client.buildRegister({
      sender,
      agentUri,
      metadataHashHex: sha256
    });
    console.log(
      JSON.stringify(
        {
          dryRun: true,
          note: "Sign-ready CIS-8004 register payload built via Concordium testnet MCP; no transaction broadcast.",
          sender,
          agentUri,
          metadataHashHex: sha256,
          payload
        },
        null,
        2
      )
    );
    return;
  }

  if (cmd === "x402-discover") {
    const discovery = await discoverCipherHouseX402();
    console.log(JSON.stringify(discovery, null, 2));
    return;
  }

  if (cmd === "audit-demo") {
    const { sha256 } = await loadAgentCard();
    const req1Digest = createHash("sha256").update("GET /v1/pro/tokenguard?chain=base").digest("hex");
    const entry1 = createAuditEntry({
      agentTokenId: REGISTERED_TOKEN_ID,
      agentCardSha256: sha256,
      action: "x402.quote",
      endpoint: "/v1/pro/tokenguard",
      requestDigest: req1Digest
    });
    const req2Digest = createHash("sha256").update("GET /v1/pro/funding-alpha").digest("hex");
    const entry2 = createAuditEntry({
      agentTokenId: REGISTERED_TOKEN_ID,
      agentCardSha256: sha256,
      action: "x402.settle.preview",
      endpoint: "/v1/pro/funding-alpha",
      requestDigest: req2Digest,
      prevHash: entry1.entryHash
    });
    const verification = verifyAuditChain([entry1, entry2]);
    console.log(JSON.stringify({ verification, entries: [entry1, entry2] }, null, 2));
    return;
  }

  console.error(`Unknown command: ${cmd}`);
  console.error(
    "Usage: node src/cli.mjs <status|card-verify|badge-check|register-dry-run|x402-discover|audit-demo>"
  );
  process.exit(1);
}

main().catch((err) => {
  console.error(err.message || err);
  process.exit(1);
});
