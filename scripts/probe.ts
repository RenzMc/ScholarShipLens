import { chunkPages, selectRelevantChunks } from "../lib/retrieval";
import fs from "fs";

function run(file: string, targetPage: number, label: string) {
  const pages = fs.readFileSync(file, "utf8").split("\f")
    .map((t, i) => ({ page: i + 1, text: t }))
    .filter(p => p.text.trim());
  const chunks = chunkPages(pages);
  console.log(`\n=== ${label}: pages=${pages.length} chunks=${chunks.length} target=p${targetPage} ===`);
  const questions = [
    "Apa saja persyaratan beasiswa?",
    "Dokumen apa yang harus diunggah?",
    "Berapa batas IPK minimal?",
    "Berapa panjang esai motivasi?",
    "Apakah saya memenuhi syarat?",
    "Kapan periode pendaftaran?",
    "Apa saja berkas yang diperlukan?",
    "Syarat IPK-nya berapa ya?",
  ];
  let pass = 0;
  for (const q of questions) {
    const r = selectRelevantChunks(chunks, q);
    const got = r.chunks.some(c => c.page === targetPage);
    if (got) pass++;
    console.log(`${got ? "PASS" : "FAIL"}  "${q}"  pages=[${r.coverage.searchedPages.join(",")}] complete=${r.coverage.complete}`);
  }
  console.log(`${pass}/${questions.length} hit target page`);
  return pass;
}

let total = 0;
total += run("/tmp/adv.txt", 35, "adversarial 40p");
total += run("/tmp/big.txt", 27, "homogeneous 30p");
console.log(`\nTOTAL: ${total}/16`);
