// src/ -> index.html: one file with the images and English text inside.
// Every day is also written as plain HTML, so the plan is readable where scripts are off (iPhone file preview).
import { chromium } from "playwright";
import { readFileSync, writeFileSync, readdirSync } from "node:fs";
const at = p => new URL(p, import.meta.url);
let html = readFileSync(at("src/index.html"), "utf8");
const once = (a, b) => { if (html.split(a).length !== 2) throw new Error("build: expected once in src/index.html: " + a); html = html.replace(a, () => b); };

const browser = await chromium.launch(), page = await browser.newPage();
await page.clock.setFixedTime(new Date("2026-12-01T12:00:00")); // before the trip: no "today" marks in the static copy
await page.goto(at("src/index.html").href);
let { main, rail } = await page.evaluate(() => {
  const a = document.getElementById("app"), r = document.getElementById("rail");
  a.querySelectorAll('.hl,.line .th,[data-view="map"],.strip-h,.strip,.count,.bgi,.swipe-hint,.nu,[data-drv],[data-mapday],.hlinks [data-mapsel]').forEach(e => e.remove());
  a.querySelectorAll(".hsub a").forEach(e => { e.previousSibling.textContent = e.previousSibling.textContent.replace(/ · $/, ""); e.remove(); });
  a.querySelectorAll("[data-view]").forEach(v => { v.hidden = false; v.id = v.dataset.view; });
  r.querySelector('[href="#map"]').remove();
  r.querySelectorAll("[aria-current]").forEach(e => e.removeAttribute("aria-current"));
  return { main: a.innerHTML, rail: r.innerHTML };
});
await browser.close();

for (const f of readdirSync(at("src/img"), { recursive: true }).map(f => f.replaceAll("\\", "/")).filter(f => f.endsWith(".webp"))) {
  const key = f.replace(".webp", ""), tag = `src="img/${f}"`;
  if (!main.includes(tag)) { console.log("not used:", f); continue; }
  main = main.replace(tag, `src="data:image/webp;base64,${readFileSync(at("src/img/" + f)).toString("base64")}" data-k="${key}"`);
}
if (/src="img\//.test(main)) throw new Error("build: an image was not embedded");
once('<main id="app"></main>', `<main id="app">${main}</main>`);
html = html.replace(/(<nav class="rail"[^>]*>)<\/nav>/, (_, a) => a + rail + "</nav>");
once("const srcOf = name => `img/${name}.webp`;", "const srcOf = name => IMG[name];");
once('<script src="en.js"></script>\n<script>\n(() => {', `<script>\n${readFileSync(at("src/en.js"), "utf8")}</script>\n<script>\n(() => {\nconst IMG = Object.fromEntries([...document.querySelectorAll("#app img[data-k]")].map(i => [i.dataset.k, i.src]));`);
writeFileSync(at("index.html"), html);
console.log("index.html", Math.round(Buffer.byteLength(html) / 1024) + " KB");
