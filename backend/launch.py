"""Local Windows launcher for the personal edition."""

from pathlib import Path
import os, subprocess, sys, socket, webbrowser, time, shutil

sys.path.insert(0, str(Path(__file__).resolve().parent))
from local_port import choose, ready

ROOT = Path(__file__).resolve().parent.parent
os.chdir(ROOT)


def online(port):
    with socket.socket() as sock:
        sock.settimeout(0.5)
        return sock.connect_ex(("127.0.0.1", port)) == 0


lan = "--lan" in sys.argv
procs = []
try:
    if not online(18337) and shutil.which("ollama"):
        env = dict(
            os.environ,
            OLLAMA_HOST="127.0.0.1:18337",
            OLLAMA_MODELS=str(Path.home() / ".ollama/models"),
            OLLAMA_NO_CLOUD="1",
        )
        procs.append(
            subprocess.Popen(
                ["ollama", "serve"],
                env=env,
                stdout=subprocess.DEVNULL,
                stderr=subprocess.DEVNULL,
            )
        )
    if lan:
        subprocess.run([sys.executable, "-u", "backend/server.py", "--lan"], check=True)
    else:
        port=choose()
        if not ready(port):
            procs.append(subprocess.Popen([sys.executable, "backend/server.py"],env=dict(os.environ,SUMMIT_PORT=str(port))))
            for _ in range(60):
                if ready(port):
                    break
                time.sleep(0.25)
        if not ready(port):
            raise RuntimeError("Cannot start Summit.")
        print(f"http://127.0.0.1:{port}",flush=True)
        webbrowser.open(f"http://127.0.0.1:{port}")
        if procs:
            print("Keep this window open. Ctrl+C to stop.")
            while all(p.poll() is None for p in procs):
                time.sleep(2)
except KeyboardInterrupt:
    pass
finally:
    for p in procs:
        if p.poll() is None:
            p.terminate()
