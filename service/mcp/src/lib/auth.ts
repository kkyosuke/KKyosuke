const BEARER_PREFIX = "Bearer ";

/**
 * Constant-time string comparison using UTF-8 byte comparison to avoid
 * leaking token length or prefix timing information.
 */
export function timingSafeCompare(left: string, right: string): boolean {
	const encoder = new TextEncoder();
	const leftBytes = encoder.encode(left);
	const rightBytes = encoder.encode(right);

	const maxLength = Math.max(leftBytes.length, rightBytes.length);
	let diff = leftBytes.length ^ rightBytes.length;

	for (let index = 0; index < maxLength; index++) {
		const leftByte = leftBytes[index] ?? 0;
		const rightByte = rightBytes[index] ?? 0;
		diff |= leftByte ^ rightByte;
	}

	return diff === 0;
}

export function isAuthorizedRequest(
	authorizationHeader: string | undefined,
	expectedToken: string | undefined,
): boolean {
	if (!expectedToken) {
		return true;
	}

	if (!authorizationHeader?.startsWith(BEARER_PREFIX)) {
		return false;
	}

	const providedToken = authorizationHeader.slice(BEARER_PREFIX.length).trim();
	return timingSafeCompare(providedToken, expectedToken);
}
