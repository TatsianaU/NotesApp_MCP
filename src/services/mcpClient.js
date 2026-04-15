import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";

let client;
let toolsCache = [];
let connected = false;

function parseServerArgs(rawValue) {
  if (!rawValue) {
    return [];
  }

  try {
    const parsed = JSON.parse(rawValue);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return rawValue
      .split(" ")
      .map((part) => part.trim())
      .filter(Boolean);
  }
}

export async function initMcpClient() {
  if (connected) {
    return client;
  }

  const command = process.env.MCP_SERVER_COMMAND || "npx";
  const args = parseServerArgs(
    process.env.MCP_SERVER_ARGS || "-y @modelcontextprotocol/server-filesystem .",
  );

  const transport = new StdioClientTransport({
    command,
    args,
    env: process.env,
  });

  client = new Client(
    {
      name: "notes-mvp-client",
      version: "1.0.0",
    },
    {
      capabilities: {
        tools: {},
      },
    },
  );

  await client.connect(transport);
  connected = true;

  const response = await client.listTools();
  toolsCache = response.tools ?? [];

  return client;
}

export async function getAvailableTools() {
  await initMcpClient();
  return toolsCache.map((tool) => tool.name);
}

export async function callTool(toolName, args = {}) {
  await initMcpClient();

  const result = await client.callTool({
    name: toolName,
    arguments: args,
  });

  if (result.isError) {
    const text = (result.content || [])
      .map((item) => item.text || "")
      .join("\n")
      .trim();

    throw new Error(text || `MCP tool ${toolName} returned an error`);
  }

  return result;
}
