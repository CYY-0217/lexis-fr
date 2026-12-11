# Lexis FR

Personal French vocabulary PWA: learn French through English, offline, local-first.

- Live: <https://cyy-0217.github.io/lexis-fr/>
- No backend, no account, no cloud sync: progress lives in browser `localStorage`; move it with Export/Import backup.
- Current build: `20261210g` (shown at the bottom of Me).

## Start here

- [HANDOFF.md](HANDOFF.md) — data schema, backup/restore, no-backend rationale, handoff checklist.
- [ARCHITECTURE.md](ARCHITECTURE.md) — tech stack, architecture, data pipeline, engineering retrospective.
- [SCREEN-TIME.md](SCREEN-TIME.md) — research only: Duolingo Focus Mode / iOS Screen Time APIs.

## Run and test

```bash
python3 -m http.server 8731   # from this directory
node ../../tests/logic.test.js   # if the workspace tests folder is available
```

The app is plain HTML/CSS/JS with no build step. Deploy by pushing this directory; GitHub Pages serves it from the repo root.
