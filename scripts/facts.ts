import { chunkPages, selectRelevantChunks } from "../lib/retrieval";
import fs from "fs";

const pages = fs.readFileSync("/tmp/adv.txt", "utf8").split("\f")
  .map((t, i) => ({ page: i + 1, text: t })).filter(p => p.text.trim());
const chunks = chunkPages(pages);

const facts = ["3,50", "transkrip", "identitas", "500"];
for (const q of ["Apa saja persyaratan beasiswa?", "Dokumen apa yang harus diunggah?"]) {
  const r = selectRelevantChunks(chunks, q);
  const blob = r.chunks.map(c => c.text).join("\n").toLowerCase();
  console.log(`\nQ: ${q}`);
  console.log("  excerpt chars:", blob.length, "| chunks:", r.chunks.length);
  for (const f of facts) console.log(`  ${blob.includes(f.toLowerCase()) ? "OK  " : "MISS"} "${f}"`);
  const p35 = r.chunks.find(c => c.page === 35);
  console.log("  p35 excerpt length:", p35 ? p35.text.length : 0);
  console.log("  p35 tail:", p35 ? JSON.stringify(p35.text.slice(-90)) : "-");
}
