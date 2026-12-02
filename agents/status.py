#!/usr/bin/env python3
"""Live status for R's agent team. The app's office reads data/agents/status/<agent>.json.

Usage (from the repo root):
  python3 agents/status.py <agent> working "Reading paper 2 of 3" 45
  python3 agents/status.py <agent> done "3 papers read, 6 principles learned" 100
  python3 agents/status.py <agent> error "Push rejected twice" 0

agent = builder | broker | scholar | chief
Each call writes the file, commits ONLY that file and pushes (pull --rebase first).
If the push fails it just warns; never let status updates break the real work.
"""
import json, os, subprocess, sys, datetime

def main():
    if len(sys.argv) < 4:
        print(__doc__); sys.exit(1)
    agent, state, step = sys.argv[1], sys.argv[2], sys.argv[3]
    pct = int(sys.argv[4]) if len(sys.argv) > 4 else (100 if state == "done" else 0)
    path = f"data/agents/status/{agent}.json"
    os.makedirs(os.path.dirname(path), exist_ok=True)
    now = datetime.datetime.now(datetime.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
    try:
        old = json.load(open(path))
    except Exception:
        old = {}
    started = now if state == "working" and old.get("state") != "working" else old.get("started", now)
    data = {"agent": agent, "state": state, "step": step, "pct": max(0, min(100, pct)),
            "started": started, "updated": now}
    if state == "done":
        data["finished"] = now
    json.dump(data, open(path, "w"), ensure_ascii=False, indent=1)
    def git(*a):
        return subprocess.run(["git", *a], capture_output=True, text=True)
    git("add", path)
    git("-c", "user.name=Claude", "-c", "user.email=noreply@anthropic.com", "commit", "-q", "-m", f"{agent}: status {state} {pct}%")
    for _ in range(2):
        git("pull", "-q", "--rebase", "--autostash", "origin", "main")
        r = git("push", "-q", "origin", "HEAD:main")
        if r.returncode == 0:
            print(f"status {agent}: {state} {pct}% — {step}"); return
    print("WARN: status push failed (continuing):", r.stderr.strip()[:200])

if __name__ == "__main__":
    main()
