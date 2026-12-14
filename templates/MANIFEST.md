# MANIFEST

> Copy this template into your project root as `MANIFEST.md` during Project Bootstrap.
> `scripts/merge-scripts.mjs` parses the Chunk Table below in exact row order.

## Project Metadata
- **Project:** `<Book / Story Title>`
- **Slug:** `<book-slug>`
- **Source Language:** `<en | th | cjk | auto>`
- **Hard Batch Limit:** `1–2 chapters OR ~1,500–2,500 source words per turn`
- **Master Output Path:** `output/<book-slug>_master.txt`

## Chunk Table

Allowed `Status` values: `pending` | `in-progress` | `done`

| Chunk | Batch | Source Range | Source File | Output File | Status | Source Chars | Script Chars | Ratio |
|---|---|---|---|---|---|---|---|---|
| ch01 | B01 | Chapter 1 | `source/ch01.md` | `chunks/ch01.txt` | pending | - | - | - |
| ch02 | B01 | Chapter 2 | `source/ch02.md` | `chunks/ch02.txt` | pending | - | - | - |
| ch03 | B02 | Chapter 3 | `source/ch03.md` | `chunks/ch03.txt` | pending | - | - | - |

## Batch Execution Log
- **Bootstrap:** `<YYYY-MM-DD>` — Split source into `<N>` chunks across `<M>` batches.
