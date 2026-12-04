import { chromium } from "@playwright/test";
const withUploads = process.argv[2] === "up";
const b = await chromium.launch({ channel: "chrome" });
const p = await b.newPage({ viewport: { width: 1400, height: 1100 } });
const logs = []; p.on("console", (m) => (m.type() === "error") && logs.push(m.text().slice(0, 300)));
p.on("pageerror", (e) => logs.push("pageerror " + e.message));
await p.goto("http://localhost:3000/zz-studio-test", { waitUntil: "networkidle", timeout: 180000 });
await p.waitForTimeout(2000);
if (withUploads) { await p.locator('input[type="file"][multiple]').last().setInputFiles(["public/images/menu/cat-birthday-cakes.webp"]); await p.waitForTimeout(1000); }
await p.getByRole("button", { name: "Square post" }).click();
await p.getByRole("button", { name: "Export video" }).click();
const seen = [];
for (let i = 0; i < 8; i++) { await p.waitForTimeout(10000); seen.push(await p.locator("button:has-text('Rendering'), button:has-text('Export video')").first().innerText()); }
console.log(withUploads ? "with upload:" : "no upload:", seen.join(" | "));
console.log(logs.slice(0, 5).join("\n") || "no errors");
await b.close();
