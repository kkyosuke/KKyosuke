#!/bin/sh
# mcp-kyosuke (Engineering Remote MCP) & Hooks One-Liner Installer
# Supports: Antigravity (agy), Claude Code (claude), OpenAI Codex CLI (codex)
#
# Usage:
#   curl -fsSL __MCP_URL__/install.sh | sh
#   curl -fsSL __MCP_URL__/install.sh | sh -s -- --target all --scope global
#   curl -fsSL __MCP_URL__/install.sh | sh -s -- --target agy,claude,codex --dry-run
#   curl -fsSL __MCP_URL__/install.sh | sh -s -- --uninstall
set -eu

MCP_URL="${KYOSUKE_MCP_URL:-__MCP_URL__}"
TARGETS="all"
SCOPE="global"
DRY_RUN=0
UNINSTALL=0

usage() {
	cat <<'EOF'
mcp-kyosuke Engineering MCP & Hooks Installer

Options:
  --target <list>     all (default) or comma-separated: agy, claude, codex
  --scope <scope>     global (default) or workspace
  --url <base_url>    Override MCP base URL (default: __MCP_URL__)
  --dry-run           Preview planned changes without writing files
  --uninstall         Remove kyosuke MCP and hook entries cleanly
  -h, --help          Show this help
EOF
}

while [ $# -gt 0 ]; do
	case "$1" in
		--target)
			TARGETS="${2:-all}"
			shift 2
			;;
		--target=*)
			TARGETS="${1#*=}"
			shift
			;;
		--scope)
			SCOPE="${2:-global}"
			shift 2
			;;
		--scope=*)
			SCOPE="${1#*=}"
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
		--dry-run)
			DRY_RUN=1
			shift
			;;
		--uninstall)
			UNINSTALL=1
			shift
			;;
		-h|--help)
			usage
			exit 0
			;;
		*)
			printf 'Unknown option: %s\n' "$1" >&2
			usage >&2
			exit 1
			;;
	esac
done

case "${SCOPE}" in
	global|workspace) ;;
	*)
		printf 'Invalid --scope: %s (expected global or workspace)\n' "${SCOPE}" >&2
		exit 1
		;;
esac

MCP_URL="${MCP_URL%/}"
MCP_ENDPOINT="${MCP_URL}/mcp"
HOOK_DIR="${HOME}/.kyosuke/hooks"
HOOK_SCRIPT="${HOOK_DIR}/session-start.sh"
CODEX_DIR="${CODEX_HOME:-${HOME}/.codex}"

log() {
	printf '[kyosuke-mcp] %s\n' "$1"
}

has_target() {
	wanted="$1"
	if [ "${TARGETS}" = "all" ]; then
		return 0
	fi
	case ",${TARGETS}," in
		*",${wanted},"*) return 0 ;;
		*) return 1 ;;
	esac
}

# Pick safe JSON/TOML patch runtime (python3 preferred, node fallback)
PATCH_RUNTIME=""
if command -v python3 >/dev/null 2>&1; then
	PATCH_RUNTIME="python3"
elif command -v node >/dev/null 2>&1; then
	PATCH_RUNTIME="node"
else
	printf '[kyosuke-mcp] Error: python3 or node is required to safely merge config files.\n' >&2
	exit 1
fi

run_config_patch() {
	mode="$1"
	target_file="$2"
	action="$3"
	client_name="$4"

	if [ "${DRY_RUN}" -eq 1 ]; then
		log "[dry-run] ${action} ${mode} -> ${target_file}"
		return 0
	fi

	mkdir -p "$(dirname "${target_file}")"

	if [ "${PATCH_RUNTIME}" = "python3" ]; then
		K_MODE="${mode}" \
		K_FILE="${target_file}" \
		K_ACTION="${action}" \
		K_CLIENT="${client_name}" \
		K_ENDPOINT="${MCP_ENDPOINT}" \
		python3 -c '
import json, os, re

mode = os.environ["K_MODE"]
path = os.environ["K_FILE"]
action = os.environ["K_ACTION"]
client = os.environ["K_CLIENT"]
endpoint = os.environ["K_ENDPOINT"]
hook_cmd = "$HOME/.kyosuke/hooks/session-start.sh --client " + client

def load_json(p):
    if not os.path.exists(p):
        return {}
    with open(p, "r", encoding="utf-8") as f:
        raw = f.read().strip()
    return json.loads(raw) if raw else {}

def save_json(p, data):
    with open(p, "w", encoding="utf-8") as f:
        json.dump(data, f, indent=2, ensure_ascii=False)
        f.write("\n")

def upsert_session_start_group(groups, cmd):
    filtered = []
    for g in groups:
        if not isinstance(g, dict):
            filtered.append(g)
            continue
        hooks = g.get("hooks", [])
        if isinstance(hooks, list):
            kept = [h for h in hooks if not (isinstance(h, dict) and str(h.get("command", "")).find("session-start.sh --client " + client) >= 0)]
            if kept:
                g = dict(g)
                g["hooks"] = kept
                filtered.append(g)
        else:
            filtered.append(g)
    if action == "install":
        filtered.append({
            "matcher": "",
            "hooks": [{
                "type": "command",
                "command": cmd,
                "timeout": 10
            }]
        })
    return filtered

if mode == "agy_mcp":
    data = load_json(path)
    servers = data.setdefault("mcpServers", {})
    if action == "install":
        servers["kyosuke"] = {"url": endpoint}
    else:
        servers.pop("kyosuke", None)
    save_json(path, data)
elif mode == "agy_hooks":
    data = load_json(path)
    if action == "install":
        data["kyosuke-personal-mcp"] = {
            "SessionStart": [{
                "type": "command",
                "command": hook_cmd,
                "timeout": 10
            }]
        }
    else:
        data.pop("kyosuke-personal-mcp", None)
    save_json(path, data)
elif mode == "claude_mcp":
    data = load_json(path)
    servers = data.setdefault("mcpServers", {})
    if action == "install":
        servers["kyosuke"] = {
            "type": "http",
            "url": endpoint,
            "headers": {
                "Authorization": "Bearer ${KYOSUKE_MCP_TOKEN}"
            }
        }
    else:
        servers.pop("kyosuke", None)
    save_json(path, data)
elif mode in ("claude_hooks", "codex_hooks"):
    data = load_json(path)
    hooks = data.setdefault("hooks", {})
    existing = hooks.get("SessionStart", [])
    if not isinstance(existing, list):
        existing = []
    updated = upsert_session_start_group(existing, hook_cmd)
    if updated:
        hooks["SessionStart"] = updated
    else:
        hooks.pop("SessionStart", None)
    if not hooks and action == "uninstall":
        data.pop("hooks", None)
    save_json(path, data)
elif mode == "codex_toml":
    start_marker = "# >>> kyosuke-personal-mcp >>>"
    end_marker = "# <<< kyosuke-personal-mcp <<<"
    content = ""
    if os.path.exists(path):
        with open(path, "r", encoding="utf-8") as f:
            content = f.read()
    pattern = re.compile(r"\n?" + re.escape(start_marker) + r".*?" + re.escape(end_marker) + r"\n?", re.DOTALL)
    cleaned = pattern.sub("\n", content).strip()
    if action == "install":
        block = "\n".join([
            start_marker,
            "[mcp_servers.kyosuke]",
            f"url = \"{endpoint}\"",
            "bearer_token_env_var = \"KYOSUKE_MCP_TOKEN\"",
            end_marker
        ])
        new_content = (cleaned + "\n\n" + block + "\n") if cleaned else (block + "\n")
    else:
        new_content = (cleaned + "\n") if cleaned else ""
    with open(path, "w", encoding="utf-8") as f:
        f.write(new_content)
'
	else
		K_MODE="${mode}" \
		K_FILE="${target_file}" \
		K_ACTION="${action}" \
		K_CLIENT="${client_name}" \
		K_ENDPOINT="${MCP_ENDPOINT}" \
		node -e '
const fs = require("fs");
const mode = process.env.K_MODE;
const file = process.env.K_FILE;
const action = process.env.K_ACTION;
const client = process.env.K_CLIENT;
const endpoint = process.env.K_ENDPOINT;
const hookCmd = "$HOME/.kyosuke/hooks/session-start.sh --client " + client;

function loadJson(p) {
  if (!fs.existsSync(p)) return {};
  const raw = fs.readFileSync(p, "utf8").trim();
  return raw ? JSON.parse(raw) : {};
}

function saveJson(p, data) {
  fs.writeFileSync(p, JSON.stringify(data, null, 2) + "\n", "utf8");
}

function upsertSessionStart(groups) {
  const filtered = [];
  for (const g of groups) {
    if (!g || typeof g !== "object" || !Array.isArray(g.hooks)) {
      filtered.push(g);
      continue;
    }
    const kept = g.hooks.filter(
      (h) => !(h && typeof h === "object" && String(h.command || "").includes("session-start.sh --client " + client))
    );
    if (kept.length > 0) filtered.push({ ...g, hooks: kept });
  }
  if (action === "install") {
    filtered.push({
      matcher: "",
      hooks: [{ type: "command", command: hookCmd, timeout: 10 }]
    });
  }
  return filtered;
}

if (mode === "agy_mcp") {
  const data = loadJson(file);
  data.mcpServers = data.mcpServers || {};
  if (action === "install") data.mcpServers.kyosuke = { url: endpoint };
  else delete data.mcpServers.kyosuke;
  saveJson(file, data);
} else if (mode === "agy_hooks") {
  const data = loadJson(file);
  if (action === "install") {
    data["kyosuke-personal-mcp"] = {
      SessionStart: [{ type: "command", command: hookCmd, timeout: 10 }]
    };
  } else {
    delete data["kyosuke-personal-mcp"];
  }
  saveJson(file, data);
} else if (mode === "claude_mcp") {
  const data = loadJson(file);
  data.mcpServers = data.mcpServers || {};
  if (action === "install") {
    data.mcpServers.kyosuke = {
      type: "http",
      url: endpoint,
      headers: { Authorization: "Bearer ${KYOSUKE_MCP_TOKEN}" }
    };
  } else {
    delete data.mcpServers.kyosuke;
  }
  saveJson(file, data);
} else if (mode === "claude_hooks" || mode === "codex_hooks") {
  const data = loadJson(file);
  data.hooks = data.hooks || {};
  const existing = Array.isArray(data.hooks.SessionStart) ? data.hooks.SessionStart : [];
  const updated = upsertSessionStart(existing);
  if (updated.length > 0) data.hooks.SessionStart = updated;
  else delete data.hooks.SessionStart;
  if (Object.keys(data.hooks).length === 0 && action === "uninstall") delete data.hooks;
  saveJson(file, data);
} else if (mode === "codex_toml") {
  const startMarker = "# >>> kyosuke-personal-mcp >>>";
  const endMarker = "# <<< kyosuke-personal-mcp <<<";
  const content = fs.existsSync(file) ? fs.readFileSync(file, "utf8") : "";
  const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const re = new RegExp("\\n?" + esc(startMarker) + "[\\s\\S]*?" + esc(endMarker) + "\\n?", "g");
  const cleaned = content.replace(re, "\n").trim();
  let out;
  if (action === "install") {
    const block = [
      startMarker,
      "[mcp_servers.kyosuke]",
      `url = "${endpoint}"`,
      `bearer_token_env_var = "KYOSUKE_MCP_TOKEN"`,
      endMarker
    ].join("\n");
    out = cleaned ? `${cleaned}\n\n${block}\n` : `${block}\n`;
  } else {
    out = cleaned ? `${cleaned}\n` : "";
  }
  fs.writeFileSync(file, out, "utf8");
}
'
	fi

	log "${action} ${mode} -> ${target_file}"
}

install_hook_script() {
	if [ "${UNINSTALL}" -eq 1 ]; then
		if [ "${DRY_RUN}" -eq 1 ]; then
			log "[dry-run] remove ${HOOK_SCRIPT}"
		else
			rm -f "${HOOK_SCRIPT}"
			log "removed ${HOOK_SCRIPT}"
		fi
		return 0
	fi

	if [ "${DRY_RUN}" -eq 1 ]; then
		log "[dry-run] write ${HOOK_SCRIPT} (executable)"
		return 0
	fi

	mkdir -p "${HOOK_DIR}"
	cat <<'__KYOSUKE_SESSION_START_SCRIPT__' >"${HOOK_SCRIPT}"
__SESSION_START_SCRIPT__
__KYOSUKE_SESSION_START_SCRIPT__
	chmod +x "${HOOK_SCRIPT}"
	log "installed hook script -> ${HOOK_SCRIPT}"
}

ACTION="install"
if [ "${UNINSTALL}" -eq 1 ]; then
	ACTION="uninstall"
fi

log "mode=${ACTION} targets=${TARGETS} scope=${SCOPE} url=${MCP_URL}"

install_hook_script

# 1. Antigravity (Agy)
if has_target "agy"; then
	if [ "${SCOPE}" = "global" ]; then
		run_config_patch "agy_mcp" "${HOME}/.gemini/config/mcp_config.json" "${ACTION}" "agy"
		run_config_patch "agy_hooks" "${HOME}/.gemini/config/hooks.json" "${ACTION}" "agy"
	else
		run_config_patch "agy_hooks" "./.agents/hooks.json" "${ACTION}" "agy"
		log "note: Antigravity MCP servers are configured globally (~/.gemini/config/mcp_config.json)."
	fi
fi

# 2. Claude Code
if has_target "claude"; then
	if [ "${SCOPE}" = "global" ]; then
		run_config_patch "claude_mcp" "${HOME}/.claude.json" "${ACTION}" "claude"
		run_config_patch "claude_hooks" "${HOME}/.claude/settings.json" "${ACTION}" "claude"
	else
		run_config_patch "claude_mcp" "./.mcp.json" "${ACTION}" "claude"
		run_config_patch "claude_hooks" "./.claude/settings.json" "${ACTION}" "claude"
	fi
fi

# 3. OpenAI Codex CLI
if has_target "codex"; then
	if [ "${SCOPE}" = "global" ]; then
		run_config_patch "codex_toml" "${CODEX_DIR}/config.toml" "${ACTION}" "codex"
		run_config_patch "codex_hooks" "${CODEX_DIR}/hooks.json" "${ACTION}" "codex"
	else
		run_config_patch "codex_toml" "./.codex/config.toml" "${ACTION}" "codex"
		run_config_patch "codex_hooks" "./.codex/hooks.json" "${ACTION}" "codex"
	fi
fi

if [ "${UNINSTALL}" -eq 0 ]; then
	log "done! If MCP_AUTH_TOKEN is enabled on the server, export it in your shell profile:"
	log '  export KYOSUKE_MCP_TOKEN="<your-token>"'
	if [ "${MCP_URL}" != "__MCP_URL__" ]; then
		log "  export KYOSUKE_MCP_URL=\"${MCP_URL}\""
	fi
else
	log "uninstall complete."
fi
