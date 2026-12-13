import { normalizeTextAsset } from "../../../shared/text-asset";
import { stripTrailingSlashes } from "../../../shared/url";
import serverInstructionsDoc from "../persona/instructions.md" with {
	type: "text",
};
import personaDoc from "../persona/persona.md" with { type: "text" };
import installScriptTemplate from "../scripts/install.sh" with { type: "text" };
import sessionStartScriptTemplate from "../scripts/session-start.sh" with {
	type: "text",
};

const MCP_URL_PLACEHOLDER = "__MCP_URL__";
const SESSION_START_SCRIPT_PLACEHOLDER = "__SESSION_START_SCRIPT__";

export const PERSONA_CONTENT = normalizeTextAsset(personaDoc);
export const SERVER_INSTRUCTIONS = normalizeTextAsset(serverInstructionsDoc);

const RAW_INSTALL_SCRIPT = normalizeTextAsset(installScriptTemplate);
const RAW_SESSION_START_SCRIPT = normalizeTextAsset(sessionStartScriptTemplate);

export function renderSessionStartScript(mcpUrl: string): string {
	const normalizedUrl = stripTrailingSlashes(mcpUrl);
	return RAW_SESSION_START_SCRIPT.replaceAll(
		MCP_URL_PLACEHOLDER,
		normalizedUrl,
	);
}

export function renderInstallScript(mcpUrl: string): string {
	const normalizedUrl = stripTrailingSlashes(mcpUrl);
	const embeddedSessionScript =
		renderSessionStartScript(normalizedUrl).trimEnd();
	return RAW_INSTALL_SCRIPT.replaceAll(
		MCP_URL_PLACEHOLDER,
		normalizedUrl,
	).replace(SESSION_START_SCRIPT_PLACEHOLDER, embeddedSessionScript);
}
