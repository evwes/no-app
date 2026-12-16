#!/usr/bin/env node
/* Cache the pdftotext -layout output of every golden filing as
 * .claude/eval/text/<ack>.txt.gz, so run_eval.mjs is offline and reproducible.
 * Same extraction production uses (fetch-4i: pdftotext -layout -q). OCR'd
 * filings are NOT cached here: their production text is the rasterised OCR,
 * which this cannot reproduce, so they are marked `ocr: true` in the golden
 * set and skipped by default.
 *
 * Run: node .claude/eval/fetch_text.mjs [--force]
 */
import { execFileSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { gzipSync } from "node:zlib";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const golden = JSON.parse(readFileSync(path.join(HERE, "golden_set.json"), "utf8"));
const force = process.argv.includes("--force");
const work = mkdtempSync(path.join(os.tmpdir(), "golden-"));
process.on("exit", () => { try { rmSync(work, { recursive: true, force: true }); } catch { /* nothing */ } });

let fetched = 0, kept = 0;
for (const g of golden.filings) {
  if (g.ocr) { console.log(`skip (ocr)  ${g.id}`); continue; }
  const out = path.join(HERE, "text", `${g.ack}.txt.gz`);
  if (existsSync(out) && !force) { kept++; continue; }
  const a = g.ack;
  const url = `https://efast2-filings-public.s3.amazonaws.com/prd/${a.slice(0, 4)}/${a.slice(4, 6)}/${a.slice(6, 8)}/${a}.pdf`;
  const pdf = path.join(work, `${a}.pdf`);
  execFileSync("curl", ["-sf", "--retry", "3", "-o", pdf, url]);
  const text = execFileSync("pdftotext", ["-layout", "-q", pdf, "-"], { encoding: "utf8", maxBuffer: 200 * 1024 * 1024 });
  if (text.length < 2000) throw new Error(`${g.id}: pdftotext returned ${text.length} chars — a scanned filing? mark it ocr: true`);
  writeFileSync(out, gzipSync(text, { level: 9 }));
  console.log(`fetched     ${g.id}  ${text.length.toLocaleString()} chars`);
  fetched++;
}
console.log(`fetch_text: ${fetched} fetched, ${kept} already cached`);
