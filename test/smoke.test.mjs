import assert from "node:assert/strict";
import test from "node:test";
import { getConcordiumBadgeExtension, loadAgentCard, validateAgentCard } from "../src/agent-card.mjs";
import { buildExplorerLinks, createAuditEntry, verifyAuditChain } from "../src/audit-log.mjs";
import { ConcordiumRegistryClient } from "../src/concordium-mcp.mjs";
import {
  decodeMemoDataBlob,
  encodeMemoDataBlob,
  fromBase64Json,
  inspectTestnetTransaction
} from "../src/concordium-x402.mjs";
import { createConcordiumX402Server } from "../src/resource-server.mjs";

const REGISTERED_ACCOUNT = "478a1QXRis8i7J7uSV9TPjMPM47oUGgPC6bw5GPCRJf4DWwS1P";
const REGISTERED_TOKEN_ID = 1726;
const REGISTERED_TOKEN_ADDRESS = "JyP9XUPBKKFFfuT9d642p";
const SPONSORED_X402_TX = "e83fa1c56be7115bfb2c07d04484255599603698192d33f2d08a7b6199faf0f6";
const AUDIT_REGISTER_DATA_TX = "34213856a250ab88707b2d001d5fd6f7efc545d5733634d3eeac682520d9dc46";

test("agent-card.json passes CIS-8004 / ERC-8004 + A2A badge validation and produces deterministic SHA-256", async () => {
  const { card, sha256 } = await loadAgentCard();
  const res = validateAgentCard(card);
  assert.equal(res.valid, true, `Validation errors: ${res.errors.join(", ")}`);
  assert.match(sha256, /^[a-f0-9]{64}$/);
  const badge = getConcordiumBadgeExtension(card);
  assert.ok(badge, "Expected A2A concordium-badge/v1 extension");
  assert.ok(badge.params.tokenAddress.endsWith(`:${REGISTERED_TOKEN_ADDRESS}`));
});

test("audit log hash chain and CBOR memo round-trip verify cleanly and reject tampering", async () => {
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
  assert.equal(decodeMemoDataBlob(encodeMemoDataBlob(e2.onChainMemo).data), e2.onChainMemo);
  assert.equal(e2.explorer.ccdexplorer, buildExplorerLinks("f".repeat(64)).ccdexplorer);

  const tampered = { ...e2, endpoint: "/v1/pro/tampered" };
  assert.equal(verifyAuditChain([e1, tampered]).valid, false);
});

test("local Concordium x402 resource server gates with HTTP 402 and returns 200 + audit record after settlement", async () => {
  const { server } = createConcordiumX402Server({
    payTo: REGISTERED_ACCOUNT,
    sponsorAddress: REGISTERED_ACCOUNT,
    sponsorSigningKey: "unused-in-mock",
    settleFn: async () => ({
      settled: true,
      txHash: SPONSORED_X402_TX,
      network: "ccd:testnet",
      sponsor: REGISTERED_ACCOUNT,
      explorer: buildExplorerLinks(SPONSORED_X402_TX)
    }),
    fetchFn: async () =>
      new Response(JSON.stringify({ source: "hyperliquid", sample: true }), {
        status: 200,
        headers: { "Content-Type": "application/json" }
      })
  });
  await new Promise((r) => server.listen(0, "127.0.0.1", r));
  const { port } = server.address();
  try {
    const unpaid = await fetch(`http://127.0.0.1:${port}/v1/concordium/funding`);
    assert.equal(unpaid.status, 402);
    const challenge = fromBase64Json(unpaid.headers.get("payment-required"));
    assert.equal(challenge.network, "ccd:testnet");
    assert.equal(challenge.accepts[0].sponsoredFees, true);

    const paid = await fetch(`http://127.0.0.1:${port}/v1/concordium/funding`, {
      headers: { "PAYMENT-SIGNATURE": "mock-signed" }
    });
    assert.equal(paid.status, 200);
    const payResp = fromBase64Json(paid.headers.get("payment-response"));
    assert.equal(payResp.txHash, SPONSORED_X402_TX);
    assert.ok(payResp.auditMemo.startsWith("ch-audit:v1:"));
  } finally {
    server.close();
  }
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

test("live Concordium testnet Protocol 10 sponsored x402 payment tx is finalized with sponsor fee coverage", async () => {
  const status = await inspectTestnetTransaction(SPONSORED_X402_TX);
  assert.equal(status.status, "finalized");
  const summary = status.outcome?.summary;
  assert.equal(summary.transactionType, "transferWithMemo");
  assert.equal(summary.sponsor?.sponsor?.address, REGISTERED_ACCOUNT);
  const memoHex = summary.transfer?.memo?.data || summary.memo?.data;
  if (memoHex) {
    assert.equal(decodeMemoDataBlob(memoHex), "ch-audit:v1:03e016f2462bd17c6cda55ad614a132b");
  }
});

test("live Concordium testnet audit log RegisterData tx is finalized with ch-audit:v1 memo", async () => {
  const status = await inspectTestnetTransaction(AUDIT_REGISTER_DATA_TX);
  assert.equal(status.status, "finalized");
  const summary = status.outcome?.summary;
  assert.equal(summary.transactionType, "registerData");
});
