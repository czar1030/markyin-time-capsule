from __future__ import annotations

import json
import secrets
import sqlite3
from datetime import datetime, timezone
from html import escape
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import unquote, urlparse


ROOT = Path(__file__).resolve().parent
DATA_DIR = ROOT / "data"
DB_PATH = DATA_DIR / "time_capsule.db"
SCHEMA_PATH = ROOT / "schema.sql"
HOST = "127.0.0.1"
PORT = 4173
THEMES = {"career", "joy", "steady", "explore"}
VISIBILITIES = {"private", "public"}
THEME_IMAGES = {
    "career": "upward-growth.svg",
    "joy": "bright-daily.svg",
    "steady": "steady-together.svg",
    "explore": "far-exploration.svg",
}


def utc_now() -> str:
    return datetime.now(timezone.utc).replace(microsecond=0).isoformat()


def database() -> sqlite3.Connection:
    DATA_DIR.mkdir(parents=True, exist_ok=True)
    connection = sqlite3.connect(DB_PATH)
    connection.row_factory = sqlite3.Row
    connection.execute("PRAGMA journal_mode=WAL")
    connection.executescript(SCHEMA_PATH.read_text(encoding="utf-8"))
    return connection


def row_to_payload(row: sqlite3.Row) -> dict:
    return {
        "slug": row["slug"],
        "title": row["title"],
        "body": row["body"],
        "theme": row["theme"],
        "visibility": row["visibility"],
        "openDate": row["open_date"],
        "answers": json.loads(row["answers_json"] or "[]"),
        "createdAt": row["created_at"],
        "updatedAt": row["updated_at"],
        "url": f"/capsule/{row['slug']}",
    }


def read_json(handler: SimpleHTTPRequestHandler) -> dict:
    try:
        length = int(handler.headers.get("Content-Length", "0"))
        return json.loads(handler.rfile.read(length) or b"{}")
    except (ValueError, json.JSONDecodeError):
        raise ValueError("请求数据不是有效 JSON")


def public_page(payload: dict) -> str:
    title = escape(payload["title"])
    body = escape(payload["body"])
    theme = payload["theme"] if payload["theme"] in THEMES else "steady"
    image = THEME_IMAGES[theme]
    visibility = "可公开" if payload["visibility"] == "public" else "仅本人可见"
    open_date = escape(payload["openDate"])
    return f"""<!doctype html>
<html lang=\"zh-CN\"><head><meta charset=\"UTF-8\"><meta name=\"viewport\" content=\"width=device-width, initial-scale=1\">
<title>{title} · Mark印时间胶囊</title><link rel=\"stylesheet\" href=\"/style.css\">
<style>
  body.public-capsule-page {{ min-height: 100vh; display: grid; place-items: center; padding: 32px 18px; background: #170f14; }}
  .public-capsule {{ width: min(720px, 100%); overflow: hidden; border: 1px solid rgba(213,139,131,.34); border-radius: 20px; color: #f8eee9; background: #2a1821; box-shadow: 0 28px 80px rgba(0,0,0,.36); }}
  .public-cover {{ height: 300px; background: #4b1f2b url('/assets/time-capsule-cards/{image}') center/cover no-repeat; }}
  .public-copy {{ padding: 28px; }}
  .public-kicker {{ color: #d58b83; font: 11px/1.2 'DM Mono', monospace; letter-spacing: .12em; }}
  .public-copy h1 {{ margin: 16px 0 14px; font-size: clamp(26px, 5vw, 42px); line-height: 1.2; letter-spacing: 0; }}
  .public-copy p {{ color: #e0c8c4; font: 16px/1.9 Georgia, 'Noto Sans SC', sans-serif; white-space: pre-wrap; }}
  .public-meta {{ display: flex; flex-wrap: wrap; gap: 14px; margin-top: 24px; padding-top: 14px; border-top: 1px solid rgba(255,229,222,.14); color: #b59698; font-size: 12px; }}
  @media (max-width: 640px) {{ .public-cover {{ height: 210px; }} .public-copy {{ padding: 20px; }} .public-copy p {{ font-size: 14px; }} }}
</style></head><body class=\"public-capsule-page\"><article class=\"public-capsule\"><div class=\"public-cover\"></div><div class=\"public-copy\"><div class=\"public-kicker\">MARK印 / TIME CAPSULE / 10Y</div><h1>{title}</h1><p>{body}</p><div class=\"public-meta\"><span>{visibility}</span><span>写于 {escape(payload['createdAt'][:10])}</span><span>{open_date} 开启</span></div></div></article></body></html>"""


class CapsuleHandler(SimpleHTTPRequestHandler):
    protocol_version = "HTTP/1.1"

    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(ROOT), **kwargs)

    def send_json(self, status: int, payload: dict) -> None:
        body = json.dumps(payload, ensure_ascii=False).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        self.send_header("Access-Control-Allow-Origin", self.headers.get("Origin", "*"))
        self.send_header("Access-Control-Allow-Headers", "Content-Type, X-Capsule-Token")
        self.end_headers()
        self.wfile.write(body)

    def send_html(self, status: int, content: str) -> None:
        body = content.encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "text/html; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def do_OPTIONS(self) -> None:
        self.send_response(204)
        self.send_header("Access-Control-Allow-Origin", self.headers.get("Origin", "*"))
        self.send_header("Access-Control-Allow-Headers", "Content-Type, X-Capsule-Token")
        self.send_header("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
        self.send_header("Content-Length", "0")
        self.end_headers()

    def do_GET(self) -> None:
        parsed = urlparse(self.path)
        path = unquote(parsed.path)
        if path == "/api/health":
            with database() as connection:
                connection.execute("SELECT 1")
            self.send_json(200, {"ok": True, "database": "sqlite", "path": str(DB_PATH.name)})
            return
        if path.startswith("/api/capsules/"):
            slug = path.rsplit("/", 1)[-1]
            self.handle_capsule_get(slug)
            return
        if path.startswith("/capsule/"):
            slug = path.rsplit("/", 1)[-1]
            self.handle_public_page(slug)
            return
        super().do_GET()

    def handle_capsule_get(self, slug: str) -> None:
        with database() as connection:
            row = connection.execute("SELECT * FROM capsules WHERE slug = ?", (slug,)).fetchone()
        if row is None:
            self.send_json(404, {"error": "时间胶囊不存在"})
            return
        token = self.headers.get("X-Capsule-Token", "")
        if row["visibility"] == "private" and not secrets.compare_digest(token, row["access_token"]):
            self.send_json(403, {"error": "这是仅本人可见的时间胶囊"})
            return
        self.send_json(200, {"capsule": row_to_payload(row)})

    def handle_public_page(self, slug: str) -> None:
        with database() as connection:
            row = connection.execute("SELECT * FROM capsules WHERE slug = ?", (slug,)).fetchone()
        if row is None or row["visibility"] != "public":
            self.send_html(404, "<h1>时间胶囊不存在或尚未公开</h1>")
            return
        self.send_html(200, public_page(row_to_payload(row)))

    def do_POST(self) -> None:
        parsed = urlparse(self.path)
        if parsed.path != "/api/capsules":
            self.send_json(404, {"error": "接口不存在"})
            return
        try:
            data = read_json(self)
            title = str(data.get("title", "给十年后的我")).strip()[:40] or "给十年后的我"
            body = str(data.get("body", "")).strip()[:500]
            theme = data.get("theme", "steady") if data.get("theme") in THEMES else "steady"
            visibility = data.get("visibility", "private") if data.get("visibility") in VISIBILITIES else "private"
            open_date = str(data.get("openDate", "")).strip()[:30]
            answers = data.get("answers", []) if isinstance(data.get("answers", []), list) else []
            if not body:
                self.send_json(422, {"error": "时间胶囊正文不能为空"})
                return
        except ValueError as error:
            self.send_json(400, {"error": str(error)})
            return

        now = utc_now()
        slug = str(data.get("slug", "")).strip().upper()
        token = self.headers.get("X-Capsule-Token", "")
        with database() as connection:
            row = connection.execute("SELECT * FROM capsules WHERE slug = ?", (slug,)).fetchone() if slug else None
            if row is not None:
                if not token or not secrets.compare_digest(token, row["access_token"]):
                    self.send_json(403, {"error": "没有权限修改这份时间胶囊"})
                    return
                connection.execute(
                    """UPDATE capsules SET title = ?, body = ?, theme = ?, visibility = ?, open_date = ?, answers_json = ?, updated_at = ? WHERE slug = ?""",
                    (title, body, theme, visibility, open_date, json.dumps(answers, ensure_ascii=False), now, slug),
                )
                token = row["access_token"]
            else:
                slug = slug or secrets.token_urlsafe(5).replace("-", "A").replace("_", "B").upper()[:7]
                while connection.execute("SELECT 1 FROM capsules WHERE slug = ?", (slug,)).fetchone():
                    slug = secrets.token_urlsafe(5).replace("-", "A").replace("_", "B").upper()[:7]
                token = secrets.token_urlsafe(24)
                connection.execute(
                    """INSERT INTO capsules (slug, access_token, title, body, theme, visibility, open_date, answers_json, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)""",
                    (slug, token, title, body, theme, visibility, open_date, json.dumps(answers, ensure_ascii=False), now, now),
                )
            saved = connection.execute("SELECT * FROM capsules WHERE slug = ?", (slug,)).fetchone()
            connection.commit()
        self.send_json(200, {"capsule": row_to_payload(saved), "accessToken": token})


def main() -> None:
    database().close()
    server = ThreadingHTTPServer((HOST, PORT), CapsuleHandler)
    print(f"Mark印时间胶囊服务已启动: http://{HOST}:{PORT}")
    print(f"SQLite 数据库: {DB_PATH}")
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\n服务已停止")
    finally:
        server.server_close()


if __name__ == "__main__":
    main()
