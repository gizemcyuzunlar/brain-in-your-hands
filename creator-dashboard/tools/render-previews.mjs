// Önizlemeleri örnek (uydurma) veriyle üretir: node creator-dashboard/tools/render-previews.mjs
// Playwright gerekir. Widget kodunun kendisi çalışır; yalnızca iOS çizimi HTML ile taklit edilir.
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import { createWorld, toHtml } from "../tests/scriptable-mock.mjs";
import { NOW, SETTINGS, notion, snapshotDays } from "../tests/fixtures.mjs";

const SIZES = { small: [162, 162], medium: [344, 162], large: [344, 366] };

export async function renderSheet({ title, note, scenarios, output, fontCss = "" }) {
  const cards = [];
  for (const { label, family, theme, world } of scenarios) {
    const [width, height] = SIZES[family];
    const widget = await createWorld(world).run(family);
    cards.push(`<figure class="${theme}"><div class="w" style="width:${width}px;height:${height}px;background:${widget.backgroundColor[theme]}">${toHtml(widget, theme)}</div><figcaption>${label}</figcaption></figure>`);
  }
  const html = `<!doctype html><meta charset="utf-8"><style>${fontCss}
    body{margin:0;padding:28px;background:#c9c5bb;font:13px Inter,sans-serif;color:#2b2a27;width:fit-content;max-width:1000px}
    h1{font:22px Gelasio,Georgia,serif;margin:0 0 4px} p{margin:0 0 22px}
    main{display:flex;flex-wrap:wrap;gap:22px;align-items:flex-start} figure{margin:0}
    .w{border-radius:24px;overflow:hidden} figcaption{margin-top:7px;font-size:12px}</style>
    <h1>${title}</h1><p>${note}</p><main>${cards.join("")}</main>`;
  const { chromium } = createRequire(import.meta.url)("playwright");
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1056, height: 600 }, deviceScaleFactor: 2 });
  await page.setContent(html);
  await page.evaluate(() => document.fonts.ready);
  const problems = await page.evaluate(() => [...document.querySelectorAll(".w")].flatMap((box) => {
    const limit = box.getBoundingClientRect();
    const spill = [...box.querySelectorAll("*")].filter((node) => {
      const r = node.getBoundingClientRect();
      return r.bottom > limit.bottom - 8 || r.right > limit.right - 8;
    }).filter((node) => node !== box.firstElementChild);
    const cut = [...box.querySelectorAll("[data-text]")].filter((node) => node.scrollWidth > node.clientWidth + 1);
    const caption = box.nextSibling.textContent;
    return [...spill.map((n) => `${caption}: taşma: ${n.textContent}`), ...cut.map((n) => `${caption}: kısaldı: ${n.textContent}`)];
  }));
  await page.locator("body").screenshot({ path: output });
  await browser.close();
  return problems;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const base = { now: NOW, settings: SETTINGS, token: "ornek", respond: notion() };
  const out = (name) => fileURLToPath(new URL(`../previews/${name}.png`, import.meta.url));
  const note = "ÖRNEK VERİ: sayılar ve başlıklar uydurmadır, gerçek hesap verisi değildir.";
  const jobs = [
    ...["small", "medium", "large"].map((family) => ({
      title: { small: "Küçük", medium: "Orta", large: "Büyük" }[family], output: out(family),
      scenarios: ["light", "dark"].map((theme) => ({ label: theme === "light" ? "Açık" : "Koyu", family, theme, world: base })),
    })),
    {
      title: "Eksik, eski ve hatalı veri durumları", output: out("states"),
      scenarios: [
        ["Günlük özet yok", { respond: notion({ days: null }) }],
        ["Eski özet", { respond: notion({ days: snapshotDays({ last: "2027-03-05" }) }) }],
        ["Anahtar geçersiz, önbellek yok", { respond: () => ({ status: 401 }) }],
        ["Kurulum yapılmamış", { token: null }],
      ].map(([label, change]) => ({ label, family: "medium", theme: "light", world: { ...base, ...change } })),
    },
  ];
  for (const job of jobs) for (const problem of await renderSheet({ note, ...job })) console.log(problem);
}
