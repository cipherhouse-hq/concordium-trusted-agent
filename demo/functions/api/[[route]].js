const BADGE_ADDRESS = "JyP9XUPBKKFFfuT9d642p";
const AGENT_TOKEN_ID = 1726;
const SPONSOR_ACCOUNT = "478a1QXRis8i7J7uSV9TPjMPM47oUGgPC6bw5GPCRJf4DWwS1P";
const CIPHERHOUSE_API = "https://cipherhouse-x402-api.pages.dev";

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, PAYMENT-SIGNATURE, X-PAYMENT",
  "Access-Control-Expose-Headers": "PAYMENT-REQUIRED, X-402-Version, X-402-Network, X-402-Sponsored"
};

function json(data, status = 200, extraHeaders = {}) {
  return new Response(JSON.stringify(data, null, 2), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
      ...CORS,
      ...extraHeaders
    }
  });
}

function decodeCborTextHex(hex) {
  if (!hex || typeof hex !== "string" || !/^[0-9a-f]+$/i.test(hex)) return null;
  const bytes = new Uint8Array(hex.length / 2);
  for (let i = 0; i < bytes.length; i += 1) {
    bytes[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  }
  if (bytes.length === 0) return "";
  const first = bytes[0];
  let slice = bytes;
  if ((first & 0xe0) === 0x60) {
    const ai = first & 0x1f;
    if (ai < 24) slice = bytes.subarray(1, 1 + ai);
    else if (ai === 24 && bytes.length >= 2) slice = bytes.subarray(2, 2 + bytes[1]);
  }
  return new TextDecoder().decode(slice);
}

function toBase64(obj) {
  const bytes = new TextEncoder().encode(JSON.stringify(obj));
  let bin = "";
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin);
}

export async function onRequest(context) {
  const { request } = context;
  if (request.method === "OPTIONS") {
    return new Response(null, { status: 204, headers: CORS });
  }
  if (request.method !== "GET") {
    return json({ error: "Method Not Allowed (read-only testnet demo)" }, 405);
  }

  const url = new URL(request.url);
  const path = url.pathname.replace(/\/+$/, "");

  try {
    if (path === "/api/badge") {
      const id = (url.searchParams.get("id") || BADGE_ADDRESS).trim();
      if (!/^[1-9A-HJ-NP-Za-km-z]{10,64}$/.test(id)) {
        return json({ error: "Invalid Concordium CIS-2 badge address" }, 400);
      }
      const r = await fetch(`https://agent-registry-mcp.concordium.com/v1/badge-check/${id}`);
      const data = await r.json();
      return json({ source: "agent-registry-mcp.concordium.com", ...data }, r.status);
    }

    if (path === "/api/x402-challenge") {
      const challenge = {
        x402Version: 2,
        network: "ccd:testnet",
        scheme: "concordium-sponsored-v1",
        resource: "/v1/concordium/funding",
        accepts: [
          {
            scheme: "concordium-sponsored-v1",
            network: "ccd:testnet",
            asset: "CCD",
            amount: "100000",
            payTo: SPONSOR_ACCOUNT,
            sponsor: SPONSOR_ACCOUNT,
            sponsoredFees: true,
            maxTimeoutSeconds: 300,
            extra: {
              agentTokenId: AGENT_TOKEN_ID,
              badgeAddress: BADGE_ADDRESS,
              memoPrefix: "ch-audit:v1"
            }
          }
        ]
      };
      return json(challenge, 402, {
        "PAYMENT-REQUIRED": toBase64(challenge),
        "X-402-Version": "2",
        "X-402-Network": "ccd:testnet",
        "X-402-Sponsored": "true"
      });
    }

    if (path === "/api/tx") {
      const hash = (url.searchParams.get("hash") || "").trim().toLowerCase();
      if (!/^[0-9a-f]{64}$/.test(hash)) {
        return json({ error: "Provide a 64-char hex Concordium testnet tx hash via ?hash=..." }, 400);
      }
      const r = await fetch(`https://wallet-proxy.testnet.concordium.com/v0/submissionStatus/${hash}`);
      const data = await r.json();
      const decodedMemo = data.memo ? decodeCborTextHex(data.memo) : null;
      const decodedRegisteredData = data.registeredData ? decodeCborTextHex(data.registeredData) : null;
      return json(
        {
          network: "ccd:testnet",
          txHash: hash,
          decodedMemo,
          decodedRegisteredData,
          explorer: {
            ccdexplorer: `https://ccdexplorer.io/testnet/transaction/${hash}`,
            ccdscan: `https://testnet.ccdscan.io/?dcount=1&dentity=transaction&dhash=${hash}`
          },
          raw: data
        },
        r.status
      );
    }

    if (path === "/api/cipherhouse-data") {
      const r = await fetch(`${CIPHERHOUSE_API}/v1/free/funding`);
      const data = await r.json();
      return json(
        {
          upstream: `${CIPHERHOUSE_API}/v1/free/funding`,
          readOnlyProxy: true,
          data
        },
        r.status
      );
    }

    return json(
      {
        error: "Unknown API route",
        routes: ["/api/badge", "/api/x402-challenge", "/api/tx?hash=<txHash>", "/api/cipherhouse-data"]
      },
      404
    );
  } catch (err) {
    return json({ error: err.message || "Upstream lookup failed" }, 502);
  }
}
