import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import path from "node:path";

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
  "concordium"
];

export async function loadAgentCard(cardPath = path.resolve(process.cwd(), "agent-card.json")) {
  const raw = await readFile(cardPath, "utf8");
  const card = JSON.parse(raw);
  const sha256 = createHash("sha256").update(raw, "utf8").digest("hex");
  return { raw, card, sha256, cardPath };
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

  if (card.concordium?.network !== "testnet") {
    errors.push(`Expected concordium.network="testnet" for hackathon builds, got "${card.concordium?.network}"`);
  }

  if (card.concordium?.contracts?.cis8004 !== "12802,0") {
    errors.push(`Expected testnet CIS-8004 contract "12802,0", got "${card.concordium?.contracts?.cis8004}"`);
  }

  return { valid: errors.length === 0, errors };
}
