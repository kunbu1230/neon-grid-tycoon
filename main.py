"""
NEON GRID：超頻大亨 - 本機伺服器啟動入口 (v7.0)
--------------------------------------------------
完全使用 Python 標準函式庫（免安裝任何第三方套件）：
- 啟動 ThreadingHTTPServer 提供賽博龐克網頁介面與 JSON API
- 自動開啟預設瀏覽器進入遊戲

執行方式：
    python main.py
    python main.py --port 8765 --no-browser
"""

from __future__ import annotations

import argparse
import json
import os
import re
import secrets
import sys
import threading
import urllib.request
import webbrowser
from collections import OrderedDict
from http.cookies import SimpleCookie
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from typing import Any, Dict, Optional, Tuple
from urllib.parse import quote, unquote

BASE_DIR = Path(__file__).resolve().parent
if str(BASE_DIR) not in sys.path:
    sys.path.insert(0, str(BASE_DIR))

from game_engine import GameEngine

WEB_DIR = BASE_DIR / "web"

ENGINE_LOCK = threading.Lock()
MAX_SESSIONS = 64
SESSION_COOKIE = "neon_sid"
DEFAULT_SESSION_ID = "__default__"
_SID_PATTERN = re.compile(r"^[0-9a-f]{16,64}$")
SESSIONS: "OrderedDict[str, GameEngine]" = OrderedDict()


def _is_cloud_env() -> bool:
    return bool(os.environ.get("RENDER") or os.environ.get("PORT"))


def _extract_sid(cookie_header: Optional[str]) -> Optional[str]:
    if not cookie_header:
        return None
    jar = SimpleCookie()
    try:
        jar.load(cookie_header)
    except Exception:
        return None
    morsel = jar.get(SESSION_COOKIE)
    if not morsel:
        return None
    val = morsel.value.strip()
    return val if _SID_PATTERN.match(val) else None


def _get_engine(sid: str) -> GameEngine:
    """呼叫端須已持有 ENGINE_LOCK。"""
    eng = SESSIONS.get(sid)
    if eng is not None:
        SESSIONS.move_to_end(sid)
        return eng
    eng = GameEngine()
    SESSIONS[sid] = eng
    while len(SESSIONS) > MAX_SESSIONS:
        evict_key = None
        for k in SESSIONS.keys():
            if k != DEFAULT_SESSION_ID:
                evict_key = k
                break
        if evict_key is None:
            evict_key = next(iter(SESSIONS))
        SESSIONS.pop(evict_key, None)
    return eng


MIME_TYPES = {
    ".html": "text/html; charset=utf-8",
    ".css": "text/css; charset=utf-8",
    ".js": "application/javascript; charset=utf-8",
    ".json": "application/json; charset=utf-8",
    ".svg": "image/svg+xml",
    ".png": "image/png",
    ".jpg": "image/jpeg",
    ".jpeg": "image/jpeg",
    ".webp": "image/webp",
    ".gif": "image/gif",
    ".ico": "image/x-icon",
    ".woff2": "font/woff2",
    ".woff": "font/woff",
    ".ttf": "font/ttf",
    ".mp3": "audio/mpeg",
    ".wav": "audio/wav",
    ".ogg": "audio/ogg",
    ".m4a": "audio/mp4",
    ".mp4": "audio/mp4",
    ".webm": "audio/webm",
    ".opus": "audio/ogg",
    ".aac": "audio/aac",
    ".flac": "audio/flac",
}

BGM_EXTENSIONS = {".mp3", ".m4a", ".ogg", ".webm", ".opus", ".wav", ".aac", ".flac", ".mp4"}
CACHEABLE_ASSET_EXTS = {
    ".jpg", ".jpeg", ".png", ".webp", ".gif", ".svg", ".ico",
    ".woff2", ".woff", ".ttf",
    ".mp3", ".m4a", ".ogg", ".webm", ".opus", ".wav", ".aac", ".flac", ".mp4",
}
STREAM_CHUNK_SIZE = 65536


def _discover_bgm_info() -> Dict[str, Any]:
    cloud = _is_cloud_env()
    bgm_dir = WEB_DIR / "assets" / "bgm"
    folder_label = "web/assets/bgm" if cloud else str(bgm_dir)
    candidates = []
    if bgm_dir.exists() and bgm_dir.is_dir():
        for entry in bgm_dir.iterdir():
            if entry.is_file() and entry.suffix.lower() in BGM_EXTENSIONS:
                candidates.append(entry)
    if candidates:
        best = max(candidates, key=lambda p: p.stat().st_size)
        size_mb = round(best.stat().st_size / (1024 * 1024), 1)
        return {
            "ok": True,
            "available": True,
            "url": f"/assets/bgm/{quote(best.name)}",
            "filename": best.name,
            "size_mb": size_mb,
            "folder": folder_label,
            "cloud_mode": cloud,
            "source_kind": "local_ost",
            "tracks": None,
        }

    # 線上／精簡備援：若本機無 VA-11 HALL-A 音檔，改載入內建雨夜爵士合輯
    online_dir = WEB_DIR / "assets" / "bgm_online"
    online_mp3 = online_dir / "neon_jazz_collection.mp3"
    online_manifest = online_dir / "manifest.json"
    if online_mp3.is_file() and online_manifest.is_file():
        try:
            manifest = json.loads(online_manifest.read_text(encoding="utf-8"))
            tracks = manifest.get("tracks")
            if isinstance(tracks, list) and len(tracks) > 0:
                return {
                    "ok": True,
                    "available": True,
                    "url": "/assets/bgm_online/neon_jazz_collection.mp3",
                    "filename": "neon_jazz_collection.mp3",
                    "size_mb": round(online_mp3.stat().st_size / (1024 * 1024), 1),
                    "folder": folder_label,
                    "cloud_mode": cloud,
                    "source_kind": "online_jazz",
                    "tracks": tracks,
                }
        except Exception:
            pass

    return {
        "ok": True,
        "available": False,
        "url": None,
        "filename": None,
        "size_mb": 0,
        "folder": folder_label,
        "cloud_mode": cloud,
        "source_kind": "none",
        "tracks": None,
    }


class NeonGridHandler(BaseHTTPRequestHandler):
    """處理靜態網頁檔案與遊戲 API 請求。"""

    def log_message(self, format: str, *args: Any) -> None:
        # 維持終端機輸出簡潔，僅在錯誤時記錄
        pass

    def _resolve_request_sid(self, create_if_missing: bool) -> Tuple[str, Optional[str]]:
        existing = _extract_sid(self.headers.get("Cookie"))
        if existing:
            return existing, None
        if create_if_missing:
            new_sid = secrets.token_hex(16)
            return new_sid, new_sid
        return DEFAULT_SESSION_ID, None

    def _send_json(
        self,
        payload: Dict[str, Any],
        status: int = 200,
        set_cookie: Optional[str] = None,
    ) -> None:
        body = json.dumps(payload, ensure_ascii=False).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        if set_cookie:
            self.send_header("Set-Cookie", f"{SESSION_COOKIE}={set_cookie}; Path=/; HttpOnly; SameSite=Lax")
        self.end_headers()
        self.wfile.write(body)

    def _send_file(
        self,
        filepath: Path,
        set_cookie: Optional[str] = None,
        head_only: bool = False,
    ) -> None:
        if not filepath.exists() or not filepath.is_file():
            self.send_error(404, "File not found")
            return
        stat = filepath.stat()
        file_size = stat.st_size
        suffix = filepath.suffix.lower()
        is_cacheable = suffix in CACHEABLE_ASSET_EXTS
        etag = f'"{stat.st_mtime_ns:x}-{file_size:x}"'
        mime = MIME_TYPES.get(suffix, "application/octet-stream")
        range_header = self.headers.get("Range")

        if is_cacheable and not range_header and self.headers.get("If-None-Match") == etag:
            self.send_response(304)
            self.send_header("ETag", etag)
            self.send_header("Cache-Control", "public, max-age=86400")
            self.end_headers()
            return

        if not head_only and range_header and range_header.startswith("bytes="):
            spec = range_header[6:].split(",")[0].strip()
            try:
                if file_size == 0:
                    raise ValueError("Empty file")
                if spec.startswith("-"):
                    suffix_len = int(spec[1:])
                    if suffix_len <= 0:
                        raise ValueError("Invalid suffix length")
                    start = max(0, file_size - suffix_len)
                    end = file_size - 1
                else:
                    parts = spec.split("-", 1)
                    if len(parts) != 2:
                        raise ValueError("Invalid range spec")
                    start = int(parts[0])
                    end = int(parts[1]) if parts[1] != "" else file_size - 1
                    end = min(end, file_size - 1)
                if start < 0 or start > end or start >= file_size:
                    raise ValueError("Range out of bounds")
            except ValueError:
                self.send_response(416)
                self.send_header("Content-Range", f"bytes */{file_size}")
                self.end_headers()
                return

            length = end - start + 1
            self.send_response(206)
            self.send_header("Content-Type", mime)
            self.send_header("Accept-Ranges", "bytes")
            self.send_header("Content-Range", f"bytes {start}-{end}/{file_size}")
            self.send_header("Content-Length", str(length))
            if is_cacheable:
                self.send_header("Cache-Control", "public, max-age=86400")
                self.send_header("ETag", etag)
            else:
                self.send_header("Cache-Control", "no-cache")
            self.end_headers()
            try:
                with filepath.open("rb") as f:
                    f.seek(start)
                    remaining = length
                    while remaining > 0:
                        chunk = f.read(min(STREAM_CHUNK_SIZE, remaining))
                        if not chunk:
                            break
                        self.wfile.write(chunk)
                        remaining -= len(chunk)
            except (BrokenPipeError, ConnectionResetError, ConnectionAbortedError):
                pass
            return

        self.send_response(200)
        self.send_header("Content-Type", mime)
        self.send_header("Accept-Ranges", "bytes")
        self.send_header("Content-Length", str(file_size))
        if is_cacheable:
            self.send_header("Cache-Control", "public, max-age=86400")
            self.send_header("ETag", etag)
        else:
            self.send_header("Cache-Control", "no-store")
        if set_cookie:
            self.send_header("Set-Cookie", f"{SESSION_COOKIE}={set_cookie}; Path=/; HttpOnly; SameSite=Lax")
        self.end_headers()
        if head_only:
            return
        try:
            with filepath.open("rb") as f:
                while True:
                    chunk = f.read(STREAM_CHUNK_SIZE)
                    if not chunk:
                        break
                    self.wfile.write(chunk)
        except (BrokenPipeError, ConnectionResetError, ConnectionAbortedError):
            pass

    def _read_json_body(self) -> Dict[str, Any]:
        length = int(self.headers.get("Content-Length", "0"))
        if length <= 0:
            return {}
        raw = self.rfile.read(length)
        return json.loads(raw.decode("utf-8"))

    def do_HEAD(self) -> None:
        path = self.path.split("?")[0]
        if path == "/healthz":
            self.send_response(200)
            self.send_header("Content-Type", "application/json; charset=utf-8")
            self.send_header("Content-Length", "0")
            self.end_headers()
            return
        if path == "/":
            self._send_file(WEB_DIR / "index.html", head_only=True)
            return
        if path == "/favicon.ico":
            self._send_file(WEB_DIR / "favicon.png", head_only=True)
            return
        safe_rel = unquote(path).lstrip("/")
        target = (WEB_DIR / safe_rel).resolve()
        if WEB_DIR.resolve() not in target.parents and target != WEB_DIR.resolve():
            self.send_error(403, "Forbidden")
            return
        self._send_file(target, head_only=True)

    def do_GET(self) -> None:
        path = self.path.split("?")[0]
        if path == "/healthz":
            self._send_json({"ok": True, "status": "healthy"})
            return

        if path == "/api/state":
            sid, new_sid = self._resolve_request_sid(create_if_missing=False)
            with ENGINE_LOCK:
                engine = _get_engine(sid)
                self._send_json({"ok": True, "state": engine.to_dict()}, set_cookie=new_sid)
            return

        if path == "/api/bgm":
            self._send_json(_discover_bgm_info())
            return

        if path == "/":
            _, new_sid = self._resolve_request_sid(create_if_missing=True)
            self._send_file(WEB_DIR / "index.html", set_cookie=new_sid)
            return
        if path == "/favicon.ico":
            self._send_file(WEB_DIR / "favicon.png")
            return

        safe_rel = unquote(path).lstrip("/")
        target = (WEB_DIR / safe_rel).resolve()
        if WEB_DIR.resolve() not in target.parents and target != WEB_DIR.resolve():
            self.send_error(403, "Forbidden")
            return
        self._send_file(target)

    def do_POST(self) -> None:
        path = self.path.split("?")[0]
        try:
            data = self._read_json_body()
        except Exception as exc:
            self._send_json({"ok": False, "message": f"無效的 JSON 格式：{exc}"}, status=400)
            return

        sid, _ = self._resolve_request_sid(create_if_missing=False)
        with ENGINE_LOCK:
            engine = _get_engine(sid)
            if path == "/api/new":
                try:
                    mode = str(data.get("mode", "vs_ai"))
                    player_count = int(data.get("player_count", 4))
                    human_name = str(data.get("human_name", "霓虹財團")).strip() or "霓虹財團"
                    human_avatar = str(data.get("human_avatar", "human")).strip() or "human"
                    difficulty = str(data.get("difficulty", "normal")).strip() or "normal"
                    engine.start_new_game(
                        mode=mode,
                        player_count=player_count,
                        human_name=human_name,
                        human_avatar=human_avatar,
                        difficulty=difficulty,
                    )
                except (ValueError, TypeError) as exc:
                    self._send_json({"ok": False, "message": str(exc)}, status=400)
                    return
                self._send_json({"ok": True, "message": "新遊戲已啟動", "state": engine.to_dict()})
                return

            if path == "/api/action":
                try:
                    pid = int(data.get("player_id", 0))
                    act = str(data.get("action", ""))
                    if act == "build":
                        ok, msg = engine.build_building(pid, str(data.get("btype", "")))
                    elif act == "upgrade":
                        ok, msg = engine.upgrade_building(pid, int(data.get("building_id", -1)))
                    elif act == "tech":
                        ok, msg = engine.upgrade_tech(pid)
                    elif act == "upgrade_spec":
                        ok, msg = engine.upgrade_spec_tech(pid, str(data.get("btype", "")))
                    elif act == "buy_shop":
                        ok, msg = engine.buy_shop_card(pid, int(data.get("shop_index", -1)))
                    elif act == "refresh_shop":
                        ok, msg = engine.refresh_shop(pid)
                    elif act == "play_card":
                        ok, msg = engine.play_card(pid, int(data.get("hand_index", -1)))
                    elif act == "undo":
                        ok, msg = engine.undo_action(pid)
                    elif act == "redo":
                        ok, msg = engine.redo_action(pid)
                    else:
                        ok, msg = False, f"不支援的操作指令：{act}"
                except (ValueError, TypeError) as exc:
                    self._send_json({"ok": False, "message": str(exc)}, status=400)
                    return
                self._send_json({"ok": ok, "message": msg, "state": engine.to_dict()})
                return

            if path == "/api/end_turn":
                try:
                    pid = int(data.get("player_id", 0))
                    prev_round = engine.round
                    prev_phase = engine.phase
                    ok, msg = engine.end_player_turn(pid)
                    settlement = None
                    if ok and (engine.round != prev_round or (prev_phase != "game_over" and engine.phase == "game_over")):
                        actor = engine.get_player(pid)
                        if actor and actor.last_round_summary:
                            settlement = actor.last_round_summary
                except (ValueError, TypeError) as exc:
                    self._send_json({"ok": False, "message": str(exc)}, status=400)
                    return
                self._send_json({"ok": ok, "message": msg, "settlement": settlement, "state": engine.to_dict()})
                return

        self._send_json({"ok": False, "message": "未知的 API 路徑"}, status=404)


def _is_neon_grid_running(port: int) -> bool:
    """檢查指定連接埠是否已有 NEON GRID 伺服器正在執行。"""
    url = f"http://127.0.0.1:{port}/api/state"
    try:
        with urllib.request.urlopen(url, timeout=0.4) as resp:
            if resp.status != 200:
                return False
            data = json.loads(resp.read().decode("utf-8"))
            state = data.get("state") if isinstance(data, dict) else None
            return (
                isinstance(data, dict)
                and data.get("ok") is True
                and isinstance(state, dict)
                and "players" in state
                and "round" in state
            )
    except Exception:
        return False


def main() -> None:
    if hasattr(sys.stdout, "reconfigure"):
        sys.stdout.reconfigure(encoding="utf-8")

    cloud = _is_cloud_env()
    default_host = "0.0.0.0" if cloud else "127.0.0.1"
    default_port = int(os.environ.get("PORT", "8765"))

    parser = argparse.ArgumentParser(description="啟動 NEON GRID：超頻大亨 網頁伺服器")
    parser.add_argument("--host", type=str, default=default_host, help="綁定位址（本機預設 127.0.0.1，雲端預設 0.0.0.0）")
    parser.add_argument("--port", type=int, default=default_port, help="伺服器連接埠（預設讀取 PORT 或 8765）")
    parser.add_argument("--no-browser", action="store_true", help="啟動時不自動開啟瀏覽器")
    args = parser.parse_args()

    no_browser = args.no_browser or cloud or (args.host != "127.0.0.1")

    if not no_browser and _is_neon_grid_running(args.port):
        url = f"http://127.0.0.1:{args.port}/"
        print(f"偵測到遊戲伺服器已在 {url} 執行，正在直接開啟瀏覽器...")
        webbrowser.open(url)
        return

    port = args.port
    server = None
    if cloud:
        server = ThreadingHTTPServer((args.host, port), NeonGridHandler)
    else:
        # 若本機預設埠已被佔用，自動嘗試遞增尋找可用埠
        for offset in range(10):
            try:
                server = ThreadingHTTPServer((args.host, port + offset), NeonGridHandler)
                port = port + offset
                break
            except OSError:
                continue

    if server is None:
        print(f"無法綁定連接埠 {args.port}~{args.port + 9}，請檢查是否有其他程式佔用。")
        sys.exit(1)

    display_host = "127.0.0.1" if args.host == "0.0.0.0" else args.host
    url = f"http://{display_host}:{port}/"
    print("=" * 54)
    print("  NEON GRID：超頻大亨 (Neon Grid Tycoon v7.0)")
    print("=" * 54)
    print(f"  綁定位址：{args.host}:{port}（{'雲端模式' if cloud else '本機模式'}）")
    print(f"  遊戲網址：{url}")
    print("  停止伺服器請關閉此視窗或按 Ctrl + C")
    print("=" * 54)

    if not no_browser:
        threading.Timer(0.6, lambda: webbrowser.open(url)).start()

    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\n已關閉伺服器，感謝遊玩 NEON GRID：超頻大亨！")
    finally:
        server.server_close()


if __name__ == "__main__":
    main()
