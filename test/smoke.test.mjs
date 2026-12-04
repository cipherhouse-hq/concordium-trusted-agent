import assert from "node:assert/strict";
import test from "node:test";
import { getConcordiumBadgeExtension, loadAgentCard, validateAgentCard } from "../src/agent-card.mjs";
import { buildExplorerLinks, createAuditEntry, verifyAuditChain } from "../src/audit-log.mjs";
import { ConcordiumRegistryClient } from "../src/concordium-mcp.mjs";

const REGISTERED_ACCOUNT = "478a1QXRis8i7J7uSV9TPjMPM47oUGgPC6bw5GPCRJf4DWwS1P";
const REGISTERED_TOKEN_ID = 1726;
const REGISTERED_TOKEN_ADDRESS = "JyP9XUPBKKFFfuT9d642p";

test("agent-card.json passes CIS-8004 / ERC-8004 + A2A badge validation and produces deterministic SHA-256", async () => {
  const { card, sha256 } = await loadAgentCard();
  const res = validateAgentCard(card);
  assert.equal(res.valid, true, `Validation errors: ${res.errors.join(", ")}`);
  assert.match(sha256, /^[a-f0-9]{64}$/);
  const badge = getConcordiumBadgeExtension(card);
  assert.ok(badge, "Expected A2A concordium-badge/v1 extension");
  assert.ok(badge.params.tokenAddress.endsWith(`:${REGISTERED_TOKEN_ADDRESS}`));
});

test("audit log hash chain verifies intact entries and rejects tampering", async () => {
  const { sha256 } = await loadAgentCard();
  const e1 = createAuditEntry({
    agentTokenId: REGISTERED_TOKEN_ID,
    agentCardSha256: sha256,
    action: "x402.quote",
    endpoint: "/v1/pro/tokenguard",
    requestDigest: "a".repeat(64),
    timestamp: "2026-12-04T05:00:00.000Z"
  });
  const e2 = createAuditEntry({
    agentTokenId: REGISTERED_TOKEN_ID,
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

test("registered agent token 1726 is Active on Concordium testnet with matching on-chain hash", async () => {
  const client = new ConcordiumRegistryClient({ network: "testnet" });
  const { sha256 } = await loadAgentCard();
  const agent = await client.agentOf(REGISTERED_TOKEN_ID);
  assert.equal(agent.status, "Active");
  assert.equal(agent.token_address, REGISTERED_TOKEN_ADDRESS);
  assert.equal(agent.owner_account, REGISTERED_ACCOUNT);
  assert.equal(agent.metadata_hash_hex, sha256);

  const history = await client.agentHistory(REGISTERED_TOKEN_ID);
  assert.ok(Array.isArray(history.events) && history.events.length >= 2);
});

test("Verified-by-Concordium badge check passes for token JyP9XUPBKKFFfuT9d642p", async () => {
  const client = new ConcordiumRegistryClient({ network: "testnet" });
  const badge = await client.checkBadge(REGISTERED_TOKEN_ADDRESS);
  assert.equal(badge.badge_valid, true, `Badge issues: ${JSON.stringify(badge.issues)}`);
  assert.equal(badge.checks.on_chain_agent_found, true);
  assert.equal(badge.checks.status_active, true);
  assert.equal(badge.checks.hash_matches_on_chain, true);
  assert.equal(badge.checks.token_address_matches, true);
  assert.equal(badge.checks.owner_matches, true);
});
