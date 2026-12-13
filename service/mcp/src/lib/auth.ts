const BEARER_PREFIX = "Bearer ";

/**
 * Constant-time string comparison using UTF-8 byte comparison to avoid
 * leaking token length or prefix timing information.
 */
function timingSafeCompare(a: string, b: string): boolean {
	const encoder = new TextEncoder();
	const bytesA = encoder.encode(a);
	const bytesB = encoder.encode(b);

	const maxLength = Math.max(bytesA.length, bytesB.length);
	let diff = bytesA.length ^ bytesB.length;

	for (let i = 0; i < maxLength; i++) {
		const byteA = bytesA[i] ?? 0;
		const byteB = bytesB[i] ?? 0;
		diff |= byteA ^ byteB;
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
	if (!providedToken) {
		return false;
	}

	return timingSafeCompare(providedToken, expectedToken);
}
