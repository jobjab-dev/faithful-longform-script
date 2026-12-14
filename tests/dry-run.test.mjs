import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

import {
  countNonWhitespace,
  detectSourceLang,
  getDefaultThresholds,
  auditPlainTextHygiene,
  auditMoralizingCliches,
  checkCompression
} from "../scripts/check-compression.mjs";
import { parseManifest, mergeScripts } from "../scripts/merge-scripts.mjs";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const SKILL_ROOT = path.resolve(__dirname, "..");
const CHECK_SCRIPT = path.join(SKILL_ROOT, "scripts", "check-compression.mjs");
const MERGE_SCRIPT = path.join(SKILL_ROOT, "scripts", "merge-scripts.mjs");
const TEMPLATES_DIR = path.join(SKILL_ROOT, "templates");

function makeTempDir(prefix = "fls-test-") {
  return fs.mkdtempSync(path.join(os.tmpdir(), prefix));
}

function runNode(scriptPath, args = []) {
  return spawnSync(process.execPath, [scriptPath, ...args], {
    encoding: "utf8",
    windowsHide: true
  });
}

test("countNonWhitespace strips UTF-8 BOM, CRLF, tabs, spaces and counts Thai code points accurately", () => {
  const sample = "\uFEFFกขค\r\n\t   กั๊ก\n";
  // "กขค" (3) + "กั๊ก" (4 code points: ก + ั + ๊ + ก) = 7
  assert.equal(countNonWhitespace(sample), 7);
  assert.equal(countNonWhitespace("   \r\n\t  "), 0);
});

test("detectSourceLang identifies th, latin, and cjk profiles and returns matching thresholds", () => {
  assert.equal(detectSourceLang("ในฤดูหนาวปีหนึ่งพันเจ็ดร้อยแปดสิบสี่ พ่อค้าเกลือ"), "th");
  assert.equal(detectSourceLang("In the winter of 1784, salt-merchant Prajak kept two ledgers."), "latin");
  assert.equal(detectSourceLang("一七八四年冬，盐商巴扎在神龛松动的柚木板后藏了两本账簿。"), "cjk");

  assert.equal(getDefaultThresholds("th").failBelow, 0.65);
  assert.equal(getDefaultThresholds("latin").failBelow, 0.65);
  assert.equal(getDefaultThresholds("cjk").failBelow, 1.4);
});

test("checkCompression passes unabridged English-to-Thai chunk and exits 0 via CLI", () => {
  const dir = makeTempDir();
  try {
    const srcPath = path.join(dir, "ch01.md");
    const outPath = path.join(dir, "ch01.txt");
    fs.writeFileSync(
      srcPath,
      "In the winter of 1784, salt-merchant Prajak kept two ledgers behind the loose teak plank under his altar. Widow Chaba arrived at dusk clutching a cracked clay bowl of dried fish to beg for three extra days.",
      "utf8"
    );
    fs.writeFileSync(
      outPath,
      "ในฤดูหนาวปีหนึ่งพันเจ็ดร้อยแปดสิบสี่ พ่อค้าเกลือชื่อประจักษ์ซ่อนสมุดบัญชีไว้สองเล่มหลังแผ่นไม้สักที่หลวมคลอนอยู่ใต้หิ้งบูชา พอถึงยามโพล้เพล้ แม่ม่ายชบาก็เดินประคองชามดินเผาร้าวๆ ที่ใส่ปลาแห้งมาขอผัดผ่อนเวลาเพิ่มอีกสามวัน\n",
      "utf8"
    );

    const report = checkCompression({ sourcePath: srcPath, scriptPath: outPath });
    assert.equal(report.passed, true);
    assert.equal(report.detectedLang, "latin");
    assert.ok(report.ratio >= 0.75);
    assert.equal(report.errors.length, 0);

    const cli = runNode(CHECK_SCRIPT, ["--source", srcPath, "--script", outPath, "--json"]);
    assert.equal(cli.status, 0, cli.stderr);
    const parsed = JSON.parse(cli.stdout);
    assert.equal(parsed.passed, true);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test("checkCompression flags silent summarization (< 0.65) and borderline warnings with --strict", () => {
  const dir = makeTempDir();
  try {
    const srcPath = path.join(dir, "src.md");
    const shortPath = path.join(dir, "short.txt");
    const borderPath = path.join(dir, "border.txt");

    // 200 non-whitespace Latin chars
    const sourceText = "SaltMerchantPrajakKeptTwoLedgersUnderHisAltarEverySingleNightForTenLongYears".repeat(3);
    fs.writeFileSync(srcPath, sourceText, "utf8");
    const srcCount = countNonWhitespace(sourceText);

    // ~40% ratio -> hard fail
    fs.writeFileSync(shortPath, "ก".repeat(Math.floor(srcCount * 0.4)), "utf8");
    const failReport = checkCompression({ sourcePath: srcPath, scriptPath: shortPath });
    assert.equal(failReport.passed, false);
    assert.ok(failReport.errors.some((e) => e.code === "COMPRESSION_FAIL"));
    const cliFail = runNode(CHECK_SCRIPT, ["--source", srcPath, "--script", shortPath]);
    assert.equal(cliFail.status, 1);

    // ~70% ratio -> warning (passes normally, fails with --strict)
    fs.writeFileSync(borderPath, "ก".repeat(Math.floor(srcCount * 0.7)), "utf8");
    const cliWarn = runNode(CHECK_SCRIPT, ["--source", srcPath, "--script", borderPath]);
    assert.equal(cliWarn.status, 0);
    const cliStrict = runNode(CHECK_SCRIPT, ["--source", srcPath, "--script", borderPath, "--strict"]);
    assert.equal(cliStrict.status, 1);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test("Review Focus #2: CJK source with 0.90 ratio FAILS under auto-detected cjk profile", () => {
  const dir = makeTempDir();
  try {
    const cjkSrc = path.join(dir, "cjk.md");
    const thScript = path.join(dir, "cjk_out.txt");
    const cjkText = "一七八四年冬盐商巴扎在神龛松动的柚木板后藏了两本账簿".repeat(4); // 100 CJK chars
    fs.writeFileSync(cjkSrc, cjkText, "utf8");
    fs.writeFileSync(thScript, "ก".repeat(90), "utf8"); // ratio = 0.90

    const report = checkCompression({ sourcePath: cjkSrc, scriptPath: thScript });
    assert.equal(report.detectedLang, "cjk");
    assert.equal(report.passed, false);
    assert.ok(report.errors.some((e) => e.code === "COMPRESSION_FAIL"));
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test("Review Focus #3: moralizing cliche guard flags injected sermons but exempts source-verbatim phrases", () => {
  const injected = auditMoralizingCliches(
    "เจ้าชายสั่งให้ลงโทษแม่เลี้ยงจนสิ้นใจ เรื่องนี้สอนให้รู้ว่าความริษยาย่อมนำภัยมาสู่ตน",
    "The prince ordered the stepmother punished until she fell dead on the marble floor."
  );
  assert.equal(injected.violations.length, 1);
  assert.equal(injected.violations[0].phrase, "เรื่องนี้สอนให้รู้ว่า");

  const verbatimInSource = auditMoralizingCliches(
    "ผู้เฒ่ากล่าวปิดท้ายว่า เรื่องนี้สอนให้รู้ว่าอย่าไว้ใจคนแปลกหน้า",
    "ผู้เฒ่ากล่าวปิดท้ายว่า เรื่องนี้สอนให้รู้ว่าอย่าไว้ใจคนแปลกหน้า"
  );
  assert.equal(verbatimInSource.violations.length, 0);
  assert.equal(verbatimInSource.exemptedFromSource.length, 1);
});

test("Review Focus #4: auditPlainTextHygiene rejects Markdown and stage directions but permits inline hyphens and em-dashes", () => {
  const dirty = [
    "## บทที่ 1",
    "พ่อค้าชื่อ **ประจักษ์** พูดว่า *ระวังตัวไว้*",
    "[เว้นจังหวะ 1 วินาที]",
    "---",
    "> คำคม",
    "- รายการย่อย",
    "`code`",
    "(จบตอน)"
  ].join("\n");

  const dirtyIssues = auditPlainTextHygiene(dirty);
  assert.ok(dirtyIssues.length >= 7, `Expected >=7 hygiene issues, got ${dirtyIssues.length}`);
  assert.ok(dirtyIssues.every((i) => typeof i.line === "number" && i.line >= 1));

  const clean = "เสียงกลองวัดดังขึ้นตอนย่ำรุ่ง—ทุกคนในท่าเรือต่างหยุดนิ่ง และเรือไม้สักเก่าๆ ก็ค่อยๆ เทียบท่า\n";
  const cleanIssues = auditPlainTextHygiene(clean);
  assert.equal(cleanIssues.length, 0);
});

test("check-compression CLI exits 2 on missing files", () => {
  const res = runNode(CHECK_SCRIPT, ["--source", "nonexistent-src.md", "--script", "nonexistent-out.txt"]);
  assert.equal(res.status, 2);
});

test("Review Focus #5: mergeScripts enforces MANIFEST row order, rejects incomplete or dirty chunks, supports --allow-partial", () => {
  const dir = makeTempDir();
  try {
    fs.mkdirSync(path.join(dir, "chunks"), { recursive: true });
    fs.writeFileSync(path.join(dir, "chunks", "prologue.txt"), "\uFEFFย่อหน้าเปิดเรื่อง\r\n", "utf8");
    fs.writeFileSync(path.join(dir, "chunks", "ch02.txt"), "ย่อหน้าบทที่สอง\n\n\nย่อหน้าถัดมา\n", "utf8");
    fs.writeFileSync(path.join(dir, "chunks", "ch01.txt"), "ย่อหน้าบทที่หนึ่ง\n", "utf8");

    const manifestPath = path.join(dir, "MANIFEST.md");
    fs.writeFileSync(
      manifestPath,
      [
        "# MANIFEST",
        "",
        "| Chunk | Batch | Source File | Output File | Status |",
        "|---|---|---|---|---|",
        "| prologue | B01 | `source/prologue.md` | `chunks/prologue.txt` | done |",
        "| ch02 | B01 | `source/ch02.md` | `chunks/ch02.txt` | done |",
        "| ch01 | B02 | `source/ch01.md` | `chunks/ch01.txt` | pending |"
      ].join("\n"),
      "utf8"
    );

    const outPath = path.join(dir, "output", "master.txt");
    // Fails by default because ch01 is pending
    const failMerge = runNode(MERGE_SCRIPT, ["--manifest", manifestPath, "--out", outPath]);
    assert.equal(failMerge.status, 1);

    // Succeeds with --allow-partial in exact manifest order (prologue -> ch02)
    const partialMerge = runNode(MERGE_SCRIPT, ["--manifest", manifestPath, "--out", outPath, "--allow-partial", "--json"]);
    assert.equal(partialMerge.status, 0, partialMerge.stderr);
    const mergedText = fs.readFileSync(outPath, "utf8");
    assert.equal(mergedText, "ย่อหน้าเปิดเรื่อง\n\nย่อหน้าบทที่สอง\n\nย่อหน้าถัดมา\n");

    // Reject dirty chunk containing Markdown
    fs.writeFileSync(path.join(dir, "chunks", "ch01.txt"), "## บทที่ 1\n**ผิดกฎ**\n", "utf8");
    fs.writeFileSync(
      manifestPath,
      fs.readFileSync(manifestPath, "utf8").replace("| pending |", "| done |")
    );
    const dirtyMerge = runNode(MERGE_SCRIPT, ["--manifest", manifestPath, "--out", outPath]);
    assert.equal(dirtyMerge.status, 1);

    // Reject duplicate chunk IDs
    const dupManifest = [
      "| Chunk | Output File | Status |",
      "|---|---|---|",
      "| ch01 | `chunks/prologue.txt` | done |",
      "| ch01 | `chunks/ch02.txt` | done |"
    ].join("\n");
    assert.throws(() => parseManifest(dupManifest, dir), /duplicate/i);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test("templates/ contains all 4 required templates and MANIFEST.md parses cleanly", () => {
  for (const name of ["STYLE_RULES.md", "GLOSSARY.md", "MANIFEST.md", "RUNNING_STATE.md"]) {
    const p = path.join(TEMPLATES_DIR, name);
    assert.ok(fs.existsSync(p), `Missing template: ${name}`);
    assert.ok(fs.readFileSync(p, "utf8").trim().length > 100, `Template too short: ${name}`);
  }
  const manifestRaw = fs.readFileSync(path.join(TEMPLATES_DIR, "MANIFEST.md"), "utf8");
  const rows = parseManifest(manifestRaw, TEMPLATES_DIR);
  assert.equal(rows.length, 3);
  assert.deepEqual(
    rows.map((r) => r.chunk),
    ["ch01", "ch02", "ch03"]
  );
});

test("End-to-end 3-chunk dry-run workflow passes check-compression and merges clean master .txt", () => {
  const dir = makeTempDir("fls-e2e-");
  try {
    fs.mkdirSync(path.join(dir, "source"), { recursive: true });
    fs.mkdirSync(path.join(dir, "chunks"), { recursive: true });
    for (const name of ["STYLE_RULES.md", "GLOSSARY.md", "RUNNING_STATE.md"]) {
      fs.copyFileSync(path.join(TEMPLATES_DIR, name), path.join(dir, name));
    }

    const chapters = [
      {
        id: "ch01",
        batch: "B01",
        src: "In winter, Prajak hid two ledgers under his altar. Widow Chaba brought dried fish begging for three days, and he threatened to take her son's left ear as interest.",
        txt: "ในฤดูหนาวปีนั้น ประจักษ์ซ่อนสมุดบัญชีสองเล่มไว้ใต้หิ้งบูชา แม่ม่ายชบาถือปลาแห้งมาขอผัดผ่อนอีกสามวัน แต่เขาขู่เสียงเย็นว่าจะตัดหูข้างซ้ายของลูกชายนางมาเป็นดอกเบี้ย\n"
      },
      {
        id: "ch02",
        batch: "B01",
        src: "At midnight, Harbor Master Krai sent a letter warning that the Inspector from Ayutthaya would arrive with calibrated brass scales and sever both hands for sand-mixed salt.",
        txt: "พอตกเที่ยงคืน เจ้าท่าไกรส่งจดหมายมาเตือนว่าผู้ตรวจการจากอยุธยาจะมาถึงพร้อมตาชั่งทองเหลืองมาตรฐาน และจะสั่งตัดมือทั้งสองข้างหากพบว่าเกลือถูกผสมทรายแม่น้ำ\n"
      },
      {
        id: "ch03",
        batch: "B02",
        src: "Before dawn, nephew Thong dropped the iron spike at Krai's feet and handed over the ink-stained black ledger. Prajak knelt bound on the pier as Chaba tossed his sand-mixed salt into the rising tide.",
        txt: "ก่อนฟ้าสาง ทองปล่อยเหล็กแหลมลงตรงหน้าเจ้าท่าไกรแล้วยื่นสมุดบัญชีปกดำเปื้อนคราบหมึกให้ ประจักษ์จึงต้องคุกเข่าถูกมัดข้อมืออยู่บนท่าเรือ ขณะที่แม่ม่ายชบากอบเกลือปนทรายของเขาโปรยลงสู่กระแสน้ำที่กำลังหนุนสูง\n"
      }
    ];

    const manifestLines = [
      "# MANIFEST",
      "",
      "| Chunk | Batch | Source Range | Source File | Output File | Status | Source Chars | Script Chars | Ratio |",
      "|---|---|---|---|---|---|---|---|---|"
    ];

    for (const ch of chapters) {
      const srcPath = path.join(dir, "source", `${ch.id}.md`);
      const txtPath = path.join(dir, "chunks", `${ch.id}.txt`);
      fs.writeFileSync(srcPath, ch.src, "utf8");
      fs.writeFileSync(txtPath, ch.txt, "utf8");

      const check = runNode(CHECK_SCRIPT, ["--source", srcPath, "--script", txtPath, "--json"]);
      assert.equal(check.status, 0, `check-compression failed for ${ch.id}: ${check.stdout} ${check.stderr}`);
      const report = JSON.parse(check.stdout);
      assert.equal(report.passed, true);

      manifestLines.push(
        `| ${ch.id} | ${ch.batch} | ${ch.id} | \`source/${ch.id}.md\` | \`chunks/${ch.id}.txt\` | done | ${report.sourceChars} | ${report.scriptChars} | ${report.ratio.toFixed(2)} |`
      );
    }

    const manifestPath = path.join(dir, "MANIFEST.md");
    fs.writeFileSync(manifestPath, manifestLines.join("\n") + "\n", "utf8");

    const masterPath = path.join(dir, "output", "dry_run_master.txt");
    const merge = runNode(MERGE_SCRIPT, ["--manifest", manifestPath, "--out", masterPath, "--json"]);
    assert.equal(merge.status, 0, `merge-scripts failed: ${merge.stdout} ${merge.stderr}`);
    const mergeReport = JSON.parse(merge.stdout);
    assert.equal(mergeReport.chunksMerged, 3);
    assert.ok(mergeReport.totalChars > 350);

    const masterContent = fs.readFileSync(masterPath, "utf8");
    assert.equal(auditPlainTextHygiene(masterContent).length, 0);
    assert.ok(masterContent.indexOf("ประจักษ์ซ่อนสมุดบัญชี") < masterContent.indexOf("เจ้าท่าไกรส่งจดหมาย"));
    assert.ok(masterContent.indexOf("เจ้าท่าไกรส่งจดหมาย") < masterContent.indexOf("ทองปล่อยเหล็กแหลม"));
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});
