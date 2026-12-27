import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { makeNotion, makePhone } from "../tools/scriptable-mock.mjs";

const T = "2026-12-27T10:30:15+03:00";
const speak = (text, time = T) => `##fikir|${time}|konus|Capture Idea\n${text}`;
const content = (property) => (property.rich_text || property.title).map((t) => t.text.content).join("");
const setupPhone = (options) => {
  const notion = makeNotion();
  return { notion: notion.state, phone: makePhone({ server: notion.server, ...options }) };
};

test("konuşma aynen, gerekli alanlarla kaydedilir", async () => {
  const { notion, phone } = setupPhone();
  const text = "Işığın sesi olsaydı?\n\n  İkinci satır, “aynen” 💭";
  const { message, completed } = await phone.run({ parameter: speak(text) });
  assert.match(message, /^✓ Notion'a kaydedildi/);
  assert.ok(completed);
  const [page] = notion.pages;
  assert.equal(content(page["Orijinal metin"]), text);
  assert.equal(content(page["Fikir"]), "Işığın sesi olsaydı?");
  assert.equal(page["Durum"].select.name, "İşlenmedi");
  assert.equal(page["Kategori"].select.name, "Uncategorized");
  assert.equal(page["Yöntem"].select.name, "Konuş");
  assert.equal(content(page["Kaynak"]), "Capture Idea");
  assert.equal(page["Yakalanma"].date.start, T);
  assert.equal(page["Bağlantı"], undefined);
});

test("yeni Scriptable'ın Text Input alanı da kabul edilir", async () => {
  const { notion, phone } = setupPhone();
  assert.match((await phone.run({ texts: [speak("text input ile"), ""] })).message, /^✓ Notion/);
  assert.equal(content(notion.pages[0]["Orijinal metin"]), "text input ile");
  assert.match((await phone.run({ texts: [""] })).message, /Gönderilen: 0/);
});

test("çevrimdışı fikir kuyrukta kalır, bağlantı gelince gider", async () => {
  const { notion, phone } = setupPhone();
  notion.mode = "offline";
  const { message } = await phone.run({ parameter: speak("uçakta gelen fikir") });
  assert.match(message, /güvende, sırada: 1 \(internet yok\)/);
  assert.equal(phone.names("queue").length, 1);
  notion.mode = "ok";
  assert.match((await phone.run()).message, /Gönderilen: 1, sırada: 0/);
  assert.equal(notion.pages.length, 1);
  assert.equal(notion.pages[0]["Yakalanma"].date.start, T);
});

for (const mode of [401, 404, 429, 500, "gateway", 400]) {
  test(`Notion hatası (${mode}) fikri düşürmez`, async () => {
    const { notion, phone } = setupPhone();
    notion.mode = mode;
    assert.match((await phone.run({ parameter: speak("önemli") })).message, /güvende/);
    notion.mode = "ok";
    await phone.run();
    assert.equal(notion.pages.length, 1);
    assert.equal(phone.names("queue").length, 0);
  });
}

test("yanıtı kaybolan başarılı kayıt ikinci kez oluşturulmaz", async () => {
  const { notion, phone } = setupPhone();
  notion.mode = "lost-reply";
  await phone.run({ parameter: speak("tek olmalı") });
  notion.mode = "ok";
  await phone.run();
  assert.equal(notion.pages.length, 1);
  assert.equal(phone.names("sent").length, 1);
});

test("aynı metin 10 dakika içinde bir kez, sonra yeniden kaydedilir", async () => {
  const { notion, phone } = setupPhone();
  await phone.run({ parameter: speak("tekrar") });
  assert.match((await phone.run({ parameter: speak("tekrar ", "2026-12-27T10:32:00+03:00") })).message, /zaten kayıtlı/);
  assert.equal(notion.pages.length, 1);
  await phone.run({ parameter: speak("tekrar", "2026-12-27T11:30:00+03:00") });
  assert.equal(notion.pages.length, 2);
});

test("eşzamanlı iki çalışma aynı fikri iki kez göndermez", async () => {
  const { notion, phone } = setupPhone();
  notion.mode = "offline";
  await phone.run({ parameter: speak("yarış") });
  notion.mode = "ok";
  await Promise.all([phone.run(), phone.run({ widget: "small" })]);
  assert.equal(notion.pages.length, 1);
});

test("betik hiç çalışamadıysa fikir yedek dosyadan bir kez kurtarılır", async () => {
  const { notion, phone } = setupPhone();
  const backup = `${speak("kurtarılan bir")}\n${speak("kurtarılan iki", "2026-12-27T10:31:00+03:00")}\n`;
  phone.cloud.set("cloud/IdeaInbox/yedek.txt", backup);
  await phone.run();
  await phone.run();
  assert.deepEqual(notion.pages.map((p) => content(p["Orijinal metin"])), ["kurtarılan bir", "kurtarılan iki"]);
});

test("Scriptable yeniden kurulunca yedek dosya mükerrer kayıt üretmez", async () => {
  const { notion, phone } = setupPhone();
  phone.cloud.set("cloud/IdeaInbox/yedek.txt", `${speak("eski fikir")}\n`);
  await phone.run();
  for (const path of phone.names("sent")) phone.local.delete(path);
  assert.match((await phone.run()).message, /sırada: 0/);
  assert.equal(notion.pages.length, 1);
});

test("yedekte de bulunan yeni fikir tek kez kaydedilir", async () => {
  const { notion, phone } = setupPhone();
  phone.cloud.set("cloud/IdeaInbox/yedek.txt", `${speak("çift yol")}\n`);
  await phone.run({ parameter: speak("çift yol") });
  assert.equal(notion.pages.length, 1);
});

test("gönderirken kapanan çalışmanın fikri geri alınır", async () => {
  const { notion, phone } = setupPhone();
  notion.mode = "offline";
  await phone.run({ parameter: speak("yarım kalan") });
  const [path] = phone.names("queue");
  const now = Date.now();
  const id = path.split("/").pop().replace(".json", "");
  phone.local.set(`local/IdeaInbox/sending/${id}~${now}.json`, phone.local.get(path));
  phone.local.delete(path);
  notion.mode = "ok";
  await phone.run({ now: now + 60_000 });
  assert.equal(notion.pages.length, 0, "taze kilide dokunulmaz");
  await phone.run({ now: now + 4 * 60_000 });
  assert.equal(notion.pages.length, 1);
});

test("reddedilen bir kayıt diğerlerini bekletmez", async () => {
  const { notion, phone } = setupPhone();
  notion.mode = "offline";
  await phone.run({ parameter: speak("bozuk olan") });
  await phone.run({ parameter: speak("sağlam olan", "2026-12-27T10:40:00+03:00") });
  notion.mode = "ok";
  notion.rejectText = "bozuk olan";
  await phone.run();
  assert.deepEqual(notion.pages.map((p) => content(p["Fikir"])), ["sağlam olan"]);
  assert.equal(phone.names("queue").length, 1);
});

test("link: not, paylaşılan metin ve adres korunur", async () => {
  const { notion, phone } = setupPhone();
  const url = "https://example.com/a?x=1|2";
  await phone.run({ parameter: `##fikir|${T}|link|Save Link|${url}\nBunu kampanyada kullan\n##ham\n${url}` });
  await phone.run({ parameter: `##fikir|${T}|link|Save Link|\n\n##ham\nHarika bir yazı https://example.com/b` });
  await phone.run({ parameter: `##fikir|${T}|link|Save Link|https://www.example.com/c\n\n##ham\nhttps://www.example.com/c` });
  const [a, b, c] = notion.pages;
  assert.equal(a["Bağlantı"].url, url);
  assert.equal(content(a["Orijinal metin"]), "Bunu kampanyada kullan");
  assert.equal(b["Bağlantı"].url, "https://example.com/b");
  assert.equal(content(b["Orijinal metin"]), "Harika bir yazı https://example.com/b");
  assert.equal(content(c["Fikir"]), "example.com/c");
});

test("uzun metin eksiksiz ve Notion sınırında bölünür", async () => {
  const { notion, phone } = setupPhone();
  const text = "fikir💡".repeat(1500).trim();
  await phone.run({ parameter: speak(text) });
  const parts = notion.pages[0]["Orijinal metin"].rich_text;
  assert.ok(parts.every((p) => p.text.content.length <= 2000 && p.text.content.isWellFormed()));
  assert.equal(content(notion.pages[0]["Orijinal metin"]), text);
});

test("kategori yalnızca proje adı açıkça geçince atanır", async () => {
  const { notion, phone } = setupPhone({ categories: ["Mavi Işık", "Tom & Jerry", "Personal", "Uncategorized"] });
  const say = async (text) => {
    await phone.run({ parameter: speak(text) });
    return notion.pages.at(-1)["Kategori"].select.name;
  };
  assert.equal(await say("MAVİ IŞIK için kısa film"), "Mavi Işık");
  assert.equal(await say("tom ve jerry bölümü"), "Tom & Jerry");
  assert.equal(await say("personal branding üzerine"), "Uncategorized");
});

test("boş yakalama, başlıksız metin ve bozuk tarih", async () => {
  const { notion, phone } = setupPhone();
  assert.match((await phone.run({ parameter: speak("  \n") })).message, /^Boş/);
  assert.match((await phone.run({ parameter: "" })).message, /^Boş/);
  await phone.run({ parameter: "başlıksız düz metin" });
  await phone.run({ parameter: speak("tarih bozuk", "27 Ara 2026 10:30") });
  assert.deepEqual(notion.pages.map((p) => content(p["Orijinal metin"])), ["başlıksız düz metin", "tarih bozuk"]);
});

test("kurulumdan önce yakalanan fikir bekler", async () => {
  const { notion, phone } = setupPhone({ configured: false });
  assert.match((await phone.run({ parameter: speak("erken") })).message, /kurulum eksik/);
  assert.equal(notion.calls.length, 0);
  assert.equal(phone.names("queue").length, 1);
});

const sourceProperties = {
  "Fikir": "title", "Orijinal metin": "rich_text", "Durum": "select", "Kategori": "select", "Yöntem": "select",
  "Kaynak": "rich_text", "Bağlantı": "url", "Yakalanma": "date", "Yakalama ID": "rich_text",
};
const dataSource = (skip) => ({
  id: "ds",
  properties: Object.fromEntries(Object.entries(sourceProperties).filter(([n]) => n !== skip)
    .map(([n, type]) => [n, { type, [type]: { options: [{ name: "Mavi Işık" }] } }])),
});

test("kurulum gelen kutusunu bulur, anahtarı yalnızca Keychain'e yazar", async () => {
  const { notion, phone } = setupPhone({ configured: false });
  notion.sources = [dataSource()];
  const { alerts } = await phone.run({ app: true, answers: [{ text: " ntn_gizli " }] });
  assert.match(alerts.at(-1), /^Hazır/);
  assert.equal(phone.keychain.get("idea-inbox.notion-token"), "ntn_gizli");
  assert.ok(![...phone.local.values(), ...phone.cloud.values()].join().includes("ntn_gizli"));
  assert.deepEqual(JSON.parse(phone.local.get("local/IdeaInbox/settings.json")), { dataSourceId: "ds", categories: ["Mavi Işık"] });
});

test("kurulum eksik alanı söyler ve anahtarı kaydetmez", async () => {
  const { notion, phone } = setupPhone({ configured: false });
  notion.sources = [dataSource("Durum")];
  const { alerts } = await phone.run({ app: true, answers: [{ text: "ntn_x" }] });
  assert.match(alerts.at(-1), /Eksik.*Durum/);
  assert.equal(phone.keychain.size, 0);
});

const flat = (node) => [node, ...node.children.flatMap(flat)];

test("widget'lar doğru kestirmeleri açar", async () => {
  const { phone } = setupPhone();
  const small = (await phone.run({ widget: "small" })).widget;
  assert.equal(small.url, "shortcuts://run-shortcut?name=Write%20Idea");
  assert.equal((await phone.run({ widget: "small", widgetParameter: "speak" })).widget.url, "shortcuts://run-shortcut?name=Capture%20Idea");
  const medium = (await phone.run({ widget: "medium" })).widget;
  assert.deepEqual(flat(medium).filter((n) => n.url).map((n) => decodeURIComponent(n.url.split("=")[1])),
    ["Write Idea", "Capture Idea", "Save Link"]);
});

test("büyük widget çevrimdışıyken önbelleği ve bekleyenleri gösterir", async () => {
  const { notion, phone } = setupPhone();
  await phone.run({ parameter: speak("Notion'daki fikir") });
  await phone.run({ widget: "large" });
  notion.mode = "offline";
  await phone.run({ parameter: speak("bekleyen fikir", "2026-12-27T10:50:00+03:00") });
  const texts = flat((await phone.run({ widget: "large" })).widget).map((n) => n.text).filter(Boolean);
  assert.ok(texts.includes("2") && texts.includes("unprocessed"));
  assert.ok(texts.includes("Notion'daki fikir") && texts.includes("bekleyen fikir") && texts.includes("queued"));
});

test("kaynak dosyada anahtar yok", () => {
  const code = readFileSync(new URL("../IdeaInbox.js", import.meta.url), "utf8");
  assert.doesNotMatch(code, /(ntn|secret)_[A-Za-z0-9]{8,}/);
});
