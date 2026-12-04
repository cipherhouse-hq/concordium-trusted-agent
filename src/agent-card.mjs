import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import path from "node:path";

export const CONCORDIUM_BADGE_EXTENSION_URI =
  "https://docs.concordium.com/a2a-extensions/concordium-badge/v1";
export const CONCORDIUM_TESTNET_CAIP2 = "ccd:4221332d34e1694168c2a0c0b3fd0f27";

const REQUIRED_FIELDS = [
  "type",
  "name",
  "description",
  "version",
  "active",
  "url",
  "services",
  "supportedTrust",
  "capabilities",
  "registrations"
];

export async function loadAgentCard(cardPath = path.resolve(process.cwd(), "agent-card.json")) {
  const raw = await readFile(cardPath, "utf8");
  const card = JSON.parse(raw);
  const sha256 = createHash("sha256").update(raw, "utf8").digest("hex");
  return { raw, card, sha256, cardPath };
}

export function getConcordiumBadgeExtension(card) {
  const extensions = card?.capabilities?.extensions;
  if (!Array.isArray(extensions)) return null;
  return extensions.find((ext) => ext?.uri === CONCORDIUM_BADGE_EXTENSION_URI) || null;
}

export function validateAgentCard(card) {
  const errors = [];
  if (!card || typeof card !== "object") {
    return { valid: false, errors: ["Agent card must be a JSON object"] };
  }

  for (const field of REQUIRED_FIELDS) {
    if (card[field] === undefined || card[field] === null) {
      errors.push(`Missing required field: ${field}`);
    }
  }

  if (card.type !== "agent") {
    errors.push(`Expected type="agent", got "${card.type}"`);
  }

  if (!Array.isArray(card.services) || card.services.length === 0) {
    errors.push("services must be a non-empty array");
  }

  if (!Array.isArray(card.supportedTrust) || !card.supportedTrust.includes("concordium-verified-id")) {
    errors.push('supportedTrust must include "concordium-verified-id"');
  }

  const badge = getConcordiumBadgeExtension(card);
  if (!badge) {
    errors.push(`Missing A2A Concordium badge extension (${CONCORDIUM_BADGE_EXTENSION_URI})`);
  } else {
    const p = badge.params || {};
    if (!String(p.tokenAddress || "").startsWith(`${CONCORDIUM_TESTNET_CAIP2}/cis-2:`)) {
      errors.push("Badge params.tokenAddress must be a Concordium testnet CAIP-19 CIS-2 address");
    }
    if (!String(p.owner?.account || "").startsWith(`${CONCORDIUM_TESTNET_CAIP2}:`)) {
      errors.push("Badge params.owner.account must be a Concordium testnet CAIP-10 account");
    }
    if (p.contracts?.cis8004 !== `${CONCORDIUM_TESTNET_CAIP2}:12802.0`) {
      errors.push(`Expected testnet CIS-8004 contract "${CONCORDIUM_TESTNET_CAIP2}:12802.0"`);
    }
  }

  return { valid: errors.length === 0, errors };
}
