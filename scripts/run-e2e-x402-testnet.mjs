#!/usr/bin/env node
import { createHash } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { AccountAddress, ConcordiumHdWallet } from "@concordium/web-sdk";
import { loadAgentCard } from "../src/agent-card.mjs";
import { createAuditEntry } from "../src/audit-log.mjs";
import { ConcordiumRegistryClient } from "../src/concordium-mcp.mjs";
import {
  broadcastAuditDataTransaction,
  createClientSignedSponsoredPayment,
  createTestnetGrpcClient,
  fromBase64Json
} from "../src/concordium-x402.mjs";
import { createConcordiumX402Server } from "../src/resource-server.mjs";

const walletFile = path.resolve("secrets/testnet-wallet.json");
if (!fs.existsSync(walletFile)) {
  throw new Error("Missing local secrets/testnet-wallet.json (gitignored)");
}
const state = JSON.parse(fs.readFileSync(walletFile, "utf8"));
const hdWallet = ConcordiumHdWallet.fromHex(state.seedHex, "Testnet");
const sponsorSigningKey = hdWallet.getAccountSigningKey(0, 0, 0).toString("hex");
const clientSigningKey = hdWallet.getAccountSigningKey(0, 0, 1).toString("hex");
const sponsorAddress = state.accountAddress;
const clientAddress = state.clientAccountAddress;

const grpc = createTestnetGrpcClient();
const mcp = new ConcordiumRegistryClient({ network: "testnet" });

// 1. Verify Agent #1726 badge via Concordium MCP before paying
const badge = await mcp.checkBadge("JyP9XUPBKKFFfuT9d642p");
if (!badge.badge_valid) {
  throw new Error(`Refusing to pay: badge invalid (${JSON.stringify(badge.issues)})`);
}
console.log("1. Verified-by-Concordium badge PASS: JyP9XUPBKKFFfuT9d642p (token #1726)");

// 2. Start local x402 resource server + Protocol 10 sponsor facilitator
const { server } = createConcordiumX402Server({
  payTo: sponsorAddress,
  sponsorAddress,
  sponsorSigningKey
});
await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
const { port } = server.address();
const baseUrl = `http://127.0.0.1:${port}`;
console.log(`2. Started local Concordium x402 resource server on ${baseUrl}`);

try {
  // 3. Request protected endpoint -> expect HTTP 402
  const challengeRes = await fetch(`${baseUrl}/v1/concordium/funding`);
  if (challengeRes.status !== 402) {
    throw new Error(`Expected HTTP 402, got ${challengeRes.status}`);
  }
  const challenge = fromBase64Json(challengeRes.headers.get("payment-required"));
  const accept = challenge.accepts[0];
  console.log(`3. Received HTTP 402 challenge: ${accept.amount} microCCD (sponsored=${accept.sponsoredFees})`);

  // Snapshot client balance BEFORE sponsored payment
  const clientAddrObj = AccountAddress.fromBase58(clientAddress);
  const beforeMicroCcd = (await grpc.getAccountInfo(clientAddrObj)).accountAmount.microCcdAmount;

  // 4. Client signs Protocol 10 sponsored TransferWithMemo carrying pre-audit hash
  const { sha256: cardSha256 } = await loadAgentCard();
  const reqDigest = createHash("sha256").update("GET /v1/concordium/funding").digest("hex");
  const preAudit = createAuditEntry({
    agentTokenId: 1726,
    agentCardSha256: cardSha256,
    action: "x402.concordium.payment",
    endpoint: "/v1/concordium/funding",
    requestDigest: reqDigest
  });

  const { paymentSignatureHeader } = await createClientSignedSponsoredPayment({
    clientAddress,
    clientSigningKey,
    payTo: accept.payTo,
    sponsor: accept.sponsor,
    amountMicroCcd: accept.amount,
    memoText: preAudit.onChainMemo,
    grpc
  });

  // 5. Retry with PAYMENT-SIGNATURE -> Facilitator sponsors gas & settles on Concordium testnet!
  const paidRes = await fetch(`${baseUrl}/v1/concordium/funding`, {
    headers: { "PAYMENT-SIGNATURE": paymentSignatureHeader }
  });
  const paidJson = await paidRes.json();
  if (paidRes.status !== 200) {
    throw new Error(`Expected HTTP 200 after payment, got ${paidRes.status}: ${JSON.stringify(paidJson)}`);
  }

  const afterMicroCcd = (await grpc.getAccountInfo(clientAddrObj)).accountAmount.microCcdAmount;
  const clientDelta = beforeMicroCcd - afterMicroCcd;
  console.log("4. Sponsored x402 payment SETTLED on Concordium testnet!");
  console.log("   txHash:", paidJson.payment.txHash);
  console.log("   CCDExplorer:", paidJson.payment.explorer.ccdexplorer);
  console.log("   Memo:", paidJson.payment.memo);
  console.log("   Client balance delta (microCCD):", clientDelta.toString(), "(exact payment = 100000 -> 0 gas paid by client!)");
  console.log("   Upstream CipherHouse data received:", Boolean(paidJson.data));

  // 6. Broadcast dedicated verifiable on-chain audit log entry (RegisterData) linking payment txHash
  const auditTx = await broadcastAuditDataTransaction({
    senderAddress: sponsorAddress,
    senderSigningKey: sponsorSigningKey,
    auditMemo: paidJson.audit.onChainMemo,
    grpc
  });
  console.log("5. Verifiable on-chain audit log (RegisterData) FINALIZED!");
  console.log("   txHash:", auditTx.txHash);
  console.log("   CCDExplorer:", auditTx.explorer.ccdexplorer);
  console.log("   Audit memo:", auditTx.auditMemo);

  state.x402SponsoredTxHash = paidJson.payment.txHash;
  state.x402SponsoredMemo = paidJson.payment.memo;
  state.x402ClientDeltaMicroCcd = clientDelta.toString();
  state.auditRegisterDataTxHash = auditTx.txHash;
  state.auditRegisterDataMemo = auditTx.auditMemo;
  fs.writeFileSync(walletFile, JSON.stringify(state, null, 2));
} finally {
  server.close();
}
