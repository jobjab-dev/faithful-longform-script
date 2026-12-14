# faithful-longform-script

Standalone AI agent skill for adapting long-form books, classic literature, chronicles, and folklore into unabridged, engaging spoken-Thai narration scripts without **Context Dilution**, **Completion Bias**, or **Sanitization**.

## Highlights

- **Strict Separation of Concerns:** Script orchestration & faithful spoken-Thai adaptation only. State files live in `.md`; final narration outputs are clean UTF-8 `.txt` (zero Markdown `#`, `*`, `**`, zero stage directions) ready for any TTS engine or downstream pipeline.
- **Source-Driven Length:** Zero artificial time or word caps. Preserves 100% of plot beats, dialogues, verbatim letters, and raw/dark source elements with no moralizing endings.
- **Hard Batch Limit (Anti-Compression):** Enforces 1–2 chapters (~1,500–2,500 source words) per turn, bootstrapping `MANIFEST.md` first and yielding cleanly between batches.
- **Externalized Memory System (`templates/`):**
  - `STYLE_RULES.md` — Voice rules, anti-sanitization/anti-moralizing contract, and a 1–2 paragraph Few-Shot Voice Anchor.
  - `GLOSSARY.md` — Locked character names, titles, pronouns (`สรรพนาม`), archaic/technical terms, and spoken pronunciations.
  - `MANIFEST.md` — Machine-parseable chapter/chunk table, batch grouping, status (`pending` | `in-progress` | `done`), and ratio log.
  - `RUNNING_STATE.md` — 10–15 line rolling summary, unresolved threads, active scene state, and the verbatim closing paragraph of the previous chunk.
- **Zero-Dependency Deterministic Audits (`scripts/`):**
  - `scripts/check-compression.mjs` — Counts non-whitespace characters, auto-detects source script (`th`, `latin`, `cjk`), flags hidden summarization, rejects Markdown/stage-direction leakage, and blocks injected moralizing closings.
  - `scripts/merge-scripts.mjs` — Parses `MANIFEST.md` in exact row order, validates chunk completion and plain-text hygiene, and writes one clean master `.txt`.

## Installation

```bash
# Install via skills CLI
npx skills add jobjab-dev/faithful-longform-script

# Or add as a git submodule in your workspace
git submodule add https://github.com/jobjab-dev/faithful-longform-script.git .agents/skills/faithful-longform-script
```

## CLI Usage (Node.js 20+, Zero Dependencies)

```powershell
# Audit a single adapted chunk
node scripts\check-compression.mjs --source source\ch01.md --script chunks\ch01.txt

# Merge all completed chunks in exact MANIFEST.md order
node scripts\merge-scripts.mjs --manifest MANIFEST.md --out output\master_script.txt

# Run the automated dry-run & edge-case test suite
node --test tests\dry-run.test.mjs
```

## Repository Structure

```text
faithful-longform-script/
├── SKILL.md
├── README.md
├── LICENSE
├── docs/superpowers/{specs,plans}/
├── templates/
│   ├── STYLE_RULES.md
│   ├── GLOSSARY.md
│   ├── MANIFEST.md
│   └── RUNNING_STATE.md
├── scripts/
│   ├── check-compression.mjs
│   └── merge-scripts.mjs
└── tests/
    └── dry-run.test.mjs
```

## License

MIT
