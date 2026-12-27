# Napkin Runbook

## Curation Rules
- Re-prioritize on every read.
- Keep recurring, high-value notes only.
- Max 10 items per category.
- Each item includes date + "Do instead".

## Execution & Validation (Highest Priority)
1. **[2026-12-27] `npm ci` stops with 403 on cdn.sheetjs.com in a cloud session**
   Do instead: install with `xlsx` 0.18.5 from npm in `package.json` and the lock file, then restore both files before you commit.
2. **[2026-12-27] Playwright's own Chromium is missing in a cloud session**
   Do instead: set `PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH=/usr/bin/google-chrome`.
3. **[2026-12-27] Vite fails with EAFNOSUPPORT on `::` in a cloud session**
   Do instead: start it with `--host 127.0.0.1`.

## Domain Behavior Guardrails
1. **[2026-12-27] Merged migrations are not always in the live database**
   Do instead: read `drizzle.__drizzle_migrations` or the schema before you say that a feature is live.
2. **[2026-12-27] The interface can be published before its table exists**
   Do instead: return null when the table is missing, and hide the feature.
