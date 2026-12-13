import type { Context } from "hono";
import { BEARER_REALM } from "../config/constants";

export const JSONRPC_ERROR_UNAUTHORIZED = -32001;
export const JSONRPC_ERROR_METHOD_NOT_ALLOWED = -32000;
export const UNAUTHORIZED_MESSAGE = "Unauthorized: valid Bearer token required";
export const MCP_ALLOWED_METHODS = "POST, OPTIONS";
export const BEARER_CHALLENGE = `Bearer realm="${BEARER_REALM}"`;

export interface JsonRpcErrorBody {
	jsonrpc: "2.0";
	error: {
		code: number;
		message: string;
	};
	id: null;
}

export function createJsonRpcErrorBody(
	code: number,
	message: string,
): JsonRpcErrorBody {
	return {
		jsonrpc: "2.0",
		error: { code, message },
		id: null,
	};
}

export function respondUnauthorizedJson(context: Context): Response {
	context.header("WWW-Authenticate", BEARER_CHALLENGE);
	return context.json({ error: UNAUTHORIZED_MESSAGE }, 401);
}

export function respondUnauthorizedJsonRpc(context: Context): Response {
	context.header("WWW-Authenticate", BEARER_CHALLENGE);
	return context.json(
		createJsonRpcErrorBody(JSONRPC_ERROR_UNAUTHORIZED, UNAUTHORIZED_MESSAGE),
		401,
	);
}

export function respondMethodNotAllowedJsonRpc(
	context: Context,
	message: string,
): Response {
	context.header("Allow", MCP_ALLOWED_METHODS);
	return context.json(
		createJsonRpcErrorBody(JSONRPC_ERROR_METHOD_NOT_ALLOWED, message),
		405,
	);
}
