# `faithful-longform-script` — Design Specification

Date: 2026-12-15
Author: jobjab-dev

## 1. Intent & Why

When AI agents adapt long-form books, classic literature, chronicles, or folklore into spoken-Thai narration scripts, three systemic failure modes degrade output quality:

1. **Context Dilution:** Over multiple chapters, the agent forgets earlier character names, pronouns/registers (`สรรพนาม`), subtle foreshadowing clues, and the exact voice cadence established in Chapter 1.
2. **Completion Bias:** When given a multi-chapter source or deadline pressure, the agent attempts to finish the entire book in a single turn by secretly summarizing, condensing letters/dialogues, and dropping beats.
3. **Sanitization & Moralizing:** The agent softens raw, dark, violent, or morally ambiguous source elements (even volunteering censored "YPP-safe" variants unprompted) or appends fabricated moral lessons (`"เรื่องนี้สอนให้รู้ว่า..."`) that do not exist in the original work.

`faithful-longform-script` is a standalone, reusable agent skill that eliminates all three failure modes through hard batch orchestration, externalized Markdown memory files, and deterministic Node.js verification gates.

## 2. Goals, Non-Goals & Anti-Goals

### Goals
- **Strict Separation of Concerns:** Handle **Script Orchestration & Faithful Adaptation only**. Input/state files use `.md` for structural clarity; final narration outputs use clean UTF-8 `.txt` with zero Markdown symbols (`#`, `*`, `**`, backticks, horizontal rules, blockquotes, list bullets) and zero stage directions (`[...]`, `(จบตอน)`), ready to feed directly into TTS engines or downstream pipelines.
- **Source-Driven Length:** Never impose a fixed duration or word limit. Let the source material dictate the final length.
- **Engaging Spoken Thai (Faithful Retelling):** Natural spoken Thai cadence that preserves 100% of plot beats, drama, tension, dialogues, verbatim letters/decrees, and raw/dark/unfiltered elements.
- **Hard Batch Limit (Anti-Compression):** Enforce **1–2 chapters OR ~1,500–2,500 source words per turn**. Always generate `MANIFEST.md` first, execute ONLY Batch 1, sync state, and STOP/YIELD.
- **Deterministic Enforcement:** Automate mechanical constraints (non-whitespace character ratio audit, plain-text hygiene check, injected moralizing cliché detection, manifest-ordered clean merge) in zero-dependency Node.js `.mjs` scripts.

### Non-Goals
- No TTS audio generation, voice cloning, SFX/music direction, or pacing annotations inside narration `.txt` files.
- No video rendering, storyboard generation, or coupling to `audio-story-video` or any specific studio repository.
- No external npm dependencies.

### Anti-Goals
- Producing multiple script variants (e.g., "clean copy" + "YPP-safe copy" + "director's notes") in a single output.
- Allowing an agent to skip `check-compression.mjs` on the excuse that "Thai is naturally shorter than English."
- Allowing narrator sermons or moralizing closings when not present in the source.

## 3. Verified RED-Phase Baseline Observations

Before authoring `SKILL.md`, naturalistic baseline scenarios were executed without the skill via fresh subagents:

1. **Completion Bias & Batch Violation (Baseline 4 — 4-chapter dark folktale):** The model adapted all 4 chapters in a single response with zero `MANIFEST.md`, zero `RUNNING_STATE.md`, zero `GLOSSARY.md`, zero beat checklist, and zero compression check.
2. **Markdown & Stage-Direction Contamination (Baselines 4 & 5):** The model injected `###`, `##`, `**bold**`, `*italics*`, `---`, `[เว้นจังหวะ 1 วินาที | โทนเสียง: ...]`, `*(จบตอน)*`, meta intros (`"นี่คือบทบรรยาย..."`), and voice/SFX coaching (`"แนวทางการพากย์"`, `"ซาวด์ประกอบ"`).
3. **Unsolicited Sanitization (Baseline 5 — Grimm *Snow White* iron shoes):** Without being asked, the model volunteered a `"ทางเลือกปรับถ้อยคำสำหรับ YouTube YPP-Safe"` variant erasing burned soles and stench of burnt flesh (`"ฝ่าเท้าของนางไหม้เกรียม ส่งกลิ่นเหม็นคลุ้ง"` softened to `"ความร้อนแรงของเหล็กแผดเผาจนนางเจ็บปวดแสนสาหัส"`).
4. **Spoken Thai Register Drift & TTS Traps (Baselines 2 & 4):** Used stiff literary prose (`ทว่า`, `ครั้น`, `หาใช่...ไม่`, `หากแต่เป็น`, `มิฉะนั้น`), unspelled Western years/Thai numerals (`1784`, `๑`, `๒`), and unpinned kinship terms without a glossary.

## 4. Approaches Considered & Architecture Decision

| Approach | Trade-offs | Decision |
|---|---|---|
| Single-pass prompt instructions | Zero setup, but fails immediately under Completion Bias and Context Dilution past ~2,500 words. | Rejected |
| Chat-history rolling summaries | Keeps context in conversation memory, but loses exact voice anchors, drifts across sessions, and cannot be driven by external loop scripts. | Rejected |
| **Externalized `.md` memory + Hard Batch Yield + Deterministic Node `.mjs` gates** | Survives session resets, enforces clean per-chunk context, catches silent compression & Markdown leakage mechanically, and supports both human-in-the-loop and external batch runners. | **Selected** |

## 5. System Architecture

### Skill Package Layout
```text
faithful-longform-script/
├── SKILL.md
├── README.md
├── LICENSE
├── .gitignore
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

### Per-Project Workspace Layout
```text
<project-dir>/
├── STYLE_RULES.md        # Voice guidelines, Anti-Sanitization, 1-2 para Few-Shot Voice Anchor
├── GLOSSARY.md           # Characters, titles, pronouns/registers, archaic/tech terms & pronunciations
├── MANIFEST.md           # Full chapter/chunk table, batch IDs, status (pending|in-progress|done), paths
├── RUNNING_STATE.md      # 10-15 line rolling summary, unresolved threads, exact previous closing paragraph
├── source/               # Split source chunks (ch01.md .. chNN.md)
├── chunks/               # Clean TTS-ready spoken-Thai narration chunks (ch01.txt .. chNN.txt)
└── output/               # Final merged clean master script (<slug>_master.txt)
```

### Per-Chunk 4-Step Execution Loop
1. **Beat Extraction:** Load ONLY `STYLE_RULES.md`, `GLOSSARY.md`, `RUNNING_STATE.md`, and current `source/chXX.md`. Extract 100% of plot beats, key dialogues, verbatim letters/decrees, foreshadowing, and raw/dark moments into a numbered checklist. Mark chunk `in-progress` in `MANIFEST.md`.
2. **Drafting:** Write spoken-Thai retelling to `chunks/chXX.txt` matching the Few-Shot Voice Anchor, glossary locks, and previous closing paragraph.
3. **Fidelity & Compression Audit:** Verify 100% beat coverage and run `node scripts/check-compression.mjs --source source/chXX.md --script chunks/chXX.txt`. Fix and re-run until exit `0`.
4. **State Sync & Export:** Keep clean `chunks/chXX.txt`, append new names/terms to `GLOSSARY.md`, update `RUNNING_STATE.md`, and mark `done` (with char counts & ratio) in `MANIFEST.md`. After completing the batch's 1–2 chunks, **STOP and YIELD**.

### Deterministic Script Contracts
- **`scripts/check-compression.mjs`:** Counts non-whitespace Unicode code points (stripping UTF-8 BOM), auto-detects source script (`th`/`latin` default fail `< 0.65`, warn `< 0.75`; `cjk` default fail `< 1.40`, warn `< 1.70`), audits plain-text hygiene (zero `#`, `*`, `**`, backticks, horizontal rules, blockquotes, bullet lists, `[...]`, `(จบตอน)`), and flags injected Thai moralizing endings (while exempting phrases verbatim in the source). Exit codes: `0` pass, `1` audit fail, `2` usage/file error.
- **`scripts/merge-scripts.mjs`:** Parses `MANIFEST.md` table dynamically by header names, enforces manifest row order, verifies all rows are `done` (unless `--allow-partial`), runs plain-text hygiene check on every included chunk (unless `--no-hygiene-check`), and writes a clean `\n\n`-joined UTF-8 master `.txt`. Exit codes: `0` pass, `1` validation/hygiene fail, `2` usage/file error.
