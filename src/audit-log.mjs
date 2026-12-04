import { createHash } from "node:crypto";

export const CCDEXPLORER_TESTNET_BASE = "https://ccdexplorer.io/testnet";
export const CCDSCAN_TESTNET_BASE = "https://testnet.ccdscan.io";

/**
 * Build deterministic explorer URLs for a Concordium testnet transaction hash.
 */
export function buildExplorerLinks(txHash) {
  return {
    ccdexplorer: `${CCDEXPLORER_TESTNET_BASE}/transaction/${txHash}`,
    ccdscan: `${CCDSCAN_TESTNET_BASE}/?dcount=1&dentity=transaction&dhash=${txHash}`
  };
}

/**
 * Create a deterministic, hash-chained audit record for an accountable x402 agent call.
 * Designed so the 32-byte entryHash can be anchored in a Concordium testnet transaction memo
 * and verified on CCDExplorer testnet.
 */
export function createAuditEntry({
  agentTokenId = null,
  agentCardSha256,
  action,
  endpoint,
  requestDigest,
  paymentTxHash = null,
  paymentNetwork = "ccd:testnet",
  sponsored = true,
  prevHash = "0".repeat(64),
  timestamp = new Date().toISOString()
}) {
  const payload = {
    schema: "cipherhouse.concordium.audit.v1",
    timestamp,
    agentTokenId,
    agentCardSha256,
    action,
    endpoint,
    requestDigest,
    payment: {
      network: paymentNetwork,
      txHash: paymentTxHash,
      sponsored
    },
    prevHash
  };

  const canonical = JSON.stringify(payload);
  const entryHash = createHash("sha256").update(canonical, "utf8").digest("hex");

  // Compact memo payload (fits easily within Concordium's 256-byte on-chain memo limit)
  const onChainMemo = `ch-audit:v1:${entryHash.slice(0, 32)}`;

  return {
    ...payload,
    entryHash,
    onChainMemo,
    explorer: paymentTxHash ? buildExplorerLinks(paymentTxHash) : null
  };
}

export function verifyAuditChain(entries) {
  if (!Array.isArray(entries) || entries.length === 0) {
    return { valid: false, reason: "Audit chain is empty" };
  }

  let expectedPrev = "0".repeat(64);
  for (let i = 0; i < entries.length; i += 1) {
    const entry = entries[i];
    if (entry.prevHash !== expectedPrev) {
      return { valid: false, index: i, reason: `prevHash mismatch at index ${i}` };
    }
    const { entryHash, onChainMemo: _memo, explorer: _explorer, ...payload } = entry;
    const recomputed = createHash("sha256").update(JSON.stringify(payload), "utf8").digest("hex");
    if (recomputed !== entryHash) {
      return { valid: false, index: i, reason: `entryHash mismatch at index ${i}` };
    }
    expectedPrev = entryHash;
  }

  return { valid: true, count: entries.length, headHash: expectedPrev };
}
