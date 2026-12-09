// End-to-end check against a running production build.
// Usage: node scripts/e2e.mjs <pdf-path> [base-url]
import { readFile } from "node:fs/promises";

const pdfPath = process.argv[2] ?? "../ScholarShipLens_Testing_Pack.pdf";
const base = process.argv[3] ?? "http://127.0.0.1:3100";

const questions = [
  "Apa saja persyaratan beasiswa ini?",
  "Berapa batas minimal IPK?",
  "Dokumen apa yang harus diunggah?",
  "Apakah transkrip nilai wajib?",
  "Berapa panjang esai yang diminta?",
  "Apakah identitas resmi diperlukan?",
  "Kapan batas pendaftaran?",
  "Apakah ada tahap wawancara?",
];

const buffer = await readFile(pdfPath);
const form = new FormData();
form.append("file", new Blob([buffer], { type: "application/pdf" }), "pack.pdf");

const t0 = Date.now();
const analyzeRes = await fetch(`${base}/api/analyze`, { method: "POST", body: form });
const analyze = await analyzeRes.json();
console.log(`analyze: ${analyzeRes.status} in ${((Date.now() - t0) / 1000).toFixed(1)}s`);
if (!analyzeRes.ok) {
  console.log(JSON.stringify(analyze, null, 2));
  process.exit(1);
}
console.log("pages:", analyze.document.pages.length);
console.log("name:", analyze.analysis.scholarshipName);
console.log("deadline:", analyze.analysis.deadline);
console.log("academic:", JSON.stringify(analyze.analysis.academicRequirements));
console.log("docs:", JSON.stringify(analyze.analysis.requiredDocuments));

let failures = 0;
for (const question of questions) {
  const started = Date.now();
  const res = await fetch(`${base}/api/chat`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ question, pages: analyze.document.pages }),
  });
  const body = await res.json();
  const secs = ((Date.now() - started) / 1000).toFixed(1);
  if (!res.ok) {
    failures += 1;
    console.log(`\n[${res.status}] ${question} -> ${JSON.stringify(body)}`);
    continue;
  }
  const pages = body.citations.map((c) => c.page).join(",");
  console.log(
    `\n${body.grounded ? "GROUNDED" : "NOT-FOUND"} ${secs}s pages=[${pages}] complete=${body.coverage?.complete} mode=${body.coverage?.mode} limited=${body.retrievalLimited}`,
  );
  console.log(`Q: ${question}`);
  console.log(`A: ${body.answer}`);
  if (!body.grounded) failures += 1;
}

console.log(`\nfailures: ${failures}`);
