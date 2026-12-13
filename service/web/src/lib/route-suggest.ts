export interface RouteCandidate {
	path: string;
	label: string;
	category: string;
}

export interface RouteSuggestion {
	candidate: RouteCandidate;
	similarity: number;
}

export function normalizePathForMatch(rawPath: string): string {
	const withoutQuery = rawPath.split(/[?#]/, 1)[0] ?? "";
	const collapsed = withoutQuery
		.trim()
		.toLowerCase()
		.replace(/\/+/g, "/")
		.replace(/\/$/, "");
	return collapsed || "/";
}

export function computeLevenshteinDistance(a: string, b: string): number {
	if (a === b) return 0;
	if (a.length === 0) return b.length;
	if (b.length === 0) return a.length;

	let previous = Array.from({ length: b.length + 1 }, (_, idx) => idx);
	for (let i = 1; i <= a.length; i++) {
		const current = new Array<number>(b.length + 1);
		current[0] = i;
		for (let j = 1; j <= b.length; j++) {
			const cost = a[i - 1] === b[j - 1] ? 0 : 1;
			const deletion = (previous[j] ?? 0) + 1;
			const insertion = (current[j - 1] ?? 0) + 1;
			const substitution = (previous[j - 1] ?? 0) + cost;
			current[j] = Math.min(deletion, insertion, substitution);
		}
		previous = current;
	}
	return previous[b.length] ?? 0;
}

function similarityRatio(a: string, b: string): number {
	const maxLen = Math.max(a.length, b.length);
	if (maxLen === 0) return 1;
	return Math.max(0, 1 - computeLevenshteinDistance(a, b) / maxLen);
}

export function computePathSimilarity(
	requestedPath: string,
	candidatePath: string,
): number {
	const left = normalizePathForMatch(requestedPath);
	const right = normalizePathForMatch(candidatePath);
	if (left === right) return 100;

	const fullScore = similarityRatio(left, right);
	const leftLast = left.split("/").filter(Boolean).at(-1) ?? "";
	const rightLast = right.split("/").filter(Boolean).at(-1) ?? "";
	const segmentScore =
		leftLast && rightLast ? similarityRatio(leftLast, rightLast) : 0;

	const blended = Math.max(fullScore, fullScore * 0.55 + segmentScore * 0.45);
	return Math.round(blended * 100);
}

const MAX_SUGGEST_PATH_LENGTH = 160;

export function suggestClosestRoute(
	requestedPath: string,
	candidates: readonly RouteCandidate[],
	minSimilarity = 50,
): RouteSuggestion | null {
	if (requestedPath.length > MAX_SUGGEST_PATH_LENGTH * 2) {
		return null;
	}
	const normalized = normalizePathForMatch(requestedPath);
	if (normalized === "/" || normalized.length > MAX_SUGGEST_PATH_LENGTH) {
		return null;
	}

	let best: RouteSuggestion | null = null;
	for (const candidate of candidates) {
		const score = computePathSimilarity(normalized, candidate.path);
		if (score >= minSimilarity && (!best || score > best.similarity)) {
			best = { candidate, similarity: score };
		}
	}
	return best;
}
