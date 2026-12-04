/**
 * Read-only discovery bridge to the live CipherHouse x402 API.
 * Does not modify or redeploy the live API; wraps its x402 capabilities
 * with Concordium testnet accountability metadata.
 */

export const CIPHERHOUSE_X402_API = "https://cipherhouse-x402-api.pages.dev";

export async function discoverCipherHouseX402({ baseUrl = CIPHERHOUSE_X402_API, fetchFn = fetch } = {}) {
  const [healthRes, manifestRes] = await Promise.all([
    fetchFn(`${baseUrl}/health`),
    fetchFn(`${baseUrl}/.well-known/x402.json`)
  ]);

  if (!healthRes.ok) {
    throw new Error(`CipherHouse x402 API /health returned HTTP ${healthRes.status}`);
  }
  if (!manifestRes.ok) {
    throw new Error(`CipherHouse x402 API /.well-known/x402.json returned HTTP ${manifestRes.status}`);
  }

  const health = await healthRes.json();
  const manifest = await manifestRes.json();

  return {
    baseUrl,
    service: health.service,
    version: health.version,
    status: health.status,
    x402Network: health.x402?.network,
    proEndpoints: health.endpoints?.pro || [],
    freeEndpoints: health.endpoints?.free || [],
    concordiumAdapter: {
      targetNetwork: "ccd:testnet",
      sponsoredFees: true,
      settlementMode: "facilitator-sponsored-testnet",
      cis8004Contract: "12802,0"
    },
    manifestVersion: manifest.version || manifest.x402Version || 2
  };
}
