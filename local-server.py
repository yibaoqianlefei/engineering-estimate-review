import json
import re
import secrets
import threading
from http.cookies import SimpleCookie
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import parse_qs, urlsplit

from mock_exam import blank_attempt, current_attempt, public_exam, update_attempt
from mastery import record_recall
from profile_transfer import BACKUP_LIMIT, make_backup, merge_backup, read_backup

ROOT = Path(__file__).resolve().parent
DIST = ROOT / "dist"
STATE_FILE = ROOT / ".local-progress" / "profiles.json"
PORT = 8765
PLAYERS = ("马韶涵", "刘俊飞")
PUBLIC_FILES = {"/style.css", "/login.js", "/images/study-desk.webp", "/images/study-together.webp"}
SESSIONS = {}
LOCK = threading.Lock()

NOTE_TYPES = dict(re.findall(
    r'\{id:"([\w-]+)", ch:\d+, type:"([^"]+)"',
    (DIST / "study-data.js").read_text(encoding="utf-8-sig"),
))
EXERCISE_IDS = set(re.findall(
    r"\bid:'([\w-]+)', chapter:", (DIST / "exercises.js").read_text(encoding="utf-8-sig")
))
CHALLENGES = {**{f"quiz:{key}": kind for key, kind in NOTE_TYPES.items()},
              **{f"exercise:{key}": "计算" for key in EXERCISE_IDS}}


def empty_profile():
    return {"mastered": [], "done": [], "last": None, "attempts": {}, "mastery": {}, "mock": blank_attempt()}


def read_profiles():
    if not STATE_FILE.exists():
        return {name: empty_profile() for name in PLAYERS}
    saved = json.loads(STATE_FILE.read_text(encoding="utf-8"))
    profiles = {name: {**empty_profile(), **saved.get(name, {})} for name in PLAYERS}
    for profile in profiles.values():
        profile["mock"] = current_attempt(profile["mock"])
    return profiles


def save_profiles(profiles):
    STATE_FILE.parent.mkdir(exist_ok=True)
    temporary = STATE_FILE.with_suffix(".tmp")
    temporary.write_text(json.dumps(profiles, ensure_ascii=False, indent=2), encoding="utf-8")
    temporary.replace(STATE_FILE)


def points(kind, correct):
    return (6 if correct else -2) if kind == "计算" else (3 if correct else -1)


def state_for(name, profiles):
    standings = []
    for player in PLAYERS:
        attempts = profiles[player]["attempts"]
        standings.append({
            "name": player,
            "score": sum(points(CHALLENGES[key], attempt["first"])
                         for key, attempt in attempts.items() if key in CHALLENGES),
            "answered": len(attempts),
            "correct": sum(attempt["first"] for attempt in attempts.values()),
        })
    study_profile = {key: value for key, value in profiles[name].items() if key != "mock"}
    return {"player": name, "profile": study_profile, "standings": standings}


class Handler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(DIST), **kwargs)

    def end_headers(self):
        self.send_header("Cache-Control", "no-store")
        self.send_header("X-Content-Type-Options", "nosniff")
        super().end_headers()

    def session(self):
        cookie = SimpleCookie()
        cookie.load(self.headers.get("Cookie", ""))
        token = cookie["cost_study"].value if "cost_study" in cookie else None
        return token, SESSIONS.get(token)

    def reply_json(self, payload, status=200, head=False):
        body = json.dumps(payload, ensure_ascii=False).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        if not head:
            self.wfile.write(body)

    def redirect(self, target, cookie=None):
        self.send_response(303)
        self.send_header("Location", target)
        if cookie:
            self.send_header("Set-Cookie", cookie)
        self.send_header("Content-Length", "0")
        self.end_headers()

    def read_request(self, head=False):
        path = urlsplit(self.path).path
        serve_static = super().do_HEAD if head else super().do_GET
        if path in PUBLIC_FILES:
            return serve_static()
        _, name = self.session()
        if not name:
            if path in ("/", "/index.html"):
                self.path = "/login.html"
                return serve_static()
            return self.reply_json({"error": "请先输入姓名登录。"}, 401, head)
        if path == "/api/state":
            with LOCK:
                return self.reply_json(state_for(name, read_profiles()), head=head)
        if path == "/api/mock":
            with LOCK:
                return self.reply_json(public_exam(read_profiles()[name]["mock"]), head=head)
        if path == "/api/transfer":
            with LOCK:
                return self.reply_json(make_backup(name, read_profiles()[name]), head=head)
        if path == "/login.html":
            return self.redirect("/")
        return serve_static()

    def do_GET(self):
        self.read_request()

    def do_HEAD(self):
        self.read_request(head=True)

    def do_POST(self):
        origin = self.headers.get("Origin")
        if self.headers.get("Host") not in {f"127.0.0.1:{PORT}", f"localhost:{PORT}"} or (
            origin and origin != "http://" + self.headers["Host"]
        ):
            return self.reply_json({"error": "请求来源无效。"}, 403)
        path = urlsplit(self.path).path
        try:
            length = int(self.headers.get("Content-Length", "0"))
            limit = {"/api/mock": 8192, "/api/transfer": BACKUP_LIMIT + 1024}.get(path, 4096)
            if not 0 <= length <= limit:
                return self.reply_json({"error": "请求过大。"}, 413)
            body = self.rfile.read(length).decode("utf-8")
        except (ValueError, UnicodeError):
            return self.reply_json({"error": "请求格式无效。"}, 400)
        token, name = self.session()
        if path == "/login":
            form = parse_qs(body)
            requested = form.get("name", [""])[0].strip()
            fragment = form.get("next", [""])[0]
            fragment = fragment if re.fullmatch(r"#[\w-]+", fragment, re.ASCII) else "#race"
            if requested not in PLAYERS:
                return self.redirect("/?login=invalid" + fragment)
            with LOCK:
                SESSIONS.pop(token, None)
                token = secrets.token_urlsafe(32)
                SESSIONS[token] = requested
            return self.redirect("/" + fragment, f"cost_study={token}; HttpOnly; SameSite=Strict; Path=/")
        if path == "/logout":
            with LOCK:
                SESSIONS.pop(token, None)
            return self.redirect("/", "cost_study=; Max-Age=0; HttpOnly; SameSite=Strict; Path=/")
        if not name:
            return self.reply_json({"error": "登录已失效，请重新进入。"}, 401)
        if path not in {"/api/progress", "/api/mock", "/api/transfer"}:
            return self.reply_json({"error": "地址不存在。"}, 404)
        try:
            data = json.loads(body)
            if not isinstance(data, dict):
                raise ValueError
        except ValueError:
            return self.reply_json({"error": "请求格式无效。"}, 400)
        if data.get("player") != name:
            return self.reply_json({"error": "登录身份已切换，请重新载入。"}, 409)
        try:
            with LOCK:
                profiles = read_profiles()
                if path == "/api/transfer":
                    return self.transfer(name, profiles, data)
                if path == "/api/mock":
                    attempt = profiles[name]["mock"]
                    update_attempt(attempt, data)
                    result = public_exam(attempt)
                else:
                    delta = self.update_progress(profiles[name], data)
                    result = state_for(name, profiles)
                    result["delta"] = delta
                save_profiles(profiles)
        except ValueError:
            return self.reply_json({"error": "无法识别这条练习记录。"}, 400)
        except OSError:
            return self.reply_json({"error": "进度未保存，请重试。"}, 500)
        return self.reply_json(result)

    def transfer(self, name, profiles, data):
        if data.get("action") not in ("preview", "import"):
            return self.reply_json({"error": "无法识别迁移操作。"}, 400)
        try:
            backup = read_backup(data.get("backup"), name, NOTE_TYPES, EXERCISE_IDS, CHALLENGES)
        except ValueError as error:
            return self.reply_json({"error": str(error)}, 400)
        merged, summary = merge_backup(profiles[name], backup)
        result = {"summary": summary}
        if data["action"] == "import":
            profiles[name] = merged
            save_profiles(profiles)
            result["state"] = state_for(name, profiles)
        return self.reply_json(result)

    @staticmethod
    def update_progress(profile, data):
        action, key, value = (data.get(field) for field in ("action", "id", "value"))
        if not isinstance(key, str):
            raise ValueError
        if action == "last" and key in EXERCISE_IDS:
            profile["last"] = key
        elif action == "grade" and key in CHALLENGES and type(value) is bool:
            attempts = profile["attempts"]
            first = key not in attempts
            attempts.setdefault(key, {"first": value})["last"] = value
            record_recall(profile["mastery"], key, value)
            return points(CHALLENGES[key], value) if first else 0
        elif action in ("mastered", "done") and type(value) is bool and (
            key in (NOTE_TYPES if action == "mastered" else EXERCISE_IDS)
        ):
            entries = set(profile[action])
            entries.add(key) if value else entries.discard(key)
            profile[action] = sorted(entries)
        else:
            raise ValueError
        return 0


if __name__ == "__main__":
    with ThreadingHTTPServer(("127.0.0.1", PORT), Handler) as server:
        print(f"Local study site: http://127.0.0.1:{PORT}/", flush=True)
        server.serve_forever()
