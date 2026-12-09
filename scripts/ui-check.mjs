import { chromium } from "playwright";

const browser = await chromium.launch({
  executablePath: "/root/.cache/ms-playwright/chromium-1217/chrome-linux64/chrome",
  args: ["--no-sandbox"],
});
const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
page.on("console", (m) => {
  if (m.type() === "error") console.log("console error:", m.text());
});

await page.goto("http://127.0.0.1:3100/analyze", { waitUntil: "domcontentloaded" });
await page.setInputFiles('input[type="file"]', "../ScholarShipLens_Testing_Pack.pdf");

await page.getByRole("button", { name: /Analyze document/i }).click();
await page.waitForSelector("textarea", { timeout: 120000 });
await page.waitForTimeout(4000);
await page.screenshot({ path: "../screenshots/ui-analysis.png", fullPage: false });
console.log("analysis screenshot done");

const chatInput = page.locator("textarea").first();
await chatInput.fill("Dokumen apa yang harus diunggah?");
await chatInput.press("Enter");
await page.waitForTimeout(25000);
await page.screenshot({ path: "../screenshots/ui-chat.png", fullPage: false });
console.log("chat screenshot done");

const body = await page.locator("body").innerText();
console.log("has 3,50:", body.includes("3,50"));
console.log("has transkrip:", /transkrip/i.test(body));

await browser.close();
