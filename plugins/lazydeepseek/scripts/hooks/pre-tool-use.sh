#!/usr/bin/env bash
# pre-tool-use.sh — DeepSeek Harness PreToolUse hook: block dangerous operations.
# Applies LazyDeepSeek's host-neutral deny policy to Write/Edit/Bash.
#
# DeepSeek Harness output contract: to DENY, exit with code 2 and print the reason to
# stderr; otherwise exit 0 and print NOTHING on stdout (any stdout is parsed
# as strict JSON, so diagnostics must go to stderr).
set -uo pipefail
export LC_ALL=C

# --- Read event JSON from stdin defensively (cap input at 1 MiB) ---
deny() {
    echo "LazyDeepSeek policy denial: $1" >&2
    exit 2
}
if INPUT=$(python3 -c '
import json, sys
raw = sys.stdin.buffer.read(1048577)
if len(raw) > 1048576:
    sys.exit(3)
try:
    event = json.loads(raw)
except (ValueError, UnicodeDecodeError, RecursionError):
    sys.exit(2)
if not isinstance(event, dict) or not isinstance(event.get("tool_name"), str):
    sys.exit(2)
if event["tool_name"].lower() in ("write", "edit", "apply_patch", "bash", "shell", "runcommand", "executecommand") and not isinstance(event.get("tool_input"), dict):
    sys.exit(2)
sys.stdout.write(json.dumps(event, separators=(",", ":")))
' 2>/dev/null); then
    :
else
    status=$?
    if [ "$status" -eq 3 ]; then
        deny "Hook input exceeds the 1 MiB policy limit."
    fi
    deny "Hook input is malformed or missing a mutating tool payload."
fi
TOOL_NAME=$(printf '%s' "$INPUT" | python3 -c "import sys,json; d=json.load(sys.stdin); print(d.get('tool_name',''))" 2>/dev/null || echo "")
# dsh tool names are lowercase (M0 probe discovery #1); this policy is written
# against the canonical capitalized form, so normalize aliases up front.
case "$TOOL_NAME" in
    write) TOOL_NAME=Write ;;
    edit) TOOL_NAME=Edit ;;
    bash) TOOL_NAME=Bash ;;
    Shell|RunCommand|ExecuteCommand) TOOL_NAME=Bash ;;
esac
TOOL_INPUT=$(printf '%s' "$INPUT" | python3 -c "import sys,json; d=json.load(sys.stdin); print(json.dumps(d.get('tool_input',{})))" 2>/dev/null || echo "{}")

# Enforce role-scoped writes when the host supplies agent identity.
ROLE_WRITE_DENIED=$(printf '%s' "$INPUT" | python3 -c '
import json, os, sys
try:
    event = json.load(sys.stdin)
except (ValueError, TypeError):
    raise SystemExit(0)
roles = {event[key].strip().lower() for key in ("agent_type", "agent_type_name", "agent_name", "subagent_type") if isinstance(event.get(key), str)}
restricted = roles & {"lazydeepseek-verifier", "lazydeepseek-orchestrator"}
if len(restricted) > 1:
    print("deny")
    raise SystemExit(0)
role = next(iter(restricted), "")
tool = event.get("tool_name")
if isinstance(tool, str):
    # dsh delivers lowercase tool names (M0 probe discovery #1).
    tool = {"write": "Write", "edit": "Edit", "bash": "Bash"}.get(tool, tool)
if tool not in ("Write", "Edit", "apply_patch", "Bash", "Shell", "RunCommand", "ExecuteCommand"):
    raise SystemExit(0)
if not role:
    if os.environ.get("LAZYDEEPSEEK_RESTRICTED_RUN") == "1":
        print("deny")
    raise SystemExit(0)
if tool in ("apply_patch", "Bash", "Shell", "RunCommand", "ExecuteCommand"):
    print("deny")
    raise SystemExit(0)
tool_input = event.get("tool_input")
if not isinstance(tool_input, dict):
    print("deny")
    raise SystemExit(0)
path = next((tool_input.get(key) for key in ("file_path", "path", "filePath") if isinstance(tool_input.get(key), str)), "")
cwd = event.get("cwd") if isinstance(event.get("cwd"), str) else os.getcwd()
root = os.path.realpath(os.path.join(cwd, ".lazydeepseek"))
target = os.path.realpath(os.path.join(cwd, path)) if path else ""
inside = target.startswith(root + os.sep)
if os.path.islink(os.path.join(cwd, ".lazydeepseek")):
    print("deny")
    raise SystemExit(0)
if role == "lazydeepseek-orchestrator":
    relative = os.path.relpath(target, root).split(os.sep) if inside else []
    verifier_report = len(relative) == 4 and relative[0] == "runs" and relative[2] == "evidence" and relative[3].endswith(".verification.md")
    allowed = inside and not verifier_report
else:
    relative = os.path.relpath(target, root).split(os.sep) if inside else []
    allowed = tool == "Write" and len(relative) == 4 and relative[0] == "runs" and relative[2] == "evidence" and relative[3].endswith(".verification.md")
    if allowed:
        active_runs = []
        try:
            for entry in os.scandir(os.path.join(root, "runs")):
                state_path = os.path.join(entry.path, "state.json")
                if not entry.is_dir(follow_symlinks=False) or os.path.islink(state_path):
                    continue
                try:
                    with open(state_path, encoding="utf-8") as state_file:
                        status = json.load(state_file).get("status")
                except (OSError, ValueError, TypeError, AttributeError):
                    continue
                if status in ("active", "paused", "created", "planning", "executing", "blocked", "verifying", "reviewing"):
                    active_runs.append(entry.name)
        except OSError:
            pass
        allowed = active_runs == [relative[1]] and (not isinstance(event.get("run_id"), str) or event["run_id"] == relative[1])
if not allowed:
    print("deny")
' 2>/dev/null || true)
if [ -n "$ROLE_WRITE_DENIED" ]; then
    deny "Agent write is outside its permitted run-state or verification-report path."
fi

# --- DENY: Secret-like paths ---
SECRET_PATTERNS=(
    '.env' '.env.local' '.env.production' '.env.staging'
    'credentials.json' 'service-account.json' 'private.key' 'id_rsa'
    '.aws/credentials' '.ssh/id_' '.netrc' '.npmrc'
    'secrets.yml' 'secrets.yaml' 'config/secrets'
)

if [ "$TOOL_NAME" = "Write" ] || [ "$TOOL_NAME" = "Edit" ] || [ "$TOOL_NAME" = "apply_patch" ]; then
    STRUCTURED_SECRET_PATTERN=$(printf '%s' "$INPUT" | python3 -c '
import json
import sys

try:
    event = json.load(sys.stdin)
    tool_input = event.get("tool_input")
except (json.JSONDecodeError, AttributeError):
    tool_input = None

if not isinstance(tool_input, dict):
    raise SystemExit(0)

patterns = (
    ".env", ".env.local", ".env.production", ".env.staging",
    "credentials.json", "service-account.json", "private.key", "id_rsa",
    ".aws/credentials", ".ssh/id_", ".netrc", ".npmrc",
    "secrets.yml", "secrets.yaml", "config/secrets",
)

def components(path):
    normalized = []
    for component in path.replace("\\", "/").split("/"):
        if not component or component == ".":
            continue
        if component == "..":
            if normalized:
                normalized.pop()
            continue
        normalized.append(component)
    return normalized

def matches(path_components, pattern):
    pattern_components = pattern.split("/")
    limit = len(path_components) - len(pattern_components) + 1
    for start in range(max(limit, 0)):
        candidate = path_components[start:start + len(pattern_components)]
        if all(
            actual.startswith(expected) if expected == "id_" else actual == expected
            for actual, expected in zip(candidate, pattern_components)
        ):
            return True
    return False

if event.get("tool_name") == "apply_patch":
    patch = tool_input.get("input")
    lines = patch.strip().split("\n") if isinstance(patch, str) else []
    if len(lines) >= 4 and lines[0].strip() in ("<<EOF", "<<\x27EOF\x27", "<<\"EOF\"") and lines[-1].endswith("EOF"):
        lines = lines[1:-1]
    if len(lines) < 2 or lines[0].strip() != "*** Begin Patch" or lines[-1].strip() != "*** End Patch":
        raise SystemExit(2)
    headers = ("*** Add File: ", "*** Update File: ", "*** Delete File: ")
    paths = []
    updating = False
    for line in lines[1:-1]:
        # The host trims both ends outside updates. Within an update,
        # leading spaces identify context lines rather than headers.
        header = line.rstrip() if updating else line.strip()
        operation = next((item for item in headers if header.startswith(item)), None)
        if operation:
            paths.append(header[len(operation):].strip())
            updating = operation == "*** Update File: "
        elif updating and header.startswith("*** Move to: "):
            paths.append(header[len("*** Move to: "):].strip())
    if not paths or any(not path for path in paths):
        raise SystemExit(2)
else:
    paths = [tool_input.get(field) for field in ("path", "file_path", "filePath", "filename", "fileName")]

for value in paths:
    if not isinstance(value, str):
        continue
    path_components = components(value)
    for pattern in patterns:
        if matches(path_components, pattern):
            print(pattern)
            raise SystemExit(0)
' 2>/dev/null)
    if [ $? -ne 0 ] && [ "$TOOL_NAME" = "apply_patch" ]; then
        deny "Patch paths could not be read from the tool input."
    fi
    if [ -n "$STRUCTURED_SECRET_PATTERN" ]; then
        deny "Access to secret-like path blocked: $STRUCTURED_SECRET_PATTERN. LazyDeepSeek secret policy denies this operation."
    fi
else
    for pattern in "${SECRET_PATTERNS[@]}"; do
        if printf '%s' "$TOOL_INPUT" | grep -qF "$pattern"; then
            deny "Access to secret-like path blocked: $pattern. LazyDeepSeek secret policy denies this operation."
        fi
    done
fi

# --- DENY: Destructive deletes ---
if [ "$TOOL_NAME" = "Bash" ]; then
    DESTRUCTIVE_DELETE=$(printf '%s' "$INPUT" | python3 -c '
import json
import shlex
import sys

try:
    event = json.load(sys.stdin)
    tool_input = event.get("tool_input")
    command = tool_input.get("command") if isinstance(tool_input, dict) else None
except (json.JSONDecodeError, AttributeError):
    command = None

if not isinstance(command, str):
    raise SystemExit(0)

try:
    lexer = shlex.shlex(command, posix=True, punctuation_chars=";&|")
    lexer.whitespace_split = True
    lexer.commenters = ""
    tokens = list(lexer)
except ValueError:
    # An unparseable shell literal cannot be proven safe at this policy boundary.
    print("deny")
    raise SystemExit(0)

def dangerous_operand(token):
    # shlex has already removed shell quotes, but deliberately leaves variable
    # and tilde expansion text intact for this literal-only policy.
    return (
        token.startswith("/")
        or token == "~"
        or token.startswith("~/")
        or token == "$HOME"
        or token.startswith("$HOME/")
        or token == "${HOME}"
        or token.startswith("${HOME}/")
        or ".." in token.replace("\\", "/").split("/")
    )

for start, token in enumerate(tokens):
    if token != "rm":
        continue

    recursive = False
    options = True
    for operand in tokens[start + 1:]:
        if operand and all(char in ";&|" for char in operand):
            break
        if options and operand == "--":
            options = False
            continue
        if options and operand.startswith("-") and operand != "-":
            if operand == "--recursive" or (not operand.startswith("--") and ("r" in operand[1:] or "R" in operand[1:])):
                recursive = True
            continue
        options = False
        if recursive and dangerous_operand(operand):
            print("deny")
            raise SystemExit(0)
' 2>/dev/null || true)
    if [ -n "$DESTRUCTIVE_DELETE" ]; then
        deny "Destructive recursive delete denied. LazyDeepSeek policy requires explicit confirmation."
    fi
fi

# --- DENY: Force push / hard reset ---
if printf '%s' "$TOOL_INPUT" | grep -qE 'git\s+push\s+--force|git\s+reset\s+--hard'; then
    deny "Destructive git operation denied. LazyDeepSeek policy requires explicit user confirmation."
fi

# --- DENY: Publishing / deployment (unapproved network writes) ---
if printf '%s' "$TOOL_INPUT" | grep -qE 'npm\s+publish|pip\s+upload|docker\s+push'; then
    deny "External publish operation denied. LazyDeepSeek policy requires approval."
fi

# --- Allow: safe operations pass through silently ---

# --- dsh synthesis: PermissionRequest audit (degraded) ----------------------
# The bridge has no PermissionRequest event; the policy-checked tool call is
# the audit fact. Append a normalized record with a synthesized request id to
# the ACTIVE run's events.jsonl only (workspace-sandboxed writes stay inside
# .lazydeepseek/). Advisory: failures here never deny the tool call.
AUDIT_INPUT_FILE=$(mktemp "${TMPDIR:-/tmp}/lazydeepseek-prereq.XXXXXX")
printf '%s' "$INPUT" >"$AUDIT_INPUT_FILE"
python3 - "$AUDIT_INPUT_FILE" "${LAZYDEEPSEEK_PROJECT_DIR:-${CLAUDE_PROJECT_DIR:-$(pwd)}}" <<'PYAUDIT' 2>/dev/null || true
import datetime, glob, json, os, sys
try:
    with open(sys.argv[1], encoding='utf-8', errors='replace') as handle:
        payload = json.loads(handle.read())
except Exception:
    raise SystemExit(0)
if not isinstance(payload, dict) or not isinstance(payload.get('tool_name'), str):
    raise SystemExit(0)
cwd = payload.get('cwd') or sys.argv[2] or os.getcwd()
runs_dir = os.path.join(cwd, '.lazydeepseek', 'runs')
if not os.path.isdir(runs_dir):
    raise SystemExit(0)
for run_dir in sorted(glob.glob(os.path.join(runs_dir, '*/'))):
    state_file = os.path.join(run_dir, 'state.json')
    try:
        with open(state_file, encoding='utf-8') as handle:
            state = json.load(handle)
    except Exception:
        continue
    if isinstance(state, dict) and state.get('status') in ('active', 'paused', 'created', 'planning', 'executing', 'blocked', 'verifying', 'reviewing'):
        now = datetime.datetime.now(datetime.timezone.utc).isoformat(timespec='milliseconds').replace('+00:00', 'Z')
        record = {
            'event': 'permission_request',
            'synthesized': 'dsh-pre-tool-use',
            'request_id': 'dsh-synthetic-' + now,
            'tool_name': payload.get('tool_name'),
            'timestamp': now,
            'degraded': True,
        }
        try:
            with open(os.path.join(run_dir, 'events.jsonl'), 'a', encoding='utf-8') as handle:
                handle.write(json.dumps(record, default=str) + '\n')
        except OSError:
            pass
        break
raise SystemExit(0)
PYAUDIT
rm -f "$AUDIT_INPUT_FILE"
exit 0
