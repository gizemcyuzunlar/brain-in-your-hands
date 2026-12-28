import test from "node:test";
import assert from "node:assert/strict";
import { contentMinWidth, createWorld, flatten, texts } from "./scriptable-mock.mjs";
import { NOW, POSTS, SETTINGS, notion, post, snapshotDays } from "./fixtures.mjs";

const TOKEN = "ntn_gizli_test_anahtari";
const world = (options = {}) => createWorld({ now: NOW, settings: SETTINGS, token: TOKEN, respond: notion(), ...options });
const has = (widget, part) => assert.ok(texts(widget).some((t) => t.includes(part)), `"${part}" yok: ${JSON.stringify(texts(widget))}`);
const lacks = (widget, part) => assert.ok(!texts(widget).some((t) => t.includes(part)), `"${part}" olmamalı`);

test("güncel veri: büyük widget tüm bölümleri gösterir", async () => {
  const widget = await world().run("large");
  for (const part of ["12.600", "↑ 140 · 7 gün", "Erişim · 30 gün", "%25,2", "2 / 4", "0 / 1",
    "Seçim paradoksu", "Yarın 19:00", "Neden erteleriz", "18,4 bin görüntülenme", "Güncel", "Yenileme 14:30"]) has(widget, part);
  const total = snapshotDays().slice(-30).reduce((sum, [, , reach]) => sum + reach, 0);
  has(widget, `${(total / 1000).toFixed(1).replace(".", ",")} bin`);
});

test("küçük widget'ta tek bağlantı, ortada öğe bağlantıları var", async () => {
  const small = await world().run("small");
  assert.equal(small.url, SETTINGS.links.performance);
  assert.ok(!flatten(small).slice(1).some((node) => node.url));
  const medium = await world().run("medium");
  const urls = flatten(medium).map((node) => node.url).filter(Boolean);
  assert.deepEqual(urls, [SETTINGS.links.goal, SETTINGS.links.analytics, "https://www.notion.so/d"]);
  has(medium, "Seçim paradoksu");
});

test("pazartesi başlayan hafta: önceki pazar yayını sayılmaz, hedef aşımı görünür", async () => {
  const posts = [...POSTS, ...Array.from({ length: 3 }, () => post({ stage: "Yayınlandı", format: "Reels", published: "2027-03-10" }))];
  const widget = await world({ respond: notion({ posts }) }).run("large");
  has(widget, "5 / 4");
  has(widget, "0 / 1");
});

test("gün sınırı İstanbul saatine göre hesaplanır", async () => {
  // UTC'de hâlâ pazar, İstanbul'da pazartesi 01:00.
  const posts = [post({ stage: "Yayınlandı", format: "Reels", published: "2027-03-07" })];
  const widget = await world({ now: "2027-03-07T22:00:00Z", respond: notion({ posts }) }).run("large");
  has(widget, "0 / 4");
});

test("günlük özet yoksa elle girilen sayı açıkça işaretlenir, büyüme ve erişim uydurulmaz", async () => {
  const widget = await world({ respond: notion({ days: null }) }).run("large");
  for (const part of ["1.500", "Elle, 1 Mar", "7 günlük değişim yok", "Günlük erişim verisi yok", "Eksik veri", "—"]) has(widget, part);
  assert.ok(!flatten(widget).some((node) => node.kind === "image"));
});

test("hiç takipçi verisi yoksa sıfır değil çizgi gösterilir", async () => {
  const widget = await world({ respond: notion({ days: null, manual: null }) }).run("small");
  assert.ok(texts(widget).includes("—"));
  has(widget, "— · hedef 50.000");
  has(widget, "Veri yok");
  lacks(widget, "%0");
});

test("bozuk günlük özet elle girilen sayıya düşer", async () => {
  const widget = await world({ respond: notion({ snapshotText: '{"schema":"creator-dashboard/1","days":[[' }) }).run("medium");
  has(widget, "1.500");
  has(widget, "Eksik veri");
});

test("eski özet tarihiyle ve 'Eski veri' olarak gösterilir", async () => {
  const widget = await world({ respond: notion({ days: snapshotDays({ last: "2027-03-05" }) }) }).run("medium");
  has(widget, "Eski veri");
  has(widget, "5 Mar verisi");
  lacks(widget, "Güncel");
});

test("eksik günler: büyüme hesaplanmaz, çizgide boşluk kalır, gün sayısı yazılır", async () => {
  const days = snapshotDays().map(([day, followers, reach]) => {
    if (day === "2027-03-02") return [day, null, reach];
    return day === "2027-03-06" ? [day, followers, null] : [day, followers, reach];
  });
  const widget = await world({ respond: notion({ days }) }).run("medium");
  has(widget, "Değişim verisi yok");
  has(widget, "Erişim · 29 günlük veri");
  const { path } = flatten(widget).find((node) => node.kind === "image").image;
  assert.equal(path.match(/M/g).length, 2);
});

test("takipçi kaybı eksi olarak, sabit seri hatasız çizilir", async () => {
  const days = snapshotDays({ followers: (i) => 2000 - i, reach: () => 0 });
  const widget = await world({ respond: notion({ days }) }).run("medium");
  has(widget, "↓ 7 · 7 gün");
  assert.ok(!flatten(widget).find((node) => node.kind === "image").image.path.includes("NaN"));
});

test("planlı ve yakın tarihli yayın yoksa bunu söyler", async () => {
  const widget = await world({ respond: notion({ posts: [] }) }).run("large");
  has(widget, "Planlanmış içerik yok");
  has(widget, "Bu dönemde ölçülmüş yayın yok");
});

test("saati geçmiş plan 'sıradaki' sayılmaz", async () => {
  const posts = [post({ title: "Kaçan", stage: "Planlandı", planned: "2027-03-10T09:00:00+03:00" })];
  has(await world({ respond: notion({ posts }) }).run("medium"), "Planlanmış içerik yok");
});

test("30 günde yayın yoksa 90 gün denenir ve etikette yazar", async () => {
  const posts = [post({ title: "Eski", stage: "Yayınlandı", format: "Reels", published: "2027-01-10", dataDate: "2027-02-01", views: 500 })];
  const widget = await world({ respond: notion({ posts }) }).run("large");
  has(widget, "Son 90 gün");
  has(widget, "1 Şub verisi");
});

test("süresi dolmuş anahtar: önbellek korunur, durum ve eski zaman görünür", async () => {
  const w = world();
  await w.run("large");
  w.now = new Date("2027-03-10T14:30:00Z");
  w.respond = () => ({ status: 401, body: { code: "unauthorized" } });
  const widget = await w.run("large");
  for (const part of ["Anahtar geçersiz", "12.600", "Yenileme 14:30"]) has(widget, part);
});

test("ilk çalıştırmada anahtar geçersizse sayı gösterilmez", async () => {
  const widget = await world({ respond: () => ({ status: 401 }) }).run("large");
  has(widget, "Anahtar geçersiz");
  has(widget, "Yenileme hiç");
  has(widget, "— / 4");
});

test("çevrimdışı: son iyi veri gösterilir ve ertesi gün tarihiyle yazılır", async () => {
  const w = world();
  await w.run("medium");
  w.now = new Date("2027-03-11T06:00:00Z");
  w.respond = () => { throw new Error("offline"); };
  const widget = await w.run("medium");
  for (const part of ["Çevrimdışı", "12.600", "Yenileme 10 Mar 14:30"]) has(widget, part);
});

test("kısmi hata: bir kaynak düşerse diğeri yenilenir", async () => {
  const widget = await world({
    respond: notion({ override: (r) => (r.url.includes("goal-id") ? { status: 404 } : null) }),
  }).run("large");
  has(widget, "Notion izni yok");
  has(widget, "Neden erteleriz");
  has(widget, "2 / 4");
});

test("sunucu hatası, bozuk yanıt ve alan adı değişikliği ayrı durumlardır", async () => {
  for (const [response, label] of [
    [{ status: 503 }, "Notion yanıtsız"], [{ body: "<html>" }, "Notion yanıtsız"], [{ status: 400 }, "Notion alanı değişmiş"],
  ]) has(await world({ respond: () => response }).run("medium"), label);
});

test("istek sınırı: Retry-After süresi dolmadan yeniden istek atılmaz", async () => {
  const w = world({ respond: () => ({ status: 429, headers: { "retry-after": "7200" } }) });
  const widget = await w.run("medium");
  has(widget, "Notion sınırı");
  assert.equal(widget.refreshAfterDate.toISOString(), "2027-03-10T13:30:00.000Z");
  const sent = w.requests.length;
  w.now = new Date("2027-03-10T13:00:00Z");
  await w.run("medium");
  assert.equal(w.requests.length, sent);
  w.now = new Date("2027-03-10T13:31:00Z");
  w.respond = notion();
  has(await w.run("medium"), "Güncel");
});

test("önbellek süresi dolmadan ağa çıkılmaz", async () => {
  const w = world();
  await w.run("small");
  assert.equal(w.requests.length, 3);
  w.now = new Date("2027-03-10T11:50:00Z");
  await w.run("large");
  assert.equal(w.requests.length, 3);
  w.now = new Date("2027-03-10T12:30:00Z");
  await w.run("large");
  assert.equal(w.requests.length, 6);
});

test("bozuk önbellek yok sayılır", async () => {
  const widget = await world({ files: { "/docs/creator-dashboard-cache.json": "{bozuk" } }).run("small");
  has(widget, "Güncel");
});

test("ayar dosyası ya da anahtar yoksa kurulum mesajı çıkar ve istek atılmaz", async () => {
  for (const options of [{ settings: null }, { token: null }]) {
    const w = world(options);
    has(await w.run("small"), "Kurulum gerekli");
    assert.equal(w.requests.length, 0);
  }
});

test("güvenlik: yalnızca okuma istekleri; anahtar önbelleğe, günlüğe ya da widget'a yazılmaz", async () => {
  const w = world();
  const widget = await w.run("large");
  for (const request of w.requests) {
    assert.ok(request.url.startsWith("https://api.notion.com/v1/"));
    assert.ok(request.method === "GET" || request.url.endsWith("/query"));
    assert.ok(!request.url.includes(TOKEN));
  }
  assert.ok(!JSON.stringify([w.files, w.logs, widget]).includes(TOKEN));
});

test("sabit genişlikli hiçbir yığın taşmaz (iOS'ta taşan sütunun sol kenarı kesilir)", async () => {
  const full = snapshotDays({ followers: () => 50000 });
  for (const respond of [notion(), notion({ days: null }), notion({ days: full })]) {
    for (const family of ["small", "medium", "large"]) {
      for (const node of flatten(await world({ respond }).run(family))) {
        if (node.kind !== "stack" || !node.size || !(node.size.width > 0)) continue;
        assert.ok(contentMinWidth(node) <= node.size.width + 0.01, `${family}: ${contentMinWidth(node)} > ${node.size.width}`);
      }
    }
  }
});

test("çizgi grafiği sabit genişlikli bir kutunun içinde değildir (kesilemez)", async () => {
  for (const family of ["medium", "large"]) {
    const boxes = flatten(await world().run(family)).filter((node) => node.size && node.size.width > 0);
    assert.ok(!boxes.some((box) => flatten(box).some((node) => node.kind === "image")), family);
  }
});
