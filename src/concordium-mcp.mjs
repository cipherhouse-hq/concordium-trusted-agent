/**
 * Live JSON-RPC 2.0 client for the official Concordium Agent Registry MCP server.
 * Default endpoint: https://agent-registry-mcp.concordium.com/mcp
 */

export const DEFAULT_MCP_URL = "https://agent-registry-mcp.concordium.com/mcp";
export const DEFAULT_NETWORK = "testnet";

export class ConcordiumRegistryClient {
  constructor({ mcpUrl = DEFAULT_MCP_URL, network = DEFAULT_NETWORK, fetchFn = fetch } = {}) {
    this.mcpUrl = mcpUrl;
    this.network = network;
    this.fetchFn = fetchFn;
    this._id = 0;
  }

  async callTool(name, args = {}) {
    this._id += 1;
    const body = {
      jsonrpc: "2.0",
      id: this._id,
      method: "tools/call",
      params: {
        name,
        arguments: { network: this.network, ...args }
      }
    };

    const res = await this.fetchFn(this.mcpUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json, text/event-stream"
      },
      body: JSON.stringify(body)
    });

    if (!res.ok) {
      throw new Error(`Concordium MCP HTTP ${res.status} calling ${name}`);
    }

    const rpc = await res.json();
    if (rpc.error) {
      throw new Error(`Concordium MCP error (${rpc.error.code}): ${rpc.error.message}`);
    }

    const content = rpc.result?.content?.[0]?.text;
    if (rpc.result?.isError) {
      throw new Error(`Concordium MCP tool error (${name}): ${content || "unknown error"}`);
    }

    if (typeof content !== "string") {
      return rpc.result;
    }

    try {
      return JSON.parse(content);
    } catch {
      return content;
    }
  }

  networkStatus() {
    return this.callTool("network_status");
  }

  contractInfo() {
    return this.callTool("contract_info");
  }

  listAgents({ limit = 5, offset = 0, status, owner } = {}) {
    const args = { limit, offset };
    if (status) args.status = status;
    if (owner) args.owner = owner;
    return this.callTool("list_agents", args);
  }

  agentOf(tokenId) {
    return this.callTool("agent_of", { token_id: tokenId });
  }

  checkBadge(id) {
    return this.callTool("check_badge", { id });
  }

  verifyAgentCard(tokenId, { fetch: shouldFetch = true } = {}) {
    return this.callTool("verify_agent_card", { token_id: tokenId, fetch: shouldFetch });
  }

  agentHistory(tokenId, { limit = 20 } = {}) {
    return this.callTool("agent_history", { token_id: tokenId, limit });
  }

  buildRegister({ sender, agentUri, metadataHashHex, externalReference, initialMetadata }) {
    const args = { sender };
    if (agentUri) args.agent_uri = agentUri;
    if (metadataHashHex) args.metadata_hash_hex = metadataHashHex;
    if (externalReference) args.external_reference = externalReference;
    if (initialMetadata) args.initial_metadata = initialMetadata;
    return this.callTool("build_register", args);
  }

  buildSetAgentUri({ tokenId, agentUri, metadataHashHex, sender }) {
    const args = { token_id: tokenId, agent_uri: agentUri, sender };
    if (metadataHashHex) args.metadata_hash_hex = metadataHashHex;
    return this.callTool("build_set_agent_uri", args);
  }
}
