#!/usr/bin/env node
/**
 * check-compression.mjs — Deterministic Fidelity, Compression Ratio & Plain-Text Hygiene Gate.
 *
 * Counts non-whitespace characters in source vs. adapted Thai narration script,
 * flags suspicious compression/summarization, enforces clean plain-text `.txt`
 * (zero Markdown or stage directions), and detects injected moralizing endings.
 *
 * Zero external dependencies (Node.js 20+ ESM).
 */

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

export const MORALIZING_CLICHES = Object.freeze([
  "เรื่องนี้สอนให้รู้ว่า",
  "นิทานเรื่องนี้สอนให้รู้ว่า",
  "คติสอนใจ",
  "บทเรียนจากเรื่องนี้",
  "ข้อคิดที่ได้จากเรื่องนี้",
  "เรื่องนี้จึงเป็นอุทาหรณ์"
]);

const DEFAULT_THRESHOLDS = Object.freeze({
  th: Object.freeze({ failBelow: 0.65, warnBelow: 0.75, warnAbove: 2.2 }),
  latin: Object.freeze({ failBelow: 0.65, warnBelow: 0.75, warnAbove: 2.2 }),
  cjk: Object.freeze({ failBelow: 1.4, warnBelow: 1.7, warnAbove: 4.5 })
});

export function stripBom(text) {
  return String(text ?? "").replace(/^\uFEFF/, "");
}

export function countNonWhitespace(text) {
  const cleaned = stripBom(text).replace(/\s+/gu, "");
  return Array.from(cleaned).length;
}

export function detectSourceLang(text) {
  const cleaned = stripBom(text);
  const thaiCount = (cleaned.match(/[\u0E00-\u0E7F]/gu) || []).length;
  const cjkCount = (cleaned.match(/[\u4E00-\u9FFF\u3040-\u30FF\u3400-\u4DBF]/gu) || []).length;
  const latinCount = (cleaned.match(/[A-Za-z]/g) || []).length;

  if (cjkCount >= thaiCount && cjkCount >= latinCount && cjkCount > 0) return "cjk";
  if (thaiCount >= latinCount && thaiCount > 0) return "th";
  return "latin";
}

export function getDefaultThresholds(lang) {
  const key = lang === "cjk" || lang === "th" || lang === "latin" ? lang : "latin";
  return { ...DEFAULT_THRESHOLDS[key] };
}

/**
 * Audit clean plain-text narration hygiene (shared with merge-scripts.mjs).
 * Rejects Markdown syntax, stage-direction brackets, and meta end tags.
 */
export function auditPlainTextHygiene(text) {
  const issues = [];
  const normalized = stripBom(text).replace(/\r\n?/g, "\n");
  const lines = normalized.split("\n");

  const lineRules = [
    {
      code: "MARKDOWN_HEADING_OR_HASH",
      regex: /#/,
      message: "Forbidden '#' Markdown symbol found"
    },
    {
      code: "MARKDOWN_ASTERISK",
      regex: /\*/,
      message: "Forbidden '*' or '**' Markdown symbol found"
    },
    {
      code: "MARKDOWN_BACKTICK",
      regex: /`/,
      message: "Forbidden backtick '`' Markdown symbol found"
    },
    {
      code: "MARKDOWN_HR",
      regex: /^\s*([-_])\1{2,}\s*$/,
      message: "Forbidden Markdown horizontal rule found"
    },
    {
      code: "MARKDOWN_BLOCKQUOTE",
      regex: /^\s*>\s+/,
      message: "Forbidden Markdown blockquote '>' found"
    },
    {
      code: "MARKDOWN_BULLET",
      regex: /^\s*[-+•]\s+/,
      message: "Forbidden Markdown bullet list item found"
    },
    {
      code: "STAGE_DIRECTION_BRACKET",
      regex: /\[[^\]]*\]/u,
      message: "Forbidden bracketed stage/TTS direction '[...]' found"
    },
    {
      code: "META_ENDING_TAG",
      regex: /^\s*\((?:จบตอน|จบบท|end)[^)]*\)\s*$/iu,
      message: "Forbidden meta ending wrapper '(จบตอน)' found"
    }
  ];

  for (let idx = 0; idx < lines.length; idx++) {
    const line = lines[idx];
    for (const rule of lineRules) {
      const match = line.match(rule.regex);
      if (match) {
        issues.push({
          code: rule.code,
          line: idx + 1,
          snippet: match[0].slice(0, 60),
          message: rule.message
        });
      }
    }
  }

  return issues;
}

/**
 * Detect injected Thai moralizing cliches unless present verbatim in sourceText.
 */
export function auditMoralizingCliches(scriptText, sourceText = "") {
  const cleanScript = stripBom(scriptText);
  const cleanSource = stripBom(sourceText);
  const violations = [];
  const exemptedFromSource = [];

  for (const phrase of MORALIZING_CLICHES) {
    if (cleanScript.includes(phrase)) {
      if (cleanSource.includes(phrase)) {
        exemptedFromSource.push({ phrase });
      } else {
        violations.push({
          code: "MORALIZING_ENDING",
          phrase,
          message: `Injected moralizing phrase detected: "${phrase}"`
        });
      }
    }
  }

  return { violations, exemptedFromSource };
}

export function checkCompression({
  sourcePath,
  scriptPath,
  lang = "auto",
  minRatio,
  warnRatio,
  maxRatio,
  strict = false,
  allowMoral = false
}) {
  const sourceText = fs.readFileSync(sourcePath, "utf8");
  const scriptText = fs.readFileSync(scriptPath, "utf8");

  const sourceChars = countNonWhitespace(sourceText);
  const scriptChars = countNonWhitespace(scriptText);
  const detectedLang = lang === "auto" ? detectSourceLang(sourceText) : lang;
  const defaults = getDefaultThresholds(detectedLang);

  const failBelow = typeof minRatio === "number" && !Number.isNaN(minRatio) ? minRatio : defaults.failBelow;
  const warnBelow = typeof warnRatio === "number" && !Number.isNaN(warnRatio) ? warnRatio : defaults.warnBelow;
  const warnAbove = typeof maxRatio === "number" && !Number.isNaN(maxRatio) ? maxRatio : defaults.warnAbove;

  const ratio = sourceChars > 0 ? scriptChars / sourceChars : 0;
  const errors = [];
  const warnings = [];

  if (sourceChars === 0) {
    errors.push({ code: "EMPTY_SOURCE", message: "Source file contains zero non-whitespace characters." });
  }
  if (scriptChars === 0) {
    errors.push({ code: "EMPTY_SCRIPT", message: "Script file contains zero non-whitespace characters." });
  }

  if (sourceChars > 0 && scriptChars > 0) {
    if (ratio < failBelow) {
      errors.push({
        code: "COMPRESSION_FAIL",
        message: `Compression alarm: ratio ${ratio.toFixed(3)} is below fail threshold ${failBelow.toFixed(2)} (${detectedLang}). Possible hidden summarization.`
      });
    } else if (ratio < warnBelow) {
      warnings.push({
        code: "COMPRESSION_WARN",
        message: `Compression warning: ratio ${ratio.toFixed(3)} is below warn threshold ${warnBelow.toFixed(2)} (${detectedLang}). Verify 100% beat coverage.`
      });
    }

    if (ratio > warnAbove) {
      warnings.push({
        code: "EXPANSION_WARN",
        message: `High expansion warning: ratio ${ratio.toFixed(3)} exceeds ${warnAbove.toFixed(2)}. Verify no invented filler.`
      });
    }
  }

  const hygieneIssues = auditPlainTextHygiene(scriptText);
  for (const issue of hygieneIssues) {
    errors.push({
      code: issue.code,
      line: issue.line,
      snippet: issue.snippet,
      message: `Line ${issue.line}: ${issue.message} (${issue.snippet})`
    });
  }

  const moralAudit = auditMoralizingCliches(scriptText, sourceText);
  if (!allowMoral) {
    for (const v of moralAudit.violations) {
      errors.push(v);
    }
  }

  const passed = errors.length === 0 && (!strict || warnings.length === 0);

  return {
    passed,
    sourcePath: path.resolve(sourcePath),
    scriptPath: path.resolve(scriptPath),
    detectedLang,
    sourceChars,
    scriptChars,
    ratio: Number(ratio.toFixed(4)),
    thresholds: { failBelow, warnBelow, warnAbove },
    errors,
    warnings,
    exemptedMoralPhrases: moralAudit.exemptedFromSource
  };
}

function printHelp() {
  console.log(`Usage:
  node scripts/check-compression.mjs --source <source.md|txt> --script <chunks/chXX.txt> [options]

Options:
  --source <path>      Source chunk file (required)
  --script <path>      Adapted spoken-Thai plain-text .txt file (required)
  --min-ratio <num>    Fail if ratio < num (default: 0.65 for th/latin, 1.40 for cjk)
  --warn-ratio <num>   Warn if ratio < num (default: 0.75 for th/latin, 1.70 for cjk)
  --max-ratio <num>    Warn if ratio > num (default: 2.20 for th/latin, 4.50 for cjk)
  --lang <mode>        Source language profile: auto | th | latin | cjk (default: auto)
  --strict             Treat warnings as failures (exit 1)
  --allow-moral        Disable injected moralizing ending check
  --json               Output machine-readable JSON report
  --help               Show this help message

Exit Codes:
  0  PASS (or PASS with warnings unless --strict)
  1  FAIL (compression alarm, Markdown/stage-direction leak, or injected moralizing phrase)
  2  CLI usage error or missing file`);
}

function parseCliArgs(argv) {
  const opts = { lang: "auto", strict: false, allowMoral: false, json: false, help: false };
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === "--help" || arg === "-h") opts.help = true;
    else if (arg === "--strict") opts.strict = true;
    else if (arg === "--allow-moral") opts.allowMoral = true;
    else if (arg === "--json") opts.json = true;
    else if (arg === "--source") opts.sourcePath = argv[++i];
    else if (arg === "--script") opts.scriptPath = argv[++i];
    else if (arg === "--lang") opts.lang = argv[++i];
    else if (arg === "--min-ratio") opts.minRatio = Number(argv[++i]);
    else if (arg === "--warn-ratio") opts.warnRatio = Number(argv[++i]);
    else if (arg === "--max-ratio") opts.maxRatio = Number(argv[++i]);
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
    if (!opts.sourcePath || !opts.scriptPath) {
      console.error("Error: --source and --script are required. Run with --help for usage.");
      process.exit(2);
    }
    if (!fs.existsSync(opts.sourcePath)) {
      console.error(`Error: Source file not found: ${opts.sourcePath}`);
      process.exit(2);
    }
    if (!fs.existsSync(opts.scriptPath)) {
      console.error(`Error: Script file not found: ${opts.scriptPath}`);
      process.exit(2);
    }

    const report = checkCompression(opts);
    if (opts.json) {
      console.log(JSON.stringify(report, null, 2));
    } else {
      const status = report.passed ? "PASS" : "FAIL";
      console.log(
        `[${status}] lang=${report.detectedLang} source=${report.sourceChars} chars | script=${report.scriptChars} chars | ratio=${report.ratio.toFixed(3)} (fail<${report.thresholds.failBelow}, warn<${report.thresholds.warnBelow})`
      );
      for (const w of report.warnings) console.log(`  WARN [${w.code}]: ${w.message}`);
      for (const e of report.errors) console.error(`  FAIL [${e.code}]: ${e.message}`);
    }
    process.exit(report.passed ? 0 : 1);
  } catch (err) {
    console.error(`Error: ${err.message}`);
    process.exit(2);
  }
}
