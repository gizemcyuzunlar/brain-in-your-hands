// Idea Inbox: Before it disappears. Capture now. Organize later.
//
// Tek betik, dört çalışma biçimi:
//   Kestirme + metin  -> fikri önce cihaza yazar, sonra Notion'a gönderir
//   Kestirme, metinsiz -> yalnızca bekleyenleri eşitler
//   Widget            -> bekleyenleri eşitler, widget'ı çizer
//   Uygulama          -> kurulum ve bakım menüsü
//
// Notion anahtarı bu dosyaya YAZILMAZ; iOS Keychain'de saklanır.

const SHORTCUTS = { write: "Write Idea", speak: "Capture Idea", link: "Save Link" };

// İsteğe bağlı: fikirde geçen kelime -> Notion'daki Kategori adı.
// Örnek: { "podcast": "Creative Tech" }
// Birden çok kelimeli kategori adları metinde geçerse zaten otomatik eşleşir.
const ALIASES = {};

const INBOX_TITLE = "Idea Inbox";
const NOTION = "https://api.notion.com/v1/";
const NOTION_VERSION = "2025-09-03";
const TOKEN_KEY = "idea-inbox.notion-token";
const DUPLICATE_WINDOW_MS = 10 * 60 * 1000;
const STALE_CLAIM_MS = 3 * 60 * 1000;
const REQUEST_TIMEOUT_S = 8;
const RUN_BUDGET_MS = 12 * 1000;
const METHODS = { yaz: "Yaz", konus: "Konuş", link: "Link" };
const DEFAULT_SOURCE = { yaz: SHORTCUTS.write, konus: SHORTCUTS.speak, link: SHORTCUTS.link };
const SCHEMA = {
  "Fikir": "title", "Orijinal metin": "rich_text", "Durum": "select", "Kategori": "select",
  "Yöntem": "select", "Kaynak": "rich_text", "Bağlantı": "url", "Yakalanma": "date",
  "Yakalama ID": "rich_text",
};

// ---------- Yerel depo ----------
// Her fikir ayrı bir dosyadır: queue/ (bekliyor) -> sending/ (gönderiliyor) -> sent/ (Notion'da).
// Böylece widget ile kestirme aynı anda çalışsa da ortak bir dosyayı ezmezler.

const fm = FileManager.local();
const ROOT = fm.joinPath(fm.documentsDirectory(), "IdeaInbox");
const DIR = {};
for (const name of ["queue", "sending", "sent", "corrupt"]) {
  DIR[name] = fm.joinPath(ROOT, name);
  if (!fm.fileExists(DIR[name])) fm.createDirectory(DIR[name], true);
}
const SETTINGS_PATH = fm.joinPath(ROOT, "settings.json");
const CACHE_PATH = fm.joinPath(ROOT, "widget-cache.json");

function list(dir) {
  return fm.listContents(DIR[dir]).filter((name) => name.endsWith(".json")).sort();
}

function idOf(fileName) {
  return fileName.replace(/\.json$/, "").split("~")[0];
}

function readJSON(path, fallback) {
  try {
    return JSON.parse(fm.readString(path));
  } catch (_) {
    return fallback;
  }
}

// Önce geçici ada yazılır: yarım kalan yazma, kuyrukta bozuk dosya bırakmaz.
function writeJSON(path, value) {
  const temporary = `${path}.${Date.now()}.tmp`;
  fm.writeString(temporary, JSON.stringify(value));
  fm.move(temporary, path);
}

function pendingCount() {
  return list("queue").length + list("sending").length;
}

// ---------- Yakalama ----------

// 53 bitlik özet (cyrb53). Güvenlik için değil, aynı metni tanımak için.
function hash(text) {
  let a = 0xdeadbeef;
  let b = 0x41c6ce57;
  for (let i = 0; i < text.length; i++) {
    const code = text.charCodeAt(i);
    a = Math.imul(a ^ code, 2654435761);
    b = Math.imul(b ^ code, 1597334677);
  }
  a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909);
  b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909);
  return (4294967296 * (2097151 & b) + (a >>> 0)).toString(36);
}

function parseDate(text) {
  const iso = text.trim().replace(/([+-]\d{2})(\d{2})$/, "$1:$2");
  return /^\d{4}-\d{2}-\d{2}T/.test(iso) && !isNaN(new Date(iso)) ? iso : null;
}

function stampOf(date) {
  return date.toISOString().replace(/\.\d+/, "").replace(/[-:]/g, "");
}

function timeOfId(id) {
  const m = id.match(/^(\d{4})(\d\d)(\d\d)T(\d\d)(\d\d)(\d\d)Z-/);
  return m ? Date.UTC(+m[1], m[2] - 1, +m[3], +m[4], +m[5], +m[6]) : NaN;
}

function makeCapture(rawDate, method, source, urlField, body) {
  let text = body.replace(/\r\n?/g, "\n");
  let url = urlField.trim();
  if (method === "link") {
    const [note, raw = ""] = text.split(/^##ham[ \t]*$/m);
    const found = (raw + "\n" + note).match(/https?:\/\/[^\s<>"]+/);
    if (!url && found) url = found[0];
    const extra = raw.trim() === url ? "" : raw.trim();
    text = [note.trim(), extra].filter(Boolean).join("\n\n") || url;
  }
  text = text.trim();
  if (!text) return null;
  // Notion'ın kabul etmeyeceği bir adres metinde kalır, kaybolmaz.
  if (url && (!/^https?:\/\/\S+$/.test(url) || url.length > 2000)) {
    if (!text.includes(url)) text += `\n\n${url}`;
    url = "";
  }
  const parsed = parseDate(rawDate);
  const print = hash(`${text.normalize("NFC").replace(/\s+/g, " ")}|${url}`);
  const id = parsed
    ? `${stampOf(new Date(parsed))}-${method}-${print}`
    : `undated-${method}-${hash(rawDate + print)}`;
  return {
    id, text, url, method,
    source: source.trim() || DEFAULT_SOURCE[method],
    capturedAt: parsed || new Date().toISOString(),
    attempts: 0,
  };
}

// Kestirmelerin hem yedek dosyaya yazdığı hem betiğe verdiği biçim:
//   ##fikir|2026-12-27T10:30:00+03:00|konus|Capture Idea
//   fikrin metni...
function parseCaptures(input) {
  const text = input.replace(/\r\n?/g, "\n");
  const header = /^##fikir\|([^|\n]*)\|[ \t]*(yaz|konus|link)[ \t]*\|([^|\n]*)(?:\|([^\n]*))?$/gim;
  const heads = [...text.matchAll(header)];
  const captures = heads.map((m, i) => makeCapture(
    m[1], m[2].toLowerCase(), m[3], m[4] || "",
    text.slice(m.index + m[0].length, i + 1 < heads.length ? heads[i + 1].index : undefined),
  ));
  return { captures: captures.filter(Boolean), hadHeader: heads.length > 0 };
}

function knownIds() {
  return [...list("queue"), ...list("sending"), ...list("sent")].map(idOf);
}

// "new" | "known" (bu kayıt zaten alınmış) | "duplicate" (aynı metin, 10 dakika içinde)
function store(capture, ids) {
  if (ids.includes(capture.id)) return "known";
  const print = capture.id.split("-").pop();
  const time = timeOfId(capture.id);
  const repeated = ids.some((id) =>
    id.endsWith(`-${print}`) && Math.abs(timeOfId(id) - time) <= DUPLICATE_WINDOW_MS);
  if (repeated) return "duplicate";
  writeJSON(fm.joinPath(DIR.queue, `${capture.id}.json`), capture);
  ids.push(capture.id);
  return "new";
}

// Kestirme, betikten ÖNCE iCloud Drive/Scriptable/IdeaInbox/*.txt dosyasına yazar.
// Betik o sırada çalışamadıysa kayıp fikirler burada bulunup kuyruğa alınır.
async function rescueFromBackup() {
  try {
    const cloud = FileManager.iCloud();
    const folder = cloud.joinPath(cloud.documentsDirectory(), "IdeaInbox");
    if (!cloud.fileExists(folder)) return 0;
    const ids = knownIds();
    let rescued = 0;
    for (const name of cloud.listContents(folder)) {
      if (!name.endsWith(".txt")) continue;
      const path = cloud.joinPath(folder, name);
      if (!cloud.isFileDownloaded(path)) {
        if (!config.runsInApp) continue;
        await cloud.downloadFileFromiCloud(path);
      }
      for (const capture of parseCaptures(cloud.readString(path)).captures) {
        // attempts: 1 -> göndermeden önce Notion'a sorulur (ör. Scriptable yeniden kurulduysa).
        if (store({ ...capture, attempts: 1 }, ids) === "new") rescued++;
      }
    }
    return rescued;
  } catch (error) {
    console.warn(`Yedek dosya okunamadı: ${error}`);
    return 0;
  }
}

// ---------- Notion ----------

async function notion(method, path, body, token) {
  const request = new Request(NOTION + path);
  request.method = method;
  request.timeoutInterval = REQUEST_TIMEOUT_S;
  request.headers = {
    "Authorization": `Bearer ${token || Keychain.get(TOKEN_KEY)}`,
    "Notion-Version": NOTION_VERSION,
    "Content-Type": "application/json",
  };
  if (body) request.body = JSON.stringify(body);
  const raw = await request.loadString();
  const status = request.response.statusCode;
  if (status >= 200 && status < 300) return JSON.parse(raw);
  let message = `HTTP ${status}`;
  try {
    message = JSON.parse(raw).message || message;
  } catch (_) { /* gövde JSON değil */ }
  const error = new Error(message);
  error.status = status;
  throw error;
}

function reasonOf(error) {
  if (!error.status) return "internet yok";
  if (error.status === 401) return "Notion anahtarı geçersiz";
  if (error.status === 403 || error.status === 404) return "Notion erişimi yok";
  if (error.status === 429) return "Notion yoğun";
  if (error.status >= 500) return "Notion yanıt vermiyor";
  return "Notion kaydı reddetti";
}

// Notion tek metin parçasında 2000 karakter kabul eder; emoji ortasından bölünmez.
function richText(text) {
  const parts = [];
  let part = "";
  for (const char of text) {
    if (part.length + char.length > 1900) {
      parts.push(part);
      part = "";
    }
    part += char;
  }
  if (part) parts.push(part);
  return parts.map((content) => ({ type: "text", text: { content } }));
}

function titleOf(capture) {
  const line = capture.text.split("\n").find((l) => l.trim()).trim();
  const title = line === capture.url ? line.replace(/^https?:\/\/(www\.)?/, "") : line;
  if (title.length <= 90) return title;
  return `${title.slice(0, 89).replace(/\s+\S*$/, "").replace(/[\uD800-\uDBFF]$/, "")}…`;
}

function plain(text) {
  const folded = text.toLowerCase().replace(/ı/g, "i").normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  const words = folded.split(/[^a-z0-9]+/).filter((w) => w && w !== "and" && w !== "ve");
  return ` ${words.join(" ")} `;
}

// Yapay zekâ yok: yalnızca proje adı metinde açıkça geçiyorsa eşleşir.
function categoryOf(text, categories) {
  const haystack = plain(text);
  for (const [word, category] of Object.entries(ALIASES)) {
    if (haystack.includes(plain(word))) return category;
  }
  const match = categories.find((c) => plain(c).trim().includes(" ") && haystack.includes(plain(c)));
  return match || "Uncategorized";
}

async function existsInNotion(id, dataSourceId) {
  const found = await notion("POST", `data_sources/${dataSourceId}/query`, {
    filter: { property: "Yakalama ID", rich_text: { equals: id } }, page_size: 1,
  });
  return found.results.length > 0;
}

async function createInNotion(capture, settings) {
  const properties = {
    "Fikir": { title: richText(titleOf(capture)) },
    "Orijinal metin": { rich_text: richText(capture.text) },
    "Durum": { select: { name: "İşlenmedi" } },
    "Kategori": { select: { name: categoryOf(capture.text, settings.categories || []) } },
    "Yöntem": { select: { name: METHODS[capture.method] } },
    "Kaynak": { rich_text: richText(capture.source) },
    "Yakalanma": { date: { start: capture.capturedAt } },
    "Yakalama ID": { rich_text: richText(capture.id) },
  };
  if (capture.url) properties["Bağlantı"] = { url: capture.url };
  await notion("POST", "pages", {
    parent: { type: "data_source_id", data_source_id: settings.dataSourceId }, properties,
  });
}

// ---------- Eşitleme ----------

// Taşıma kilit görevi görür: aynı dosyayı yalnızca bir çalışma sending/ içine alabilir.
function claim(id) {
  const target = fm.joinPath(DIR.sending, `${id}~${Date.now()}.json`);
  try {
    fm.move(fm.joinPath(DIR.queue, `${id}.json`), target);
  } catch (_) {
    return null;
  }
  const capture = readJSON(target, null);
  if (capture) return { path: target, capture };
  fm.move(target, fm.joinPath(DIR.corrupt, `${id}.json`));
  return null;
}

// Gönderim sırasında kapanan çalışmaların bıraktıkları kuyruğa döner.
function reclaimStale() {
  for (const name of list("sending")) {
    const claimedAt = Number(name.replace(/\.json$/, "").split("~")[1]);
    if (Date.now() - claimedAt < STALE_CLAIM_MS) continue;
    const path = fm.joinPath(DIR.sending, name);
    const capture = readJSON(path, null);
    try {
      if (capture) writeJSON(path, { ...capture, attempts: capture.attempts + 1 });
      fm.move(path, fm.joinPath(capture ? DIR.queue : DIR.corrupt, `${idOf(name)}.json`));
    } catch (_) { /* başka bir çalışma aldı */ }
  }
}

async function syncQueue(firstId) {
  reclaimStale();
  const settings = readJSON(SETTINGS_PATH, {});
  if (!Keychain.contains(TOKEN_KEY) || !settings.dataSourceId) return { sent: 0, reason: "kurulum eksik" };

  const deadline = Date.now() + RUN_BUDGET_MS;
  const attemptsOf = (id) => readJSON(fm.joinPath(DIR.queue, `${id}.json`), { attempts: 0 }).attempts;
  const ids = list("queue").map(idOf)
    .map((id) => ({ id, attempts: id === firstId ? -1 : attemptsOf(id) }))
    .sort((a, b) => a.attempts - b.attempts || (a.id < b.id ? -1 : 1));

  let sent = 0;
  let reason = null;
  for (const { id } of ids) {
    if (Date.now() > deadline) break;
    const claimed = claim(id);
    if (!claimed) continue;
    const { path, capture } = claimed;
    try {
      // İlk denemede yanıt gelmeden kopmuş olabilir: yeniden yazmadan önce Notion'a sorulur.
      const already = capture.attempts > 0 && await existsInNotion(id, settings.dataSourceId);
      if (!already) await createInNotion(capture, settings);
      fm.move(path, fm.joinPath(DIR.sent, `${id}.json`));
      sent++;
    } catch (error) {
      reason = reasonOf(error);
      writeJSON(path, { ...capture, attempts: capture.attempts + 1, lastError: String(error.message || error) });
      fm.move(path, fm.joinPath(DIR.queue, `${id}.json`));
      // Tek kayda özgü hata diğerlerini bekletmez; bağlantı ya da yetki hatasında durulur.
      if (error.status !== 400) break;
    }
  }
  return { sent, reason };
}

async function captureFrom(input) {
  let { captures, hadHeader } = parseCaptures(input);
  if (!hadHeader && input.trim()) {
    captures = [makeCapture(new Date().toISOString(), "yaz", "Kestirmeler", "", input)];
  }
  const ids = knownIds();
  const results = captures.map((capture) => ({ capture, result: store(capture, ids) }));
  await rescueFromBackup();
  const fresh = results.find((r) => r.result === "new");
  const { reason } = await syncQueue(fresh && fresh.capture.id);

  if (!results.length) return "Boş: kaydedilecek bir şey yok.";
  if (!fresh) return "✓ Bu fikir zaten kayıtlı.";
  if (fm.fileExists(fm.joinPath(DIR.sent, `${fresh.capture.id}.json`))) return "✓ Notion'a kaydedildi.";
  return `◌ Telefonda güvende, sırada: ${pendingCount()}${reason ? ` (${reason})` : ""}.`;
}

// ---------- Widget ----------

const INK = new Color("#2E2A26");
const MUTED = new Color("#75665A");
const BROWN = new Color("#7A5C45");
const CREAM = new Color("#F6EFE2");
const SHADE = new Color("#EDE2CF");
const LINE = new Color("#D8C9B1");
const ACTIONS = [
  { key: "write", label: "Write", symbol: "pencil" },
  { key: "speak", label: "Speak", symbol: "mic.fill" },
  { key: "link", label: "Save link", symbol: "link" },
];

const serif = (size) => new Font("Georgia", size);
const italic = (size) => new Font("Georgia-Italic", size);
const runURL = (key) => `shortcuts://run-shortcut?name=${encodeURIComponent(SHORTCUTS[key])}`;

function addLabel(parent, text, font, color, lines = 1) {
  const label = parent.addText(text);
  label.font = font;
  label.textColor = color;
  label.lineLimit = lines;
  label.minimumScaleFactor = 0.8;
  return label;
}

function addSymbol(parent, name, size, color) {
  const image = parent.addImage(SFSymbol.named(name).image);
  image.imageSize = new Size(size, size);
  image.tintColor = color;
}

function addButton(parent, action, strong) {
  const button = parent.addStack();
  button.url = runURL(action.key);
  button.centerAlignContent();
  button.cornerRadius = 12;
  button.setPadding(11, 10, 11, 10);
  button.backgroundColor = strong ? BROWN : SHADE;
  button.addSpacer();
  addSymbol(button, action.symbol, 14, strong ? CREAM : BROWN);
  button.addSpacer(6);
  addLabel(button, action.label, serif(13), strong ? CREAM : INK);
  button.addSpacer();
}

function addButtons(widget) {
  const row = widget.addStack();
  row.spacing = 8;
  for (const action of ACTIONS) addButton(row, action, action.key === "speak");
}

function addRule(widget) {
  const rule = widget.addStack();
  rule.backgroundColor = LINE;
  rule.addSpacer();
  rule.size = new Size(0, 1);
}

function ago(iso) {
  const minutes = Math.max(0, Math.round((Date.now() - new Date(iso)) / 60000));
  if (minutes < 60) return `${minutes}m`;
  if (minutes < 60 * 24) return `${Math.round(minutes / 60)}h`;
  return `${Math.round(minutes / 1440)}d`;
}

async function loadOverview() {
  const settings = readJSON(SETTINGS_PATH, {});
  try {
    const data = await notion("POST", `data_sources/${settings.dataSourceId}/query`, {
      filter: { property: "Durum", select: { equals: "İşlenmedi" } },
      sorts: [{ property: "Yakalanma", direction: "descending" }], page_size: 100,
    });
    const overview = {
      count: data.results.length, more: data.has_more,
      recent: data.results.slice(0, 5).map((page) => ({
        title: page.properties["Fikir"].title.map((t) => t.plain_text).join(""),
        date: (page.properties["Yakalanma"].date || { start: page.created_time }).start,
      })),
    };
    writeJSON(CACHE_PATH, overview);
    return overview;
  } catch (_) {
    return readJSON(CACHE_PATH, { count: 0, more: false, recent: [] });
  }
}

function buildSmall(widget) {
  const action = ACTIONS.find((a) => a.key === args.widgetParameter) || ACTIONS[0];
  widget.url = runURL(action.key);
  addLabel(widget, "Before it disappears.", serif(20), INK, 3);
  widget.addSpacer();
  const pending = pendingCount();
  if (pending) {
    addLabel(widget, `${pending} waiting to sync`, italic(11), MUTED);
    widget.addSpacer(6);
  }
  addButton(widget, action, true);
}

function buildMedium(widget) {
  addLabel(widget, "Before it disappears.", serif(23), INK);
  widget.addSpacer(3);
  const pending = pendingCount();
  addLabel(widget, pending ? `${pending} waiting to sync` : "Capture now. Organize later.", italic(13), MUTED);
  widget.addSpacer();
  addButtons(widget);
}

async function buildLarge(widget) {
  const overview = await loadOverview();
  const waiting = list("queue").map((name) => readJSON(fm.joinPath(DIR.queue, name), null)).filter(Boolean)
    .map((capture) => ({ title: titleOf(capture), date: capture.capturedAt, queued: true }));
  const recent = [...waiting, ...overview.recent]
    .sort((a, b) => new Date(b.date) - new Date(a.date)).slice(0, 5);

  addLabel(widget, "Before it disappears.", serif(25), INK);
  widget.addSpacer(3);
  addLabel(widget, "Capture now. Organize later.", italic(13), MUTED);
  widget.addSpacer(14);
  addButtons(widget);
  widget.addSpacer(16);

  const summary = widget.addStack();
  summary.bottomAlignContent();
  addLabel(summary, `${overview.count + waiting.length}${overview.more ? "+" : ""}`, serif(22), BROWN);
  summary.addSpacer(6);
  addLabel(summary, "unprocessed", italic(13), MUTED);
  summary.addSpacer();
  if (waiting.length) addLabel(summary, `${waiting.length} waiting to sync`, italic(12), MUTED);
  widget.addSpacer(6);

  for (const idea of recent) {
    addRule(widget);
    widget.addSpacer(7);
    const row = widget.addStack();
    row.centerAlignContent();
    addLabel(row, idea.title, serif(13), INK);
    row.addSpacer();
    row.addSpacer(8);
    addLabel(row, idea.queued ? "queued" : ago(idea.date), italic(11), MUTED);
    widget.addSpacer(7);
  }
  if (!recent.length) addLabel(widget, "The page is empty. For now.", italic(13), MUTED);
  widget.addSpacer();
}

async function buildWidget(family) {
  const widget = new ListWidget();
  const paper = new LinearGradient();
  paper.colors = [new Color("#FAF5EA"), CREAM];
  paper.locations = [0, 1];
  widget.backgroundGradient = paper;
  widget.setPadding(16, 16, 16, 16);
  widget.refreshAfterDate = new Date(Date.now() + 20 * 60 * 1000);
  if (family === "large") await buildLarge(widget);
  else if (family === "medium") buildMedium(widget);
  else buildSmall(widget);
  return widget;
}

// ---------- Uygulama menüsü ----------

async function tell(title, message) {
  const alert = new Alert();
  alert.title = title;
  alert.message = message;
  alert.addAction("Tamam");
  await alert.presentAlert();
}

function schemaProblems(source) {
  return Object.entries(SCHEMA)
    .filter(([name, type]) => !source.properties[name] || source.properties[name].type !== type)
    .map(([name, type]) => `${name} (${type})`);
}

async function findInbox(token) {
  const found = await notion("POST", "search", {
    query: INBOX_TITLE, filter: { property: "object", value: "data_source" },
  }, token);
  const matches = found.results.filter((source) => !source.in_trash && source.properties["Yakalama ID"]);
  return matches.length === 1 ? matches[0] : null;
}

async function askForInbox(token) {
  const ask = new Alert();
  ask.title = "Idea Inbox bulunamadı";
  ask.message = "Veritabanını entegrasyona bağladıysan bağlantısını yapıştır.";
  ask.addTextField("https://www.notion.so/…");
  ask.addAction("Bul");
  ask.addCancelAction("Vazgeç");
  if (await ask.presentAlert() === -1) return null;
  const id = ask.textFieldValue(0).split("?")[0].replace(/-/g, "").match(/[0-9a-f]{32}(?![0-9a-f])/i);
  if (!id) throw new Error("Bağlantıda veritabanı kimliği yok.");
  const database = await notion("GET", `databases/${id[0]}`, null, token);
  return notion("GET", `data_sources/${database.data_sources[0].id}`, null, token);
}

async function setup() {
  const ask = new Alert();
  ask.title = "Notion bağlantısı";
  ask.message = "Entegrasyon anahtarını yapıştır. Yalnızca bu iPhone'un Keychain'inde saklanır.";
  ask.addSecureTextField("ntn_…");
  ask.addAction("Bağlan");
  ask.addCancelAction("Vazgeç");
  if (await ask.presentAlert() === -1) return;
  const token = ask.textFieldValue(0).trim();
  try {
    const inbox = await findInbox(token) || await askForInbox(token);
    if (!inbox) return;
    const problems = schemaProblems(inbox);
    if (problems.length) throw new Error(`Eksik ya da farklı alanlar: ${problems.join(", ")}`);
    Keychain.set(TOKEN_KEY, token);
    writeJSON(SETTINGS_PATH, {
      dataSourceId: inbox.id,
      categories: inbox.properties["Kategori"].select.options.map((option) => option.name),
    });
    const cloud = FileManager.iCloud();
    const folder = cloud.joinPath(cloud.documentsDirectory(), "IdeaInbox");
    if (!cloud.fileExists(folder)) cloud.createDirectory(folder, true);
    await tell("Hazır", "Notion bağlı. iCloud Drive/Scriptable/IdeaInbox yedek klasörü de hazır.");
  } catch (error) {
    await tell("Bağlanamadı", error.status ? `${reasonOf(error)}: ${error.message}` : String(error.message || error));
  }
}

async function showQueue() {
  const items = list("queue").map((name) => readJSON(fm.joinPath(DIR.queue, name), null)).filter(Boolean);
  const lines = items.slice(0, 10).map((c) => `• ${titleOf(c)}${c.lastError ? `\n   ${c.lastError}` : ""}`);
  await tell(`Sırada: ${pendingCount()}`, lines.join("\n") || "Bekleyen fikir yok.");
}

async function menu() {
  if (!Keychain.contains(TOKEN_KEY)) return setup();
  const alert = new Alert();
  alert.title = "Idea Inbox";
  alert.message = `Sırada bekleyen: ${pendingCount()}`;
  for (const label of ["Şimdi eşitle", "Bekleyenleri göster", "Widget önizle", "Notion bağlantısını yenile"]) {
    alert.addAction(label);
  }
  alert.addCancelAction("Kapat");
  const choice = await alert.presentSheet();
  if (choice === 0) {
    const rescued = await rescueFromBackup();
    const { sent, reason } = await syncQueue();
    await tell("Eşitleme", [
      `Gönderilen: ${sent}`, `Sırada: ${pendingCount()}`,
      rescued ? `Yedekten kurtarılan: ${rescued}` : "", reason ? `Neden: ${reason}` : "",
    ].filter(Boolean).join("\n"));
  }
  if (choice === 1) await showQueue();
  if (choice === 2) await (await buildWidget("large")).presentLarge();
  if (choice === 3) await setup();
}

// ---------- Giriş ----------

// Scriptable sürümüne göre metin "Parameter" ya da "Text Input" alanından gelir.
const texts = (args.plainTexts || []).filter((text) => text.trim());
const parameter = args.shortcutParameter ?? (texts.length ? texts.join("\n") : null);
if (config.runsInWidget) {
  await rescueFromBackup();
  await syncQueue();
  Script.setWidget(await buildWidget(config.widgetFamily));
} else if (parameter !== null) {
  const input = typeof parameter === "string" ? parameter : JSON.stringify(parameter);
  Script.setShortcutOutput(await captureFrom(input));
} else if (config.runsInApp) {
  await menu();
} else {
  await rescueFromBackup();
  const { sent } = await syncQueue();
  Script.setShortcutOutput(`Gönderilen: ${sent}, sırada: ${pendingCount()}`);
}
Script.complete();
