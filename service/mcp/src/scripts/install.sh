#!/bin/sh
# mcp-kyosuke (Engineering Remote MCP), Hooks & Agent Skills One-Liner Installer
# Supports: Antigravity (agy), Claude Code (claude), OpenAI Codex CLI (codex)
#
# Usage:
#   curl -fsSL __MCP_URL__/install.sh | sh
#   curl -fsSL __MCP_URL__/install.sh | sh -s -- --with-skills
#   curl -fsSL __MCP_URL__/install.sh | sh -s -- --skills-only
#   curl -fsSL __MCP_URL__/install.sh | sh -s -- --target all --scope global
#   curl -fsSL __MCP_URL__/install.sh | sh -s -- --target agy,claude,codex --dry-run
#   curl -fsSL __MCP_URL__/install.sh | sh -s -- --uninstall
set -eu

MCP_URL="${KYOSUKE_MCP_URL:-__MCP_URL__}"
DEFAULT_SKILL_NAMES="__SKILL_NAMES__"
TARGETS="all"
SCOPE="global"
DRY_RUN=0
UNINSTALL=0
WITH_SKILLS=0
SKILLS_ONLY=0

usage() {
	cat <<'EOF'
mcp-kyosuke Engineering MCP, Hooks & Agent Skills Installer

Options:
  --target <list>     all (default) or comma-separated: agy, claude, codex
  --scope <scope>     global (default) or workspace
  --url <base_url>    Override MCP base URL (default: __MCP_URL__)
  --with-skills       Also install/uninstall Agent Skills (kk-*) alongside MCP & Hooks
  --skills-only       Install/uninstall only Agent Skills (kk-*) without touching MCP or Hooks
  --dry-run           Preview planned changes without writing files
  --uninstall         Remove kyosuke MCP, hook, and/or skill entries cleanly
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
		--with-skills)
			WITH_SKILLS=1
			shift
			;;
		--skills-only)
			SKILLS_ONLY=1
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

if [ "${WITH_SKILLS}" -eq 1 ] && [ "${SKILLS_ONLY}" -eq 1 ]; then
	printf 'Cannot combine --with-skills and --skills-only\n' >&2
	exit 1
fi

MCP_URL="${MCP_URL%/}"
MCP_ENDPOINT="${MCP_URL}/mcp"
HOOK_DIR="${HOME}/.kyosuke/hooks"
HOOK_SCRIPT="${HOOK_DIR}/session-start.sh"
CODEX_DIR="${CODEX_HOME:-${HOME}/.codex}"
MANAGE_MCP_HOOKS=1
MANAGE_SKILLS=0
if [ "${SKILLS_ONLY}" -eq 1 ]; then
	MANAGE_MCP_HOOKS=0
	MANAGE_SKILLS=1
elif [ "${WITH_SKILLS}" -eq 1 ]; then
	MANAGE_SKILLS=1
fi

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

# Pick safe JSON/TOML/Skills patch runtime (python3 preferred, node fallback)
PATCH_RUNTIME=""
if command -v python3 >/dev/null 2>&1; then
	PATCH_RUNTIME="python3"
elif command -v node >/dev/null 2>&1; then
	PATCH_RUNTIME="node"
else
	printf '[kyosuke-mcp] Error: python3 or node is required to safely merge config files and install skills.\n' >&2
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

SKILL_DIRS=""
add_skill_dir() {
	dir="$1"
	case "|${SKILL_DIRS}|" in
		*"|${dir}|"*) return 0 ;;
		*)
			if [ -z "${SKILL_DIRS}" ]; then
				SKILL_DIRS="${dir}"
			else
				SKILL_DIRS="${SKILL_DIRS}|${dir}"
			fi
			;;
	esac
}

sync_skills() {
	action="$1"
	if [ -z "${SKILL_DIRS}" ]; then
		return 0
	fi

	if [ "${DRY_RUN}" -eq 1 ]; then
		OLD_IFS="${IFS}"
		IFS="|"
		for dir in ${SKILL_DIRS}; do
			log "[dry-run] ${action} skills (${DEFAULT_SKILL_NAMES}) -> ${dir}"
		done
		IFS="${OLD_IFS}"
		return 0
	fi

	if [ "${PATCH_RUNTIME}" = "python3" ]; then
		K_ACTION="${action}" \
		K_BASE_URL="${MCP_URL}" \
		K_SKILL_DIRS="${SKILL_DIRS}" \
		K_DEFAULT_SKILLS="${DEFAULT_SKILL_NAMES}" \
		python3 -c '
import hashlib, io, json, os, re, shutil, tarfile, urllib.parse, urllib.request

action = os.environ["K_ACTION"]
base_url = os.environ["K_BASE_URL"].rstrip("/")
target_dirs = [d for d in os.environ["K_SKILL_DIRS"].split("|") if d]
fallback_names = [n for n in os.environ["K_DEFAULT_SKILLS"].split() if n]
name_re = re.compile(r"^[a-z0-9](?:[a-z0-9]|-(?!-))*[a-z0-9]$|^[a-z0-9]$")

def is_safe_rel_path(rel_path):
    if not rel_path or rel_path.startswith("/") or "\\" in rel_path or "\x00" in rel_path:
        return False
    return all(seg not in ("", ".", "..") for seg in rel_path.split("/"))

def fetch_bytes(url):
    req = urllib.request.Request(url, headers={"User-Agent": "kyosuke-skills-installer/1.0"})
    with urllib.request.urlopen(req, timeout=15) as resp:
        return resp.read()

index_url = f"{base_url}/.well-known/agent-skills/index.json"

if action == "uninstall":
    names = list(fallback_names)
    try:
        idx = json.loads(fetch_bytes(index_url).decode("utf-8"))
        for entry in idx.get("skills", []):
            n = entry.get("name", "")
            if isinstance(n, str) and name_re.match(n) and n not in names:
                names.append(n)
    except Exception:
        pass
    removed_names = ", ".join(names)
    for target_dir in target_dirs:
        for name in names:
            if not name_re.match(name):
                continue
            dest = os.path.join(target_dir, name)
            if os.path.isdir(dest):
                shutil.rmtree(dest)
        print(f"[kyosuke-mcp] uninstall skills ({removed_names}) -> {target_dir}")
else:
    index = json.loads(fetch_bytes(index_url).decode("utf-8"))
    skills = index.get("skills")
    if not isinstance(skills, list) or not skills:
        raise RuntimeError("No skills found in discovery index")

    downloaded = []
    for entry in skills:
        name = entry.get("name", "")
        entry_type = entry.get("type", "")
        url = entry.get("url", "")
        expected_digest = entry.get("digest", "")
        if not isinstance(name, str) or not name_re.match(name):
            raise RuntimeError(f"Unsafe skill name: {name!r}")
        if entry_type not in ("archive", "skill-md"):
            raise RuntimeError(f"Unsupported skill type for {name}: {entry_type!r}")
        if not isinstance(expected_digest, str) or not expected_digest.startswith("sha256:"):
            raise RuntimeError(f"Invalid digest for {name}")
        resolved_url = urllib.parse.urljoin(index_url, url)
        if not resolved_url.startswith(("http://", "https://")):
            raise RuntimeError(f"Rejected unsupported URL scheme for {name}: {resolved_url}")
        raw_bytes = fetch_bytes(resolved_url)
        actual_digest = "sha256:" + hashlib.sha256(raw_bytes).hexdigest()
        if actual_digest != expected_digest:
            raise RuntimeError(f"Digest mismatch for {name}: expected {expected_digest}, got {actual_digest}")

        files = {}
        if entry_type == "skill-md":
            files["SKILL.md"] = raw_bytes
        else:
            with tarfile.open(fileobj=io.BytesIO(raw_bytes), mode="r:gz") as tf:
                for member in tf.getmembers():
                    if member.isdir():
                        continue
                    if not member.isreg():
                        raise RuntimeError(f"Rejected non-regular archive entry in {name}: {member.name}")
                    rel_path = member.name[2:] if member.name.startswith("./") else member.name
                    if not is_safe_rel_path(rel_path):
                        raise RuntimeError(f"Rejected unsafe archive path in {name}: {member.name}")
                    extracted = tf.extractfile(member)
                    if extracted is None:
                        raise RuntimeError(f"Failed to read archive entry in {name}: {member.name}")
                    files[rel_path] = extracted.read()
        if "SKILL.md" not in files:
            raise RuntimeError(f"Skill archive {name} is missing SKILL.md at root")
        downloaded.append((name, files))

    pid = os.getpid()
    for target_dir in target_dirs:
        os.makedirs(target_dir, exist_ok=True)
        for name, files in downloaded:
            tmp_dir = os.path.join(target_dir, f".{name}.tmp.{pid}")
            dest_dir = os.path.join(target_dir, name)
            if os.path.exists(tmp_dir):
                shutil.rmtree(tmp_dir)
            os.makedirs(tmp_dir, exist_ok=True)
            for rel_path, content in files.items():
                out_path = os.path.join(tmp_dir, rel_path)
                os.makedirs(os.path.dirname(out_path), exist_ok=True)
                with open(out_path, "wb") as f:
                    f.write(content)
            if os.path.exists(dest_dir):
                shutil.rmtree(dest_dir)
            os.replace(tmp_dir, dest_dir)
        installed_names = ", ".join(n for n, _ in downloaded)
        print(f"[kyosuke-mcp] install skills ({installed_names}) -> {target_dir}")
'
	else
		K_ACTION="${action}" \
		K_BASE_URL="${MCP_URL}" \
		K_SKILL_DIRS="${SKILL_DIRS}" \
		K_DEFAULT_SKILLS="${DEFAULT_SKILL_NAMES}" \
		node -e '
const crypto = require("crypto");
const fs = require("fs");
const path = require("path");
const zlib = require("zlib");

const action = process.env.K_ACTION;
const baseUrl = process.env.K_BASE_URL.replace(/\/+$/, "");
const targetDirs = process.env.K_SKILL_DIRS.split("|").filter(Boolean);
const fallbackNames = process.env.K_DEFAULT_SKILLS.split(/\s+/).filter(Boolean);
const nameRe = /^[a-z0-9](?:[a-z0-9]|-(?!-))*[a-z0-9]$|^[a-z0-9]$/;
const indexUrl = `${baseUrl}/.well-known/agent-skills/index.json`;

function isSafeRelPath(relPath) {
  if (!relPath || relPath.startsWith("/") || relPath.includes("\\") || relPath.includes("\0")) return false;
  return relPath.split("/").every((seg) => seg !== "" && seg !== "." && seg !== "..");
}

function readCString(buf, start, len) {
  const slice = buf.subarray(start, start + len);
  const zero = slice.indexOf(0);
  return slice.subarray(0, zero >= 0 ? zero : len).toString("utf8");
}

function extractTarGz(gzBytes, skillName) {
  const tar = zlib.gunzipSync(gzBytes);
  const files = {};
  let offset = 0;
  while (offset + 512 <= tar.length) {
    const header = tar.subarray(offset, offset + 512);
    if (header.every((b) => b === 0)) break;
    const rawName = readCString(header, 0, 100);
    const prefix = readCString(header, 345, 155);
    const fullName = prefix ? `${prefix}/${rawName}` : rawName;
    const sizeOctal = readCString(header, 124, 12).trim();
    const size = sizeOctal ? parseInt(sizeOctal, 8) : 0;
    const typeFlag = header[156];
    offset += 512;
    const dataEnd = offset + size;
    if (!Number.isFinite(size) || size < 0 || dataEnd > tar.length) {
      throw new Error(`Corrupt tar entry in ${skillName}: ${fullName}`);
    }
    if (typeFlag === 0x35) {
      // directory entry
    } else if (typeFlag === 0x30 || typeFlag === 0x00) {
      const relPath = fullName.startsWith("./") ? fullName.slice(2) : fullName;
      if (!isSafeRelPath(relPath)) {
        throw new Error(`Rejected unsafe archive path in ${skillName}: ${fullName}`);
      }
      files[relPath] = Buffer.from(tar.subarray(offset, dataEnd));
    } else {
      throw new Error(`Rejected non-regular archive entry in ${skillName}: ${fullName}`);
    }
    const padded = Math.ceil(size / 512) * 512;
    offset += padded;
  }
  return files;
}

async function fetchBuffer(url) {
  const res = await fetch(url, { headers: { "User-Agent": "kyosuke-skills-installer/1.0" } });
  if (!res.ok) throw new Error(`HTTP ${res.status} fetching ${url}`);
  return Buffer.from(await res.arrayBuffer());
}

(async () => {
  if (action === "uninstall") {
    const names = [...fallbackNames];
    try {
      const idx = JSON.parse((await fetchBuffer(indexUrl)).toString("utf8"));
      for (const entry of idx.skills || []) {
        if (typeof entry.name === "string" && nameRe.test(entry.name) && !names.includes(entry.name)) {
          names.push(entry.name);
        }
      }
    } catch {}
    for (const targetDir of targetDirs) {
      for (const name of names) {
        if (!nameRe.test(name)) continue;
        const dest = path.join(targetDir, name);
        if (fs.existsSync(dest)) fs.rmSync(dest, { recursive: true, force: true });
      }
      console.log(`[kyosuke-mcp] uninstall skills (${names.join(", ")}) -> ${targetDir}`);
    }
    return;
  }

  const index = JSON.parse((await fetchBuffer(indexUrl)).toString("utf8"));
  if (!Array.isArray(index.skills) || index.skills.length === 0) {
    throw new Error("No skills found in discovery index");
  }

  const downloaded = [];
  for (const entry of index.skills) {
    const { name, type, url, digest } = entry;
    if (typeof name !== "string" || !nameRe.test(name)) {
      throw new Error(`Unsafe skill name: ${name}`);
    }
    if (type !== "archive" && type !== "skill-md") {
      throw new Error(`Unsupported skill type for ${name}: ${type}`);
    }
    if (typeof digest !== "string" || !digest.startsWith("sha256:")) {
      throw new Error(`Invalid digest for ${name}`);
    }
    const resolvedUrl = new URL(url, indexUrl).toString();
    if (!/^https?:\/\//.test(resolvedUrl)) {
      throw new Error(`Rejected unsupported URL scheme for ${name}: ${resolvedUrl}`);
    }
    const rawBytes = await fetchBuffer(resolvedUrl);
    const actualDigest = "sha256:" + crypto.createHash("sha256").update(rawBytes).digest("hex");
    if (actualDigest !== digest) {
      throw new Error(`Digest mismatch for ${name}: expected ${digest}, got ${actualDigest}`);
    }
    const files = type === "skill-md" ? { "SKILL.md": rawBytes } : extractTarGz(rawBytes, name);
    if (!Object.prototype.hasOwnProperty.call(files, "SKILL.md")) {
      throw new Error(`Skill archive ${name} is missing SKILL.md at root`);
    }
    downloaded.push({ name, files });
  }

  const pid = process.pid;
  for (const targetDir of targetDirs) {
    fs.mkdirSync(targetDir, { recursive: true });
    for (const { name, files } of downloaded) {
      const tmpDir = path.join(targetDir, `.${name}.tmp.${pid}`);
      const destDir = path.join(targetDir, name);
      if (fs.existsSync(tmpDir)) fs.rmSync(tmpDir, { recursive: true, force: true });
      fs.mkdirSync(tmpDir, { recursive: true });
      for (const [relPath, content] of Object.entries(files)) {
        const outPath = path.join(tmpDir, relPath);
        fs.mkdirSync(path.dirname(outPath), { recursive: true });
        fs.writeFileSync(outPath, content);
      }
      if (fs.existsSync(destDir)) fs.rmSync(destDir, { recursive: true, force: true });
      fs.renameSync(tmpDir, destDir);
    }
    console.log(`[kyosuke-mcp] install skills (${downloaded.map((s) => s.name).join(", ")}) -> ${targetDir}`);
  }
})().catch((err) => {
  console.error(`[kyosuke-mcp] Error: ${err && err.message ? err.message : err}`);
  process.exit(1);
});
'
	fi
}

ACTION="install"
if [ "${UNINSTALL}" -eq 1 ]; then
	ACTION="uninstall"
fi

log "mode=${ACTION} targets=${TARGETS} scope=${SCOPE} mcp_hooks=${MANAGE_MCP_HOOKS} skills=${MANAGE_SKILLS} url=${MCP_URL}"

if [ "${MANAGE_MCP_HOOKS}" -eq 1 ]; then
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
fi

if [ "${MANAGE_SKILLS}" -eq 1 ]; then
	if has_target "agy"; then
		if [ "${SCOPE}" = "global" ]; then
			add_skill_dir "${HOME}/.gemini/config/skills"
		else
			add_skill_dir "./.agents/skills"
		fi
	fi
	if has_target "claude"; then
		if [ "${SCOPE}" = "global" ]; then
			add_skill_dir "${HOME}/.claude/skills"
		else
			add_skill_dir "./.claude/skills"
		fi
	fi
	if has_target "codex"; then
		if [ "${SCOPE}" = "global" ]; then
			add_skill_dir "${HOME}/.agents/skills"
		else
			add_skill_dir "./.agents/skills"
		fi
	fi
	sync_skills "${ACTION}"
fi

if [ "${UNINSTALL}" -eq 0 ]; then
	if [ "${MANAGE_MCP_HOOKS}" -eq 1 ]; then
		log "done! If MCP_AUTH_TOKEN is enabled on the server, export it in your shell profile:"
		log '  export KYOSUKE_MCP_TOKEN="<your-token>"'
		if [ "${MCP_URL}" != "__MCP_URL__" ]; then
			log "  export KYOSUKE_MCP_URL=\"${MCP_URL}\""
		fi
	else
		log "done! Agent Skills installed."
	fi
else
	log "uninstall complete."
fi
