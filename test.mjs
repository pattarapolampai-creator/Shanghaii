// Opens src/ and the built file at 4 sizes in both languages and uses every view, pin and button.
import { chromium } from "playwright";
import { readFileSync } from "node:fs";
const at = p => new URL(p, import.meta.url), bad = [];
const DAYS = ["12-26","12-27","12-28","12-29","12-30","12-31","01-01","01-02","01-03","01-04"];
const VIEWS = ["overview","map",...DAYS.map(d => "day-" + d)];
const browser = await chromium.launch();
const open = async (url, opt = {}, time = "2026-12-28T15:00:00", enter = true) => {
  const ctx = await browser.newContext(opt), p = await ctx.newPage(); p.setDefaultTimeout(5000);
  p.on("pageerror", e => bad.push(`${url} ${e.message}`));
  await p.route(/fonts\.(googleapis|gstatic)\.com/, r => r.abort());
  await p.clock.setFixedTime(new Date(time)); await p.goto(url); await p.waitForTimeout(150); if (enter) { await p.click(".wel-go"); await p.waitForSelector(".wel", { state: "detached" }); } return p;
};
for (const file of ["src/index.html", "index.html"]) for (const lang of ["th", "en"]) for (const width of [360, 390, 768, 1200]) {
  const tag = `${file} ${lang} ${width}`, p = await open(at(file).href + "?lang=" + lang, { viewport: { width, height: 850 } });
  for (const id of VIEWS) {
    await p.evaluate(i => location.hash = i, id); await p.waitForTimeout(60);
    (await p.evaluate(([id, lang]) => {
      const v = document.querySelector(`[data-view="${id}"]`), o = [];
      if ([...document.querySelectorAll("[data-view]")].filter(x => x.offsetParent).length !== 1 || v.hidden) o.push("wrong view shown");
      if (document.documentElement.scrollWidth > innerWidth) o.push("sideways scroll");
      if ([...v.querySelectorAll("img")].some(i => i.complete && !i.naturalWidth)) o.push("broken image");
      if (/undefined|NaN|\[object/.test(v.innerText)) o.push("bad text");
      if (lang === "th" && /Day \d+\/10/.test(v.innerText)) o.push("English in Thai view");
      let last = 0;
      v.querySelectorAll(".ev").forEach(e => { const m = (e.dataset.t.match(/\d\d:\d\d/g) || []).map(t => +t.slice(0, 2) * 60 + +t.slice(3)); if (!m.length) return; if (m[0] < last && !/^ถึง/.test(e.dataset.t)) o.push("times overlap at " + e.dataset.t); last = m.at(-1); });
      return o;
    }, [id, lang])).forEach(x => bad.push(`${tag} ${id}: ${x}`));
  }
  await p.evaluate(() => location.hash = "map");
  for (const d of ["", ...DAYS]) {
    await p.click(`#mdays [data-mday="${d}"]`);
    for (let i = 0, n = await p.locator("#mlist .mitem").count(); i < n; i++) {
      await p.locator("#mlist .mitem").nth(i).click();
      if (await p.locator(".pin.sel").count() !== 1) bad.push(`${tag} map ${d} #${i}: no pin selected`);
    }
  }
  for (const b of ["#zin", "#zin", "#zout", "#themebtn", "#themebtn", "#themebtn"]) await p.click(b);
  await p.evaluate(() => location.hash = "day-12-28"); await p.click('[data-view="day-12-28"] [data-drv]');
  if (!await p.locator("#drv[open]").count()) bad.push(tag + ": driver card did not open"); else await p.click("#drv-close");
  await p.click("#langbtn"); await p.click("#langbtn");
  const h = await p.locator('[data-view="day-12-28"] h2').innerText(); if ((lang === "en") !== /and/.test(h)) bad.push(tag + ": language did not switch back: " + h);
  const miss = await p.evaluate(() => [...(window.TRIP_MISSING || [])]); if (miss.length) bad.push(tag + ": no English for " + miss.join(" | "));
  await p.context().close();
}
for (const t of ["2026-12-01T10:00:00", "2026-12-26T19:30:00", "2027-01-04T10:00:00", "2027-02-01T10:00:00"]) { // before, during, after
  const p = await open(at("index.html").href + "?lang=en", {}, t), m = await p.evaluate(() => [...(window.TRIP_MISSING || [])]);
  if (m.length) bad.push(t + ": no English for " + m.join(" | ")); await p.context().close();
}
for (const [width, height] of [[360, 640], [390, 844], [768, 1024], [1440, 800]]) for (const lang of ["th", "en"]) { // welcome screen
  const url = at("index.html").href + "?lang=" + lang, tag = `welcome ${lang} ${width}`, p = await open(url, { viewport: { width, height } }, undefined, false);
  (await p.evaluate(() => { const o = [], a = document.querySelector(".wel-all").getBoundingClientRect(), h = document.querySelector(".wel-line").getBoundingClientRect(), s = document.querySelector(".wel-sub").getBoundingClientRect();
    if (a.bottom > innerHeight) o.push("buttons below the screen"); if (s.bottom > h.top) o.push("title covers the line"); if (document.querySelector(".wel").scrollWidth > innerWidth) o.push("too wide");
    if (window.TRIP_MISSING) o.push("no English for " + [...TRIP_MISSING].join(" | ")); return o; })).forEach(x => bad.push(tag + ": " + x));
  await p.click(".wel-all"); await p.waitForSelector(".wel", { state: "detached" });
  if (await p.evaluate(() => location.hash) !== "#overview") bad.push(tag + ": did not open the overview");
  await p.goto(url); await p.waitForTimeout(150); if (await p.locator(".wel").count()) bad.push(tag + ": shown twice in one day");
  await p.click("#again"); if (!await p.locator(".wel").count()) bad.push(tag + ": footer button does not open it"); await p.keyboard.press("Escape"); await p.waitForSelector(".wel", { state: "detached" });
  await p.context().close();
  const q = await open(url + "#day-12-30", { viewport: { width, height } }, undefined, false); if (await q.locator(".wel").count()) bad.push(tag + ": covers a link to one day"); await q.context().close();
}
{ // file previews: inside a sandboxed frame, and with scripts off
  const p = await (await browser.newContext()).newPage(); await p.setContent('<iframe sandbox="allow-scripts"></iframe>');
  await p.evaluate(h => document.querySelector("iframe").srcdoc = h, readFileSync(at("index.html"), "utf8")); await p.waitForTimeout(600);
  const v = await p.frames()[1].evaluate(() => { document.querySelector(".wel-go")?.click(); document.querySelector('#rail a[href="#day-12-30"]').click(); return document.querySelector("[data-view]:not([hidden])").dataset.view; });
  if (v !== "day-12-30") bad.push("sandboxed preview: day did not change");
  const q = await (await browser.newContext({ javaScriptEnabled: false })).newPage(); await q.goto(at("index.html").href);
  if ((await q.locator("main").innerText()).length < 5000) bad.push("scripts off: page is empty");
}
await browser.close();
console.log(bad.length ? [...new Set(bad)].join("\n") + `\n${bad.length} problems` : "All checks passed");
process.exit(bad.length ? 1 : 0);
