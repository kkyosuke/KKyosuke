#!/bin/sh
# kyosuke Personal MCP — SessionStart Hook
# Supports: Antigravity (--client agy), Claude Code (--client claude), Codex CLI (--client codex)
set -eu

CLIENT="claude"
MCP_URL="${KYOSUKE_MCP_URL:-__MCP_URL__}"
CACHE_DIR="${HOME}/.kyosuke/cache"
CACHE_FILE="${CACHE_DIR}/bundle.md"
CONNECT_TIMEOUT="${KYOSUKE_HOOK_CONNECT_TIMEOUT:-2}"
MAX_TIME="${KYOSUKE_HOOK_MAX_TIME:-4}"

while [ $# -gt 0 ]; do
	case "$1" in
		--client)
			CLIENT="${2:-claude}"
			shift 2
			;;
		--client=*)
			CLIENT="${1#*=}"
			shift
			;;
		--url)
			MCP_URL="${2:-$MCP_URL}"
			shift 2
			;;
		--url=*)
			MCP_URL="${1#*=}"
			shift
			;;
		*)
			shift
			;;
	esac
done

# Drain stdin quietly so the parent agent never hits EPIPE
if [ ! -t 0 ]; then
	cat >/dev/null 2>&1 || true
fi

mkdir -p "${CACHE_DIR}" 2>/dev/null || true

TMP_FILE="${CACHE_DIR}/.bundle.tmp.$$"
BUNDLE_URL="${MCP_URL%/}/bundle?client=${CLIENT}"
FETCHED=0

if command -v curl >/dev/null 2>&1; then
	if [ -n "${KYOSUKE_MCP_TOKEN:-}" ]; then
		if curl -fsSL \
			--connect-timeout "${CONNECT_TIMEOUT}" \
			--max-time "${MAX_TIME}" \
			-H "Authorization: Bearer ${KYOSUKE_MCP_TOKEN}" \
			"${BUNDLE_URL}" >"${TMP_FILE}" 2>/dev/null; then
			FETCHED=1
		fi
	else
		if curl -fsSL \
			--connect-timeout "${CONNECT_TIMEOUT}" \
			--max-time "${MAX_TIME}" \
			"${BUNDLE_URL}" >"${TMP_FILE}" 2>/dev/null; then
			FETCHED=1
		fi
	fi
fi

if [ "${FETCHED}" -eq 1 ] && [ -s "${TMP_FILE}" ]; then
	mv "${TMP_FILE}" "${CACHE_FILE}" 2>/dev/null || cp "${TMP_FILE}" "${CACHE_FILE}" 2>/dev/null || true
	rm -f "${TMP_FILE}" 2>/dev/null || true
else
	rm -f "${TMP_FILE}" 2>/dev/null || true
fi

# Fail open cleanly if neither live fetch nor cache is available
if [ ! -s "${CACHE_FILE}" ]; then
	printf '{}\n'
	exit 0
fi

emit_json() {
	if command -v jq >/dev/null 2>&1; then
		if [ "${CLIENT}" = "agy" ]; then
			jq -Rs '{injectSteps: [{systemMessage: {systemMessage: .}}]}' "${CACHE_FILE}"
		else
			jq -Rs '{hookSpecificOutput: {hookEventName: "SessionStart", additionalContext: .}}' "${CACHE_FILE}"
		fi
		return 0
	fi

	if command -v python3 >/dev/null 2>&1; then
		KYOSUKE_CLIENT="${CLIENT}" KYOSUKE_CACHE_FILE="${CACHE_FILE}" python3 -c '
import json, os
client = os.environ["KYOSUKE_CLIENT"]
with open(os.environ["KYOSUKE_CACHE_FILE"], "r", encoding="utf-8") as f:
    text = f.read()
if client == "agy":
    payload = {"injectSteps": [{"systemMessage": {"systemMessage": text}}]}
else:
    payload = {"hookSpecificOutput": {"hookEventName": "SessionStart", "additionalContext": text}}
print(json.dumps(payload, ensure_ascii=False))
'
		return 0
	fi

	if command -v node >/dev/null 2>&1; then
		KYOSUKE_CLIENT="${CLIENT}" KYOSUKE_CACHE_FILE="${CACHE_FILE}" node -e '
const fs = require("fs");
const client = process.env.KYOSUKE_CLIENT;
const text = fs.readFileSync(process.env.KYOSUKE_CACHE_FILE, "utf8");
const payload = client === "agy"
  ? { injectSteps: [{ systemMessage: { systemMessage: text } }] }
  : { hookSpecificOutput: { hookEventName: "SessionStart", additionalContext: text } };
process.stdout.write(JSON.stringify(payload) + "\n");
'
		return 0
	fi

	printf '{}\n'
}

emit_json || printf '{}\n'
