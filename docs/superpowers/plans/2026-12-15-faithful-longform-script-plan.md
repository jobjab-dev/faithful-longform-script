# `faithful-longform-script` Implementation Plan

> **For agentic workers:** Steps use checkbox (`- [ ]`) syntax for tracking. Follow strict TDD (RED -> GREEN -> REFACTOR) for both scripts and `SKILL.md`.

**Goal:** Build, verify, and publish a standalone, zero-dependency agent skill (`faithful-longform-script`) for unabridged spoken-Thai long-form script adaptation with deterministic anti-compression and clean plain-text verification.

**Architecture:** Externalized Markdown memory templates (`STYLE_RULES.md`, `GLOSSARY.md`, `MANIFEST.md`, `RUNNING_STATE.md`) + zero-dependency Node.js ESM CLI/library scripts (`check-compression.mjs`, `merge-scripts.mjs`) + SDO-optimized, rationalization-bulletproofed `SKILL.md`, verified via `node:test` dry-run suite and fresh-subagent GREEN pressure tests.

**Tech Stack:** Node.js 20+ ESM (built-in modules only: `node:fs`, `node:path`, `node:url`, `node:os`, `node:child_process`, `node:test`, `node:assert/strict`), Markdown, Git/GitHub CLI (`gh`).

**Spec:** `docs/superpowers/specs/2026-12-15-faithful-longform-script-design.md`

## Global Constraints
- Windows PowerShell 5.1 compatible commands (`;`, check `$LASTEXITCODE`, no `&&`/`||`/POSIX flags).
- Zero modifications to `.agents/skills/audio-story-video/`; zero coupling to `audio-story-video` or `story-studio`.
- Zero external npm dependencies (no `package.json`, no `node_modules`).
- Output `.txt` files must be 100% clean plain text (zero `#`, `*`, `**`, backticks, `---`, `> `, `- ` bullets, `[...]`, `(จบตอน)`).
- Strict TDD: write `tests/dry-run.test.mjs` and observe RED before creating `scripts/*.mjs`.

## Review Focus (5 Edge Cases Pinned in Tests)
1. **UTF-8 BOM, CRLF & Thai combining marks:** Strip `\uFEFF`, normalize `\r\n`, and count Thai consonants/vowels/tone marks accurately without phantom drift.
2. **Source-script ratio profiles (`cjk` vs `latin`/`th`):** Auto-detected `cjk` enforces higher minimum ratio (`1.40` fail / `1.70` warn) than `latin`/`th` (`0.65` fail / `0.75` warn) so Chinese/Japanese compression is not missed.
3. **Moralizing cliché guard with source-verbatim exemption:** Rejects injected `"เรื่องนี้สอนให้รู้ว่า..."`, `"คติสอนใจ..."`, `"บทเรียนจากเรื่องนี้..."`, etc., without false-positiving when the phrase appears verbatim in the source text.
4. **Shared plain-text hygiene gate:** Both `check-compression.mjs` and `merge-scripts.mjs` share `auditPlainTextHygiene()` rejecting Markdown/stage-direction leakage while permitting normal inline hyphens and em-dashes.
5. **Manifest row order & strict completion:** `merge-scripts.mjs` merges strictly in `MANIFEST.md` row order (even for non-alphabetical IDs), rejects `pending`/`in-progress`/missing/empty/duplicate chunks by default, and supports `--allow-partial` only when explicitly passed.

---

## Tasks

- [x] **Task 1: Standalone repo & spec/plan docs** (`.gitignore`, `LICENSE`, `docs/superpowers/specs/...`, `docs/superpowers/plans/...`)
- [ ] **Task 2: Author externalized memory templates** (`templates/STYLE_RULES.md`, `templates/GLOSSARY.md`, `templates/MANIFEST.md`, `templates/RUNNING_STATE.md`)
- [ ] **Task 3: Write failing TDD test suite (RED)** (`tests/dry-run.test.mjs`) and verify `node --test` fails before implementation
- [ ] **Task 4: Implement deterministic scripts (GREEN)** (`scripts/check-compression.mjs`, `scripts/merge-scripts.mjs`) and verify `node --test` passes 100%
- [ ] **Task 5: Author `SKILL.md` and `README.md`** (SDO frontmatter, Hard Laws, 4-step loop, Rationalization Table, Red Flags)
- [ ] **Task 6: Run GREEN & REFACTOR pressure tests** via fresh `flash` subagents against naturalistic completion-bias and sanitization scenarios
- [ ] **Task 7: Final verification, commit, public GitHub push & submodule registration**
