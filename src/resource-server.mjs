import { createHash } from "node:crypto";
import http from "node:http";
import { loadAgentCard } from "./agent-card.mjs";
import { createAuditEntry } from "./audit-log.mjs";
import {
  buildPaymentRequiredChallenge,
  sponsorAndSettlePayment,
  toBase64Json
} from "./concordium-x402.mjs";
import { CIPHERHOUSE_X402_API } from "./x402-bridge.mjs";

const WRAPPED_ROUTES = Object.freeze({
  "/v1/concordium/funding": {
    upstreamPath: "/v1/free/funding",
    amountMicroCcd: "100000", // 0.1 CCD on testnet (free faucet)
    description: "CipherHouse Hyperliquid Funding Snapshot gated by Concordium testnet sponsored x402"
  },
  "/v1/concordium/token": {
    upstreamPath: "/v1/free/token",
    amountMicroCcd: "100000",
    description: "CipherHouse TokenGuard Snapshot gated by Concordium testnet sponsored x402"
  }
});

/**
 * Local / testnet HTTP x402 Resource Server + Protocol 10 Sponsor Facilitator.
 * Wraps the live CipherHouse x402 API (read-only) without modifying or redeploying it.
 */
export function createConcordiumX402Server({
  payTo,
  sponsorAddress,
  sponsorSigningKey,
  agentTokenId = 1726,
  badgeAddress = "JyP9XUPBKKFFfuT9d642p",
  upstreamBaseUrl = CIPHERHOUSE_X402_API,
  settleFn = sponsorAndSettlePayment,
  fetchFn = fetch
}) {
  const auditTrail = [];

  const server = http.createServer(async (req, res) => {
    const url = new URL(req.url || "/", "http://127.0.0.1");
    const sendJson = (status, body, extraHeaders = {}) => {
      res.writeHead(status, { "Content-Type": "application/json; charset=utf-8", ...extraHeaders });
      res.end(JSON.stringify(body, null, 2));
    };

    try {
      if (req.method === "GET" && url.pathname === "/health") {
        return sendJson(200, {
          status: "ok",
          service: "concordium-trusted-agent-x402",
          network: "ccd:testnet",
          sponsoredFees: true,
          agentTokenId,
          badgeAddress,
          payTo,
          sponsor: sponsorAddress,
          wrappedUpstream: upstreamBaseUrl,
          routes: Object.keys(WRAPPED_ROUTES),
          auditCount: auditTrail.length
        });
      }

      if (req.method === "GET" && url.pathname === "/audit") {
        return sendJson(200, { count: auditTrail.length, entries: auditTrail });
      }

      const route = WRAPPED_ROUTES[url.pathname];
      if (!route || req.method !== "GET") {
        return sendJson(404, { error: "Not Found", routes: ["/health", "/audit", ...Object.keys(WRAPPED_ROUTES)] });
      }

      const paymentSig = req.headers["payment-signature"] || req.headers["x-payment"];
      if (!paymentSig) {
        const challenge = buildPaymentRequiredChallenge({
          resourcePath: url.pathname,
          amountMicroCcd: route.amountMicroCcd,
          payTo,
          sponsor: sponsorAddress,
          agentTokenId,
          badgeAddress
        });
        return sendJson(402, challenge, {
          "PAYMENT-REQUIRED": toBase64Json(challenge),
          "X-402-Version": "2",
          "X-402-Network": "ccd:testnet",
          "X-402-Sponsored": "true"
        });
      }

      const settlement = await settleFn({
        paymentSignatureHeader: String(paymentSig),
        sponsorAddress,
        sponsorSigningKey,
        expectedPayTo: payTo,
        expectedMinMicroCcd: route.amountMicroCcd
      });

      const upstreamRes = await fetchFn(`${upstreamBaseUrl}${route.upstreamPath}${url.search}`);
      const upstreamData = await upstreamRes.json();

      const { sha256: agentCardSha256 } = await loadAgentCard();
      const requestDigest = createHash("sha256")
        .update(`${req.method} ${url.pathname}${url.search}`)
        .digest("hex");
      const prevHash = auditTrail.length ? auditTrail[auditTrail.length - 1].entryHash : "0".repeat(64);
      const auditEntry = createAuditEntry({
        agentTokenId,
        agentCardSha256,
        action: "x402.concordium.settled",
        endpoint: url.pathname,
        requestDigest,
        paymentTxHash: settlement.txHash,
        paymentNetwork: "ccd:testnet",
        sponsored: true,
        prevHash
      });
      auditTrail.push(auditEntry);

      const paymentResponse = {
        settled: true,
        network: "ccd:testnet",
        txHash: settlement.txHash,
        sponsored: true,
        sponsor: settlement.sponsor,
        explorer: settlement.explorer,
        auditHash: auditEntry.entryHash,
        auditMemo: auditEntry.onChainMemo
      };

      return sendJson(
        200,
        {
          agent: {
            tokenId: agentTokenId,
            badgeAddress,
            badgeVerifyUrl: `https://agent-registry-mcp.concordium.com/v1/badge-check/${badgeAddress}`
          },
          payment: settlement,
          audit: auditEntry,
          data: upstreamData
        },
        {
          "PAYMENT-RESPONSE": toBase64Json(paymentResponse),
          "X-PAYMENT-RESPONSE": toBase64Json(paymentResponse)
        }
      );
    } catch (err) {
      return sendJson(400, { error: err.message || String(err) });
    }
  });

  return { server, auditTrail };
}
