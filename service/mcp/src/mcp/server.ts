import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import {
	DEFAULT_MCP_URL,
	SERVER_NAME,
	SERVER_VERSION,
} from "../config/constants";
import { SERVER_INSTRUCTIONS } from "../data/documents";
import { registerPrompts } from "./prompts";
import { registerResources } from "./resources";
import { registerTools } from "./tools";

export function createMcpServer(mcpUrl: string = DEFAULT_MCP_URL): McpServer {
	const server = new McpServer(
		{
			name: SERVER_NAME,
			version: SERVER_VERSION,
		},
		{
			instructions: SERVER_INSTRUCTIONS,
			capabilities: {
				prompts: {},
				tools: {},
				resources: {},
			},
		},
	);

	registerPrompts(server);
	registerTools(server, mcpUrl);
	registerResources(server);

	return server;
}
