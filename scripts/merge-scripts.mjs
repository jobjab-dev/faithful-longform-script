#!/usr/bin/env node
/**
 * merge-scripts.mjs — Manifest-Ordered Clean Master Script Merger.
 *
 * Parses a project's MANIFEST.md table in exact row order, verifies every
 * required chunk is `done`, exists, is non-empty, and passes plain-text
 * hygiene checks, then concatenates into a single clean UTF-8 `.txt` file.
 *
 * Zero external dependencies (Node.js 20+ ESM).
 */

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import {
  stripBom,
  countNonWhitespace,
  auditPlainTextHygiene
} from "./check-compression.mjs";

const THAI_CHARS_PER_MINUTE = 775;

function cleanCell(cell) {
  return cell.trim().replace(/^`+/, "").replace(/`+$/, "").trim();
}

function splitMarkdownRow(line) {
  const trimmed = line.trim();
  if (!trimmed.startsWith("|") || !trimmed.endsWith("|")) return null;
  return trimmed
    .slice(1, -1)
    .split("|")
    .map((c) => cleanCell(c));
}

function isSeparatorRow(cells) {
  return cells.length > 0 && cells.every((c) => /^:?-{3,}:?$/.test(c));
}

/**
 * Parse the Chunk Table in MANIFEST.md dynamically by header column names.
 */
export function parseManifest(markdownText, baseDir = process.cwd()) {
  const lines = stripBom(markdownText).replace(/\r\n?/g, "\n").split("\n");
  let headers = null;
  let chunkCol = -1;
  let outputCol = -1;
  let statusCol = -1;
  let batchCol = -1;
  const rows = [];
  const seenChunks = new Set();
  const seenOutputs = new Set();

  for (let i = 0; i < lines.length; i++) {
    const cells = splitMarkdownRow(lines[i]);
    if (!cells) {
      if (headers && rows.length > 0) break;
      continue;
    }

    if (!headers) {
      const lower = cells.map((c) => c.toLowerCase());
      const cIdx = lower.findIndex((h) => h === "chunk" || h === "id" || h === "chunk id");
      const oIdx = lower.findIndex((h) => h === "output file" || h === "output" || h === "output path");
      const sIdx = lower.findIndex((h) => h === "status");
      if (cIdx !== -1 && oIdx !== -1 && sIdx !== -1) {
        headers = lower;
        chunkCol = cIdx;
        outputCol = oIdx;
        statusCol = sIdx;
        batchCol = lower.findIndex((h) => h === "batch");
      }
      continue;
    }

    if (isSeparatorRow(cells)) continue;

    const chunk = cells[chunkCol] || "";
    const outputFile = cells[outputCol] || "";
    const status = (cells[statusCol] || "").toLowerCase();
    const batch = batchCol !== -1 ? cells[batchCol] || "" : "";

    if (!chunk || !outputFile) continue;

    if (seenChunks.has(chunk)) {
      throw new Error(`Duplicate chunk ID in MANIFEST.md: "${chunk}"`);
    }
    seenChunks.add(chunk);

    const resolvedOutput = path.resolve(baseDir, outputFile);
    const normKey = process.platform === "win32" ? resolvedOutput.toLowerCase() : resolvedOutput;
    if (seenOutputs.has(normKey)) {
      throw new Error(`Duplicate output file in MANIFEST.md: "${outputFile}"`);
    }
    seenOutputs.add(normKey);

    rows.push({
      chunk,
      batch,
      outputFile,
      resolvedOutput,
      status
    });
  }

  if (!headers) {
    throw new Error("Could not find a valid Chunk Table (columns: Chunk, Output File, Status) in MANIFEST.md.");
  }

  return rows;
}

export function mergeScripts({
  manifestPath,
  outPath,
  allowPartial = false,
  hygieneCheck = true
}) {
  const absManifest = path.resolve(manifestPath);
  const baseDir = path.dirname(absManifest);
  const manifestText = fs.readFileSync(absManifest, "utf8");
  const entries = parseManifest(manifestText, baseDir);

  const errors = [];
  const skipped = [];
  const included = [];

  if (entries.length === 0) {
    errors.push({ code: "EMPTY_MANIFEST", message: "MANIFEST.md contains zero chunk rows." });
  }

  const incomplete = entries.filter((e) => e.status !== "done");
  if (!allowPartial && incomplete.length > 0) {
    errors.push({
      code: "INCOMPLETE_CHUNKS",
      chunks: incomplete.map((e) => `${e.chunk} (${e.status})`),
      message: `Incomplete chunks in MANIFEST.md: ${incomplete.map((e) => `${e.chunk}=${e.status}`).join(", ")}. Pass --allow-partial to merge completed chunks only.`
    });
  }

  const targets = allowPartial ? entries.filter((e) => e.status === "done") : entries;
  if (allowPartial) {
    for (const e of incomplete) skipped.push({ chunk: e.chunk, status: e.status });
  }

  if (targets.length === 0 && errors.length === 0) {
    errors.push({ code: "NO_DONE_CHUNKS", message: "No chunks are marked 'done' in MANIFEST.md." });
  }

  const cleanedParts = [];
  if (errors.length === 0) {
    for (const entry of targets) {
      if (!fs.existsSync(entry.resolvedOutput)) {
        errors.push({
          code: "MISSING_CHUNK_FILE",
          chunk: entry.chunk,
          message: `Missing chunk file for ${entry.chunk}: ${entry.resolvedOutput}`
        });
        continue;
      }

      const raw = stripBom(fs.readFileSync(entry.resolvedOutput, "utf8")).replace(/\r\n?/g, "\n");
      const trimmed = raw.trim().replace(/\n{3,}/g, "\n\n");
      if (!trimmed) {
        errors.push({
          code: "EMPTY_CHUNK_FILE",
          chunk: entry.chunk,
          message: `Chunk file is empty: ${entry.resolvedOutput}`
        });
        continue;
      }

      if (hygieneCheck) {
        const issues = auditPlainTextHygiene(trimmed);
        if (issues.length > 0) {
          errors.push({
            code: "CHUNK_HYGIENE_FAIL",
            chunk: entry.chunk,
            issues,
            message: `Plain-text hygiene failed in ${entry.chunk} (${entry.outputFile}): ${issues[0].message} at line ${issues[0].line}`
          });
          continue;
        }
      }

      cleanedParts.push(trimmed);
      included.push({
        chunk: entry.chunk,
        outputFile: entry.outputFile,
        chars: countNonWhitespace(trimmed)
      });
    }
  }

  if (errors.length > 0) {
    return {
      passed: false,
      manifestPath: absManifest,
      outPath: path.resolve(outPath),
      chunksMerged: 0,
      totalChars: 0,
      estimatedMinutes: 0,
      included,
      skipped,
      errors
    };
  }

  const merged = cleanedParts.join("\n\n") + "\n";
  const absOut = path.resolve(outPath);
  fs.mkdirSync(path.dirname(absOut), { recursive: true });
  fs.writeFileSync(absOut, merged, "utf8");

  const totalChars = countNonWhitespace(merged);
  const estimatedMinutes = Number((totalChars / THAI_CHARS_PER_MINUTE).toFixed(1));

  return {
    passed: true,
    manifestPath: absManifest,
    outPath: absOut,
    chunksMerged: included.length,
    totalChars,
    estimatedMinutes,
    included,
    skipped,
    errors: []
  };
}

function printHelp() {
  console.log(`Usage:
  node scripts/merge-scripts.mjs --manifest <MANIFEST.md> --out <output/master.txt> [options]

Options:
  --manifest <path>    Path to project MANIFEST.md (required)
  --out <path>         Path to write clean merged master .txt (required)
  --allow-partial      Merge only chunks marked 'done', skipping pending/in-progress
  --no-hygiene-check   Skip Markdown/plain-text hygiene check on chunks
  --json               Output machine-readable JSON report
  --help               Show this help message

Exit Codes:
  0  PASS (clean master .txt written)
  1  FAIL (incomplete manifest, missing/empty chunk, or plain-text hygiene violation)
  2  CLI usage error or missing manifest`);
}

function parseCliArgs(argv) {
  const opts = { allowPartial: false, hygieneCheck: true, json: false, help: false };
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === "--help" || arg === "-h") opts.help = true;
    else if (arg === "--allow-partial") opts.allowPartial = true;
    else if (arg === "--no-hygiene-check") opts.hygieneCheck = false;
    else if (arg === "--json") opts.json = true;
    else if (arg === "--manifest") opts.manifestPath = argv[++i];
    else if (arg === "--out") opts.outPath = argv[++i];
    else {
      throw new Error(`Unknown argument: ${arg}`);
    }
  }
  return opts;
}

function isDirectRun() {
  if (!process.argv[1]) return false;
  const selfPath = fileURLToPath(import.meta.url);
  const argPath = path.resolve(process.argv[1]);
  return process.platform === "win32"
    ? selfPath.toLowerCase() === argPath.toLowerCase()
    : selfPath === argPath;
}

if (isDirectRun()) {
  try {
    const opts = parseCliArgs(process.argv.slice(2));
    if (opts.help) {
      printHelp();
      process.exit(0);
    }
    if (!opts.manifestPath || !opts.outPath) {
      console.error("Error: --manifest and --out are required. Run with --help for usage.");
      process.exit(2);
    }
    if (!fs.existsSync(opts.manifestPath)) {
      console.error(`Error: Manifest file not found: ${opts.manifestPath}`);
      process.exit(2);
    }

    const report = mergeScripts(opts);
    if (opts.json) {
      console.log(JSON.stringify(report, null, 2));
    } else if (report.passed) {
      console.log(
        `[PASS] Merged ${report.chunksMerged} chunks -> ${report.outPath} (${report.totalChars} non-whitespace chars, ~${report.estimatedMinutes} min spoken Thai)`
      );
      if (report.skipped.length > 0) {
        console.log(`  Skipped (allow-partial): ${report.skipped.map((s) => `${s.chunk}=${s.status}`).join(", ")}`);
      }
    } else {
      console.error(`[FAIL] Merge aborted (${report.errors.length} error(s)):`);
      for (const e of report.errors) console.error(`  FAIL [${e.code}]: ${e.message}`);
    }
    process.exit(report.passed ? 0 : 1);
  } catch (err) {
    console.error(`Error: ${err.message}`);
    process.exit(2);
  }
}
