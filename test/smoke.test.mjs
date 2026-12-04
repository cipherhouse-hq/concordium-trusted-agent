import assert from "node:assert/strict";
import test from "node:test";
import { loadAgentCard, validateAgentCard } from "../src/agent-card.mjs";
import { buildExplorerLinks, createAuditEntry, verifyAuditChain } from "../src/audit-log.mjs";
import { ConcordiumRegistryClient } from "../src/concordium-mcp.mjs";

test("agent-card.json passes CIS-8004 / ERC-8004 validation and produces deterministic SHA-256", async () => {
  const { card, sha256 } = await loadAgentCard();
  const res = validateAgentCard(card);
  assert.equal(res.valid, true, `Validation errors: ${res.errors.join(", ")}`);
  assert.match(sha256, /^[a-f0-9]{64}$/);
});

test("audit log hash chain verifies intact entries and rejects tampering", async () => {
  const { sha256 } = await loadAgentCard();
  const e1 = createAuditEntry({
    agentCardSha256: sha256,
    action: "x402.quote",
    endpoint: "/v1/pro/tokenguard",
    requestDigest: "a".repeat(64),
    timestamp: "2026-12-04T05:00:00.000Z"
  });
  const e2 = createAuditEntry({
    agentCardSha256: sha256,
    action: "x402.settle",
    endpoint: "/v1/pro/tokenguard",
    requestDigest: "b".repeat(64),
    paymentTxHash: "f".repeat(64),
    prevHash: e1.entryHash,
    timestamp: "2026-12-04T05:00:05.000Z"
  });

  assert.equal(verifyAuditChain([e1, e2]).valid, true);
  assert.ok(e2.onChainMemo.startsWith("ch-audit:v1:"));
  assert.equal(e2.explorer.ccdexplorer, buildExplorerLinks("f".repeat(64)).ccdexplorer);

  const tampered = { ...e2, endpoint: "/v1/pro/tampered" };
  assert.equal(verifyAuditChain([e1, tampered]).valid, false);
});

test("live Concordium testnet Agent Registry MCP responds with CIS-8004 contract <12802,0>", async () => {
  const client = new ConcordiumRegistryClient({ network: "testnet" });
  const info = await client.contractInfo();
  assert.equal(info.network, "testnet");
  assert.equal(info.cis8004_contract.index, 12802);
  assert.equal(info.cis8004_contract.subindex, 0);
});
