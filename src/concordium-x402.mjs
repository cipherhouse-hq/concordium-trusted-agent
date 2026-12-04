import {
  AccountAddress,
  CcdAmount,
  ConcordiumGRPCWebClient,
  DataBlob,
  Transaction,
  TransactionExpiry,
  TransactionHash,
  buildBasicAccountSigner
} from "@concordium/web-sdk";
import { buildExplorerLinks } from "./audit-log.mjs";

export const DEFAULT_GRPC_HOST = "https://grpc.testnet.concordium.com";
export const DEFAULT_GRPC_PORT = 20000;
export const CONCORDIUM_TESTNET_NETWORK = "ccd:testnet";

export function createTestnetGrpcClient() {
  return new ConcordiumGRPCWebClient(DEFAULT_GRPC_HOST, DEFAULT_GRPC_PORT);
}

export function encodeMemoDataBlob(text) {
  // Concordium memos are CBOR-encoded when displayed as UTF-8 text on CCDExplorer/CCDScan;
  // encoding as CBOR text string (major type 3) makes the memo human-readable in explorers!
  const utf8 = Buffer.from(text, "utf8");
  if (utf8.length > 250) {
    throw new Error(`Memo too long (${utf8.length} bytes); max 250 bytes`);
  }
  let prefix;
  if (utf8.length < 24) {
    prefix = Buffer.from([0x60 | utf8.length]);
  } else {
    prefix = Buffer.from([0x78, utf8.length]);
  }
  return new DataBlob(Buffer.concat([prefix, utf8]));
}

export function decodeMemoDataBlob(hexOrBytes) {
  const buf = typeof hexOrBytes === "string" ? Buffer.from(hexOrBytes, "hex") : Buffer.from(hexOrBytes);
  if (buf.length === 0) return "";
  const first = buf[0];
  if ((first & 0xe0) === 0x60) {
    const ai = first & 0x1f;
    if (ai < 24) return buf.subarray(1, 1 + ai).toString("utf8");
    if (ai === 24 && buf.length >= 2) {
      const len = buf[1];
      return buf.subarray(2, 2 + len).toString("utf8");
    }
  }
  return buf.toString("utf8");
}

export function toBase64Json(obj) {
  return Buffer.from(JSON.stringify(obj), "utf8").toString("base64");
}

export function fromBase64Json(b64) {
  return JSON.parse(Buffer.from(b64, "base64").toString("utf8"));
}

export function buildPaymentRequiredChallenge({
  resourcePath,
  amountMicroCcd = "100000",
  payTo,
  sponsor,
  agentTokenId = 1726,
  badgeAddress = "JyP9XUPBKKFFfuT9d642p",
  memoPrefix = "ch-audit:v1"
}) {
  return {
    x402Version: 2,
    network: CONCORDIUM_TESTNET_NETWORK,
    scheme: "concordium-sponsored-v1",
    resource: resourcePath,
    accepts: [
      {
        scheme: "concordium-sponsored-v1",
        network: CONCORDIUM_TESTNET_NETWORK,
        asset: "CCD",
        amount: String(amountMicroCcd),
        payTo,
        sponsor,
        sponsoredFees: true,
        maxTimeoutSeconds: 300,
        extra: {
          agentTokenId,
          badgeAddress,
          memoPrefix
        }
      }
    ]
  };
}

/**
 * Client AI Agent builds & signs a Protocol 10 sponsored TransferWithMemo (AccountTransactionV1).
 * The client does NOT pay network gas; the facilitator/sponsor co-signs and pays 100% of fees.
 */
export async function createClientSignedSponsoredPayment({
  clientAddress,
  clientSigningKey,
  payTo,
  sponsor,
  amountMicroCcd,
  memoText,
  grpc = createTestnetGrpcClient()
}) {
  const senderAddr = AccountAddress.fromBase58(clientAddress);
  const toAddr = AccountAddress.fromBase58(payTo);
  const sponsorAddr = AccountAddress.fromBase58(sponsor);
  const nextNonce = await grpc.getNextAccountNonce(senderAddr);

  const signable = Transaction.transfer({
    amount: CcdAmount.fromMicroCcd(BigInt(amountMicroCcd)),
    toAddress: toAddr,
    memo: encodeMemoDataBlob(memoText)
  })
    .addMetadata({
      sender: senderAddr,
      nonce: nextNonce.nonce,
      expiry: TransactionExpiry.futureMinutes(10)
    })
    .addSponsor(sponsorAddr)
    .build();

  const clientSigned = await Transaction.sign(signable, buildBasicAccountSigner(clientSigningKey));
  return {
    signable: clientSigned,
    paymentSignatureHeader: toBase64Json({
      x402Version: 2,
      scheme: "concordium-sponsored-v1",
      network: CONCORDIUM_TESTNET_NETWORK,
      memo: memoText,
      signedTransactionJson: Transaction.toJSONString(clientSigned)
    })
  };
}

/**
 * Facilitator / Resource Server verifies the client-signed Protocol 10 transaction,
 * co-signs as Sponsor (paying 100% of network fees), broadcasts to Concordium testnet,
 * and waits for finalization.
 */
export async function sponsorAndSettlePayment({
  paymentSignatureHeader,
  sponsorAddress,
  sponsorSigningKey,
  expectedPayTo,
  expectedMinMicroCcd,
  grpc = createTestnetGrpcClient()
}) {
  const envelope = fromBase64Json(paymentSignatureHeader);
  if (envelope.network !== CONCORDIUM_TESTNET_NETWORK) {
    throw new Error(`Unsupported x402 network: ${envelope.network}`);
  }
  const clientSigned = Transaction.signableFromJSON(JSON.parse(envelope.signedTransactionJson));
  if (clientSigned.version !== 1) {
    throw new Error("Expected Protocol 10 AccountTransactionV1 (sponsored)");
  }
  const txSponsor = clientSigned.header.sponsor?.account?.address || clientSigned.header.sponsor?.address;
  if (txSponsor !== sponsorAddress) {
    throw new Error(`Sponsor mismatch: expected ${sponsorAddress}, got ${txSponsor}`);
  }
  const txPayTo = clientSigned.payload?.toAddress?.address;
  if (expectedPayTo && txPayTo !== expectedPayTo) {
    throw new Error(`PayTo mismatch: expected ${expectedPayTo}, got ${txPayTo}`);
  }
  const txAmount = BigInt(clientSigned.payload?.amount?.microCcdAmount ?? 0n);
  if (expectedMinMicroCcd && txAmount < BigInt(expectedMinMicroCcd)) {
    throw new Error(`Insufficient payment: ${txAmount} < ${expectedMinMicroCcd} microCCD`);
  }

  const sponsorSigned = await Transaction.sponsor(clientSigned, buildBasicAccountSigner(sponsorSigningKey));
  const finalized = Transaction.finalize(sponsorSigned);
  const txHash = await grpc.sendTransaction(finalized);
  const status = await grpc.waitForTransactionFinalization(txHash);
  const txHashHex = txHash.toString();

  return {
    settled: true,
    txHash: txHashHex,
    network: CONCORDIUM_TESTNET_NETWORK,
    sender: clientSigned.header.sender.address,
    sponsor: sponsorAddress,
    payTo: txPayTo,
    amountMicroCcd: txAmount.toString(),
    memo: envelope.memo,
    summaryType: status.summary?.type,
    transactionType: status.summary?.transactionType,
    costMicroCcd: status.summary?.cost?.microCcdAmount?.toString?.() || null,
    sponsoredCostMicroCcd: status.summary?.sponsor?.cost?.microCcdAmount?.toString?.() || null,
    explorer: buildExplorerLinks(txHashHex)
  };
}

/**
 * Broadcast a verifiable on-chain RegisterData transaction carrying the audit memo (ch-audit:v1:<hash>)
 * on Concordium testnet so any auditor can verify it on CCDExplorer / CCDScan.
 */
export async function broadcastAuditDataTransaction({
  senderAddress,
  senderSigningKey,
  auditMemo,
  grpc = createTestnetGrpcClient()
}) {
  const senderAddr = AccountAddress.fromBase58(senderAddress);
  const nextNonce = await grpc.getNextAccountNonce(senderAddr);
  const signable = Transaction.registerData({
    data: encodeMemoDataBlob(auditMemo)
  })
    .addMetadata({
      sender: senderAddr,
      nonce: nextNonce.nonce,
      expiry: TransactionExpiry.futureMinutes(10)
    })
    .build();

  const finalized = await Transaction.signAndFinalize(signable, buildBasicAccountSigner(senderSigningKey));
  const txHash = await grpc.sendTransaction(finalized);
  const status = await grpc.waitForTransactionFinalization(txHash);
  const txHashHex = txHash.toString();

  return {
    txHash: txHashHex,
    auditMemo,
    summaryType: status.summary?.type,
    transactionType: status.summary?.transactionType,
    explorer: buildExplorerLinks(txHashHex)
  };
}

export async function inspectTestnetTransaction(txHashHex, grpc = createTestnetGrpcClient()) {
  const status = await grpc.getBlockItemStatus(TransactionHash.fromHexString(txHashHex));
  return status;
}
