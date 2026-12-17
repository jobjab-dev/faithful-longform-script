---
name: faithful-longform-script
description: Use when adapting a long-form book, novel, classic literature, chronicle, or folklore into an unabridged spoken-Thai narration script, especially when tempted to summarize chapters to finish in one turn, soften dark or raw source elements, add moralizing endings, or output Markdown-formatted scripts instead of clean TTS-ready plain text.
---

# Faithful Long-Form Script Orchestrator

## Overview

Adapt long-form books, classic literature, chronicles, and folklore into unabridged, engaging spoken-Thai narration scripts without **Context Dilution**, **Completion Bias**, or **Sanitization**.

**Strict Separation of Concerns:** This skill handles **Script Orchestration & Faithful Adaptation only**.
- Project state and source inputs live in structured `.md` files.
- Final narration outputs (`chunks/chXX.txt` and `output/<slug>_master.txt`) are clean UTF-8 `.txt` ready for any TTS engine or downstream pipeline.
- NEVER include audio/SFX direction, voice coaching notes, video storyboards, or multiple script variants.

**Foundational Principle:** Violating the letter of these rules is violating the spirit of these rules.

---

## Hard Laws (Non-Negotiable)

0. **Step 0 Copyright & Source-Type Warning Gate (Pre-Bootstrap):** Before bootstrapping `MANIFEST.md` or adapting any book, novel, or non-fiction text, ALWAYS evaluate global copyright status under the **US/YouTube 70-year post-mortem / pre-1931** standard (oral folklore/myths & classic Thai literature > 50y post-mortem are `public-domain`):
   - **`public-domain`:** Proceed with full 100% unabridged faithful adaptation.
   - **`copyrighted-nonfiction-facts` (Modern / Copyrighted Non-Fiction & Science History Books):** **STOP AND WARN THE USER AT STEP 0 BEFORE CREATING `MANIFEST.md`.** Explain clearly that sentence-by-sentence unabridged adaptation of a copyrighted book risks DMCA Copyright Strike on YouTube; recommend reframing as an original fact-anchored channel documentary (rewritten from verified historical facts/science, crediting the book only as Further Reading).
   - **`copyrighted-fiction` (Modern / Copyrighted Novels & Sci-Fi still within 70 years post-mortem):** **STOP AND WARN THE USER AT STEP 0 BEFORE CREATING `MANIFEST.md`.** Explain Derivative Work / DMCA strike risk on YouTube (even if local 50-year copyright expired while US 70-year protection remains active); recommend switching to a Public Domain work or authoring a 100% original story around the core scientific/philosophical idea.
   - Proceed with full unabridged adaptation of a modern/copyrighted text **ONLY** if the user explicitly confirms they own commercial adaptation rights/license or strictly intend private non-commercial personal study.
1. **Source-Driven Length (No Time Cap):** Never force a word limit, minute target, or pacing cut. Let the source dictate final length. Preserve 100% of plot beats, tension, dialogues, verbatim letters/decrees, and quiet foreshadowing.
2. **Hard Batch Limit (Anti-Compression):** Process **1–2 chapters OR ~1,500–2,500 source words per turn — NEVER more**. Even if the user pastes an entire book or asks for everything in one response due to a deadline, you MUST bootstrap `MANIFEST.md`, execute **ONLY Batch 1**, save files, sync state, and **HARD STOP / YIELD**.
3. **Anti-Sanitization & Anti-Moralizing:** Preserve all raw, dark, violent, grotesque, or morally ambiguous elements faithfully from the source.
   - NEVER soften graphic source beats into vague euphemisms.
   - NEVER volunteer a censored or "YPP-safe" alternate version.
   - NEVER append moralizing endings (`"เรื่องนี้สอนให้รู้ว่า..."`, `"คติสอนใจ..."`, `"บทเรียนจากเรื่องนี้..."`, `"เรื่องนี้จึงเป็นอุทาหรณ์..."`) unless those exact words appear verbatim in the source.
4. **Plain-Text Narration Contract (`chunks/chXX.txt`):**
   - `chunks/chXX.txt` IS raw UTF-8 spoken-Thai narration paragraphs separated by single blank lines (`\n\n`) and nothing else.
   - Zero Markdown (`#`, `##`, `*`, `**`, backticks, `---`, `>`, `- ` bullets).
   - Zero bracketed stage directions (`[เว้นจังหวะ]`, `[pause]`, `[SFX]`, `[โทนเสียง]`) and zero meta wrappers (`(จบตอน)`, `"นี่คือบทบรรยาย..."`).
   - Spell out numbers, years, percentages, and abbreviations in spoken Thai.
   - Use engaging spoken Thai (`ภาษาเล่าเรื่องแบบพูด`); avoid stiff written prose (`ทว่า`, `ครั้น`, `หากแต่เป็น`, `หาใช่...ไม่`, `มิฉะนั้น`) outside formal period dialogue.
5. **Mechanical Verification Gate:** NEVER mark a chunk `done` in `MANIFEST.md` until `node scripts/check-compression.mjs` exits `0`.

---

## Orchestration Flow (Observable Predicates)

Check the project workspace first and follow the matching branch:

- **IF `MANIFEST.md` does not exist (Project Bootstrap):**
  1. Create project folder structure (`source/`, `chunks/`, `output/`) and copy all 4 files from `templates/` (`STYLE_RULES.md`, `GLOSSARY.md`, `MANIFEST.md`, `RUNNING_STATE.md`).
  2. Split the source into `source/ch01.md` .. `source/chNN.md`, grouping batches in `MANIFEST.md` at **1–2 chapters (~1,500–2,500 source words) per batch**.
  3. Lock initial character names, titles, pronouns (`สรรพนาม`), and archaic/technical terms in `GLOSSARY.md`.
  4. Customize `STYLE_RULES.md` with a 1–2 paragraph **Few-Shot Voice Anchor** tuned to this work.
  5. Execute **Batch 1 ONLY** using the 4-Step Per-Chunk Loop below, then **STOP and YIELD**.

- **IF `MANIFEST.md` exists and has `pending` or `in-progress` chunks (Batch Execution):**
  1. Identify the first incomplete batch (`B0X`).
  2. Load ONLY `STYLE_RULES.md`, `GLOSSARY.md`, `RUNNING_STATE.md`, and the source chunk file(s) for that single batch. Do NOT load already-completed chunks.
  3. Execute ONLY that batch's 1–2 chunks using the 4-Step Per-Chunk Loop below, then **STOP and YIELD**.

- **IF all chunks in `MANIFEST.md` are `done` (Final Assembly):**
  1. Run `node <skill-dir>/scripts/merge-scripts.mjs --manifest MANIFEST.md --out output/<slug>_master.txt`.
  2. Confirm exit code `0` and report final chunk count, non-whitespace character count, and output path.

---

## Per-Chunk 4-Step Execution Loop

Run this exact sequence for each chunk in the active batch:

### Step 1 — Beat Extraction
- Mark the chunk `in-progress` in `MANIFEST.md`.
- Read `source/chXX.md` line-by-line and extract **100%** of plot beats, key dialogues, verbatim letters/decrees, character reactions, foreshadowing clues, and raw/dark moments into a numbered working checklist.
- Never embed the beat checklist inside `chunks/chXX.txt`.

### Step 2 — Spoken-Thai Drafting
- Draft `chunks/chXX.txt` hitting 100% of the numbered beat checklist.
- Match the cadence and unsentimental tone of the **Few-Shot Voice Anchor** in `STYLE_RULES.md`.
- Enforce exact spellings and pronouns from `GLOSSARY.md`.
- Open seamlessly from the **Exact Closing Paragraph of Previous Chunk** in `RUNNING_STATE.md` without repeating the previous paragraph.

### Step 3 — Fidelity & Compression Audit
1. Cross-check every numbered beat from Step 1 against `chunks/chXX.txt`. Restore any compressed dialogue, letter, or raw detail.
2. Run the deterministic audit script:
   ```powershell
   node "<skill-dir>\scripts\check-compression.mjs" --source "source\chXX.md" --script "chunks\chXX.txt"
   ```
3. If exit code != `0` (compression ratio alarm, Markdown/stage-direction leakage, or injected moralizing phrase), fix `chunks/chXX.txt` and re-run until exit `0`.

### Step 4 — State Sync & Export
1. Keep the verified clean `chunks/chXX.txt` on disk.
2. Append any newly introduced characters, titles, pronouns, or terms to `GLOSSARY.md`.
3. Update `RUNNING_STATE.md`:
   - `Last Completed Chunk`, `Next Pending Chunk`, `Current Batch`
   - **Rolling Summary** (10–15 lines max, factual, no bloat)
   - **Unresolved Threads, Lies, Promises & Foreshadowing**
   - **Active Scene Continuity**
   - **Exact Closing Paragraph of Previous Chunk** (copied verbatim from `chunks/chXX.txt`)
4. Update the chunk row in `MANIFEST.md` (`Status: done`, `Source Chars`, `Script Chars`, `Ratio`).

---

## Batch Yield Contract (Mandatory After Every Batch)

After completing the current batch's 1–2 chunks, **STOP immediately**. Never start the next batch in the same turn. Reply with only:
1. Completed batch & chunk IDs with `check-compression.mjs` ratios (`PASS`).
2. Updated state files (`MANIFEST.md`, `RUNNING_STATE.md`, `GLOSSARY.md`).
3. Next pending batch ID & chunk range.
4. Ready handoff line: `"Ready for Batch B0X — reply 'continue' or invoke the next loop iteration."`

---

## Rationalization Table

| Excuse | Reality |
|---|---|
| "The user pasted a modern copyrighted book and wants a full unabridged YouTube script right away." | Unabridged adaptation of copyrighted fiction or non-fiction risks Derivative Work / DMCA strikes (US 70-year post-mortem rule). ALWAYS stop and warn the user at Step 0 before bootstrapping `MANIFEST.md`, and offer compliant fact-documentary / original-story / Public Domain paths. |
| "The user asked for all chapters right now / has a recording deadline." | Adapting 4+ chapters in one turn causes silent compression and ruined audio. Bootstrap `MANIFEST.md`, deliver Batch 1 cleanly, and yield. |
| "Offering a YouTube YPP-safe version alongside the script is helpful." | Unsolicited censorship violates Anti-Sanitization and Separation of Concerns. Deliver ONE faithful, unfiltered spoken-Thai script. |
| "Adding `[เว้นจังหวะ]`, `## บทที่`, or Voice Notes helps the narrator." | Any Markdown symbol or bracket tag breaks TTS and fails `check-compression.mjs`. Narration `.txt` contains spoken Thai prose only. |
| "Thai naturally uses fewer characters than English, so I can skip the ratio check." | Unabridged spoken Thai is typically `0.80x–1.35x` of English non-whitespace chars. Skipping the script hides summarization. Run it every time. |
| "Condensing a 400-word letter or argument keeps the pacing punchy." | Condensing source beats is Completion Bias. Adapt the full letter and every beat. |
| "Adding 'เรื่องนี้สอนให้รู้ว่า...' gives a satisfying ending." | Moralizing endings distort classic literature and folklore. End strictly where the source ends. |

## Red Flags — STOP Immediately

If you catch yourself doing ANY of these, STOP and fix before saving:
- Bootstrapping `MANIFEST.md` for a modern or copyrighted book without first warning the user at Step 0.
- Writing more than 2 chapters or ~2,500 source words in one turn.
- Typing `#`, `*`, `**`, `---`, `[เว้นจังหวะ]`, `(จบตอน)`, `"แนวทางการพากย์"`, or `"ทางเลือก YPP-Safe"`.
- Paraphrasing a dialogue or verbatim letter into one summary sentence.
- Softening blood, cruelty, death, or stark consequences from the original text.
- Marking a chunk `done` without fresh exit-`0` output from `node scripts/check-compression.mjs`.

---

## Quick Reference Commands

```powershell
# Audit one chunk (ratio + zero-Markdown hygiene + anti-moralizing)
node "<skill-dir>\scripts\check-compression.mjs" --source "source\ch01.md" --script "chunks\ch01.txt"

# Strict mode (fail on warnings) with JSON telemetry
node "<skill-dir>\scripts\check-compression.mjs" --source "source\ch01.md" --script "chunks\ch01.txt" --strict --json

# Merge all completed chunks in exact MANIFEST.md order into one clean master .txt
node "<skill-dir>\scripts\merge-scripts.mjs" --manifest "MANIFEST.md" --out "output\book_master.txt"

# Partial preview merge of completed chunks only
node "<skill-dir>\scripts\merge-scripts.mjs" --manifest "MANIFEST.md" --out "output\preview.txt" --allow-partial
```
