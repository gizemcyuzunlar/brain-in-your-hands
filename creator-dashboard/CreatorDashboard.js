// Variables used by Scriptable.
// These must be at the very top of the file. Do not edit.
// icon-color: brown; icon-glyph: chart-line;

// Creator Dashboard — Scriptable ana ekran widget'ı (salt okunur).
// Notion'dan yalnızca okur; hiçbir kaydı değiştirmez.
// Eksik veri "—" ile, eski veri tarihiyle gösterilir; hiçbir sayı tahmin edilmez.

const VERSION = "1.2";
const CONFIG_MODULE = "CreatorDashboardConfig";
const TOKEN_KEY = "creator-dashboard.notion-token";
const CACHE_FILE = "creator-dashboard-cache.json";
const CACHE_VERSION = 1;
const SNAPSHOT_SCHEMA = "creator-dashboard/1";
const NOTION_API = "https://api.notion.com/v1";
const NOTION_VERSION = "2025-09-03";
const REQUEST_TIMEOUT_SECONDS = 12;
const MAX_QUERY_PAGES = 3;
const DAY_MS = 86400000;

const MONTHS = ["Oca", "Şub", "Mar", "Nis", "May", "Haz", "Tem", "Ağu", "Eyl", "Eki", "Kas", "Ara"];
const WEEKDAYS = ["Paz", "Pzt", "Sal", "Çar", "Per", "Cum", "Cmt"];

const STATUS_TEXT = {
  fresh: "Güncel",
  partial: "Eksik veri",
  stale: "Eski veri",
  offline: "Çevrimdışı",
  auth: "Anahtar geçersiz",
  access: "Notion izni yok",
  rate: "Notion sınırı",
  server: "Notion yanıtsız",
  schema: "Notion alanı değişmiş",
};
// Aynı anda birkaç hata varsa kullanıcının çözmesi gereken önce gösterilir.
const ERROR_ORDER = ["auth", "access", "schema", "rate", "server", "offline"];

// ---------------------------------------------------------------- Ayarlar

function loadSettings() {
  let user;
  try {
    user = importModule(CONFIG_MODULE);
  } catch (error) {
    return { problem: `Ayar dosyası okunamadı: ${CONFIG_MODULE}.js` };
  }
  const notion = user.notion || {};
  if (!notion.contentDataSourceId || !notion.goalPageId) {
    return { problem: "Ayar dosyasında Notion kimlikleri eksik" };
  }
  const targets = user.weeklyTargets || {};
  return {
    account: user.account || "",
    timezone: user.timezone || "Europe/Istanbul",
    followerGoal: user.followerGoal || 50000,
    weeklyTargets: { reels: targets.reels ?? 4, carousel: targets.carousel ?? 1 },
    notion: {
      ...notion,
      properties: {
        title: "Başlık", stage: "Aşama", format: "Format", planned: "Yayın planı",
        published: "Yayın tarihi", dataDate: "Veri tarihi", views: "Görüntülenme",
        saves: "Kaydetme", shares: "Paylaşım", goalCurrent: "Şu an",
        ...(notion.properties || {}),
      },
      publishedStage: notion.publishedStage || "Yayınlandı",
      reelsFormat: notion.reelsFormat || "Reels",
      carouselFormat: notion.carouselFormat || "Carousel",
    },
    bestContentWindows: user.bestContentWindows || [30, 90],
    bestContentMetric: user.bestContentMetric || "views",
    staleAfterDays: user.staleAfterDays ?? 2,
    refreshMinutes: Math.max(15, user.refreshMinutes || 60),
    links: user.links || {},
  };
}

// ---------------------------------------------------------------- Tarih ve sayı

// Günler "YYYY-MM-DD" metni olarak tutulur; hesaplar yaz saati kaymasından etkilenmez.
function dayKey(date, timezone) {
  const parts = {};
  for (const part of new Intl.DateTimeFormat("en-US", {
    timeZone: timezone, year: "numeric", month: "2-digit", day: "2-digit",
  }).formatToParts(date)) parts[part.type] = part.value;
  return `${parts.year}-${parts.month}-${parts.day}`;
}

function addDays(day, count) {
  return new Date(Date.parse(`${day}T00:00:00Z`) + count * DAY_MS).toISOString().slice(0, 10);
}

function daysBetween(from, to) {
  return Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / DAY_MS);
}

function weekday(day) {
  return new Date(`${day}T00:00:00Z`).getUTCDay();
}

function clock(date, timezone) {
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: timezone, hour: "2-digit", minute: "2-digit", hourCycle: "h23",
  }).format(date);
}

function shortDay(day) {
  return `${Number(day.slice(8, 10))} ${MONTHS[Number(day.slice(5, 7)) - 1]}`;
}

function stamp(time, now, timezone) {
  const date = new Date(time);
  const day = dayKey(date, timezone);
  const hour = clock(date, timezone);
  return day === dayKey(now, timezone) ? hour : `${shortDay(day)} ${hour}`;
}

function grouped(number) {
  return String(Math.round(number)).replace(/\B(?=(\d{3})+(?!\d))/g, ".");
}

function compact(number) {
  if (number < 10000) return grouped(number);
  const [value, unit] = number < 999950 ? [number / 1000, "bin"] : [number / 1000000, "mn"];
  return `${value.toFixed(1).replace(/\.0$/, "").replace(".", ",")} ${unit}`;
}

function percent(ratio) {
  return `%${(ratio * 100).toFixed(1).replace(/\.0$/, "").replace(".", ",")}`;
}

function finiteOrNull(value) {
  return typeof value === "number" && Number.isFinite(value) && value >= 0 ? value : null;
}

// ---------------------------------------------------------------- Notion

function failure(kind, detail, retryAfterSeconds) {
  const error = new Error(detail || kind);
  error.kind = kind;
  error.retryAfterSeconds = retryAfterSeconds;
  return error;
}

async function notionRequest(token, path, body) {
  const request = new Request(NOTION_API + path);
  request.method = body ? "POST" : "GET";
  request.timeoutInterval = REQUEST_TIMEOUT_SECONDS;
  request.headers = {
    Authorization: `Bearer ${token}`,
    "Notion-Version": NOTION_VERSION,
    "Content-Type": "application/json",
  };
  if (body) request.body = JSON.stringify(body);

  let text;
  try {
    text = await request.loadString();
  } catch (error) {
    throw failure("offline", "Ağa ulaşılamadı");
  }
  const { statusCode, headers = {} } = request.response || {};
  if (statusCode === 200) {
    try {
      return JSON.parse(text);
    } catch (error) {
      throw failure("server", "Notion yanıtı okunamadı");
    }
  }
  if (statusCode === 401) throw failure("auth", "Notion anahtarı geçersiz ya da süresi dolmuş");
  if (statusCode === 403 || statusCode === 404) throw failure("access", "Sayfa bağlantıyla paylaşılmamış");
  if (statusCode === 429) {
    const name = Object.keys(headers).find((key) => key.toLowerCase() === "retry-after");
    throw failure("rate", "Notion istek sınırı", Number(headers[name]) || 60);
  }
  if (statusCode === 400) throw failure("schema", "Sorgu reddedildi: alan adlarını kontrol et");
  throw failure("server", `Notion HTTP ${statusCode}`);
}

function propertyValue(property) {
  if (!property) return null;
  switch (property.type) {
    case "title":
    case "rich_text":
      return property[property.type].map((part) => part.plain_text).join("").trim() || null;
    case "select":
    case "status":
      return property[property.type] ? property[property.type].name : null;
    case "date":
      return property.date ? property.date.start : null;
    case "number":
      return property.number;
    default:
      return null;
  }
}

async function fetchContent(token, settings, now) {
  const { contentDataSourceId, properties } = settings.notion;
  const today = dayKey(now, settings.timezone);
  // Bu haftanın yayınları her zaman kapsansın diye en az 7 gün.
  const oldest = addDays(today, -Math.max(7, ...settings.bestContentWindows));
  const posts = [];
  let cursor;
  for (let page = 0; page < MAX_QUERY_PAGES; page += 1) {
    const result = await notionRequest(token, `/data_sources/${contentDataSourceId}/query`, {
      page_size: 100,
      ...(cursor ? { start_cursor: cursor } : {}),
      filter: {
        or: [
          { property: properties.published, date: { on_or_after: oldest } },
          { property: properties.planned, date: { on_or_after: today } },
        ],
      },
    });
    for (const row of result.results) {
      const post = { url: row.url };
      for (const field of ["title", "stage", "format", "planned", "published", "dataDate", "views", "saves", "shares"]) {
        post[field] = propertyValue(row.properties[properties[field]]);
      }
      posts.push(post);
    }
    if (!result.has_more) break;
    cursor = result.next_cursor;
  }
  return { posts };
}

async function fetchAccount(token, settings) {
  const { goalPageId, properties } = settings.notion;
  const [page, blocks] = await Promise.all([
    notionRequest(token, `/pages/${goalPageId}`),
    notionRequest(token, `/blocks/${goalPageId}/children?page_size=100`),
  ]);
  return {
    manualFollowers: finiteOrNull(propertyValue(page.properties[properties.goalCurrent])),
    manualEditedAt: page.last_edited_time,
    snapshot: readSnapshot(blocks.results),
  };
}

// Günlük özet: {"schema":"creator-dashboard/1","syncedAt":"ISO","days":[["2027-01-05",takipçi,erişim],…]}
function readSnapshot(blocks) {
  for (const block of blocks) {
    if (block.type !== "code") continue;
    const text = block.code.rich_text.map((part) => part.plain_text).join("");
    if (!text.includes(SNAPSHOT_SCHEMA)) continue;
    try {
      const data = JSON.parse(text);
      if (data.schema !== SNAPSHOT_SCHEMA || !Array.isArray(data.days)) return { invalid: true };
      const days = data.days
        .filter((row) => Array.isArray(row) && /^\d{4}-\d{2}-\d{2}$/.test(row[0]))
        .map(([day, followers, reach]) => ({
          day, followers: finiteOrNull(followers), reach: finiteOrNull(reach),
        }));
      return { days };
    } catch (error) {
      return { invalid: true };
    }
  }
  return null;
}

// ---------------------------------------------------------------- Önbellek

function cachePath() {
  const files = FileManager.local();
  return files.joinPath(files.documentsDirectory(), CACHE_FILE);
}

function readCache(sourceKey) {
  const empty = { version: CACHE_VERSION, sourceKey, sections: {}, errors: {} };
  try {
    const files = FileManager.local();
    if (!files.fileExists(cachePath())) return empty;
    const cache = JSON.parse(files.readString(cachePath()));
    return cache.version === CACHE_VERSION && cache.sourceKey === sourceKey ? cache : empty;
  } catch (error) {
    return empty;
  }
}

function writeCache(cache) {
  try {
    FileManager.local().writeString(cachePath(), JSON.stringify(cache));
  } catch (error) {
    console.warn("Önbellek yazılamadı");
  }
}

function clearCache() {
  const files = FileManager.local();
  if (files.fileExists(cachePath())) files.remove(cachePath());
}

async function loadData(token, settings, now, force) {
  const { contentDataSourceId, goalPageId } = settings.notion;
  const cache = readCache(`${contentDataSourceId}|${goalPageId}`);
  if (cache.retryAt && now.getTime() < cache.retryAt) return cache;

  const loaders = {
    content: () => fetchContent(token, settings, now),
    account: () => fetchAccount(token, settings),
  };
  // Birkaç dakikalık pay: iOS'un tam süresinde yaptığı yenileme boşa gitmesin.
  const maxAge = (settings.refreshMinutes - 5) * 60000;
  const due = Object.keys(loaders).filter((name) => {
    const section = cache.sections[name];
    return force || !section || cache.errors[name] || now.getTime() - section.fetchedAt >= maxAge;
  });
  if (!due.length) return cache;

  delete cache.retryAt;
  // Bir bölüm başarısız olursa diğeri yenilenir, başarısız olanın son iyi verisi korunur.
  await Promise.all(due.map(async (name) => {
    try {
      cache.sections[name] = { fetchedAt: now.getTime(), data: await loaders[name]() };
      delete cache.errors[name];
    } catch (error) {
      cache.errors[name] = error.kind || "server";
      if (!error.kind) console.error(error);
      if (error.kind === "rate") cache.retryAt = now.getTime() + error.retryAfterSeconds * 1000;
    }
  }));
  writeCache(cache);
  return cache;
}

// ---------------------------------------------------------------- Model

function accountModel(section, settings, today) {
  const empty = { followers: null, growth: null, reach: null, spark: null, asOf: null, state: "missing" };
  if (!section) return empty;
  const { snapshot, manualFollowers, manualEditedAt } = section.data;
  const days = ((snapshot && snapshot.days) || [])
    .filter((row) => row.day <= today)
    .sort((a, b) => (a.day < b.day ? -1 : 1));
  const byDay = new Map(days.map((row) => [row.day, row]));
  const latest = [...days].reverse().find((row) => row.followers !== null);

  if (!latest) {
    if (manualFollowers === null) return empty;
    return {
      ...empty,
      followers: manualFollowers,
      state: "manual",
      asOf: dayKey(new Date(manualEditedAt), settings.timezone),
    };
  }

  const base = byDay.get(addDays(latest.day, -7));
  const model = {
    ...empty,
    followers: latest.followers,
    asOf: latest.day,
    state: daysBetween(latest.day, today) > settings.staleAfterDays ? "stale" : "fresh",
    growth: base && base.followers !== null ? latest.followers - base.followers : null,
  };

  const lastReach = [...days].reverse().find((row) => row.reach !== null);
  if (lastReach) {
    const first = addDays(lastReach.day, -29);
    const inWindow = days.filter((row) => row.day >= first && row.day <= lastReach.day && row.reach !== null);
    model.reach = {
      total: inWindow.reduce((sum, row) => sum + row.reach, 0),
      days: inWindow.length,
      asOf: lastReach.day,
      stale: daysBetween(lastReach.day, today) > settings.staleAfterDays,
    };
    const spark = [];
    for (let back = 6; back >= 0; back -= 1) {
      const row = byDay.get(addDays(lastReach.day, -back));
      spark.push(row ? row.reach : null);
    }
    if (spark.filter((value) => value !== null).length >= 2) model.spark = spark;
  }
  return model;
}

function contentModel(section, settings, now) {
  if (!section) return null;
  const { timezone, notion, bestContentMetric } = settings;
  const today = dayKey(now, timezone);
  const toDay = (value) => (value.length === 10 ? value : dayKey(new Date(value), timezone));

  const posts = section.data.posts;
  const published = posts
    .filter((post) => post.stage === notion.publishedStage && post.published)
    .map((post) => ({ ...post, day: toDay(post.published) }))
    .filter((post) => post.day <= today);

  const monday = addDays(today, -((weekday(today) + 6) % 7));
  const thisWeek = published.filter((post) => post.day >= monday);
  const count = (format) => thisWeek.filter((post) => post.format === format).length;

  const next = posts
    .filter((post) => post.planned && post.stage !== notion.publishedStage)
    .map((post) => ({ ...post, day: toDay(post.planned), timed: post.planned.length > 10 }))
    .filter((post) => (post.timed ? new Date(post.planned) >= now : post.day >= today))
    .sort((a, b) => a.day.localeCompare(b.day)
      || (a.timed && b.timed ? new Date(a.planned) - new Date(b.planned) : Number(b.timed) - Number(a.timed)))[0] || null;

  let best = null;
  for (const window of settings.bestContentWindows) {
    const recent = published.filter((post) => post.day >= addDays(today, -window)
      && finiteOrNull(post[bestContentMetric]) !== null);
    if (recent.length) {
      best = recent.reduce((top, post) => (post[bestContentMetric] > top[bestContentMetric] ? post : top));
      best = { ...best, window, dataDay: best.dataDate ? toDay(best.dataDate) : null };
      best.stale = !best.dataDay || daysBetween(best.dataDay, today) > settings.staleAfterDays;
      break;
    }
  }

  return { week: { reels: count(notion.reelsFormat), carousel: count(notion.carouselFormat) }, next, best };
}

function buildModel(cache, settings, now) {
  const today = dayKey(now, settings.timezone);
  const account = accountModel(cache.sections.account, settings, today);
  const content = contentModel(cache.sections.content, settings, now);
  const error = ERROR_ORDER.find((kind) => Object.values(cache.errors).includes(kind));
  const fetched = Object.values(cache.sections).map((section) => section.fetchedAt);

  let status = "fresh";
  if (error) status = error;
  else if (account.state === "stale" || (account.reach && account.reach.stale)) status = "stale";
  else if (account.state !== "fresh" || !account.reach || account.growth === null) status = "partial";

  return {
    account,
    content,
    status,
    // En eski bölüm: "son başarılı yenileme" olduğundan yeni görünmesin.
    syncedAt: fetched.length ? Math.min(...fetched) : null,
  };
}

// ---------------------------------------------------------------- Çizim

const pair = (light, dark) => Color.dynamic(new Color(light), new Color(dark));
const COLORS = {
  paper: pair("#F6F1E6", "#1C1B18"),
  ink: pair("#2B2A27", "#EFE9DC"),
  muted: pair("#6B665B", "#A8A193"),
  rule: pair("#DDD5C4", "#38352F"),
  olive: pair("#66703F", "#A9B27E"),
  alert: pair("#8A5A16", "#D9AC66"),
};
const serif = (size) => new Font("Georgia", size);
const sans = (size) => Font.systemFont(size);
const sansMedium = (size) => Font.mediumSystemFont(size);

function text(parent, value, font, color, options = {}) {
  const item = parent.addText(value);
  item.font = font;
  item.textColor = color;
  item.lineLimit = options.lines || 1;
  if (options.shrink) item.minimumScaleFactor = options.shrink;
  return item;
}

function row(parent, width) {
  const stack = parent.addStack();
  stack.layoutHorizontally();
  stack.centerAlignContent();
  if (width) stack.size = new Size(width, 0);
  return stack;
}

// Sabit genişlikli yığınlar içeriği ortalar; sağdaki esnek boşluk sola yaslar.
// iOS bu boşluğa en az 8 pt ayırır ve sabit genişliğe sığmayanı keser. Bu yüzden içerik sütunu
// zaten dolduruyorsa (filled) ne boşluk ne de sabit genişlik verilir; genişliği içerik belirler.
function column(parent, width, url, filled = false) {
  const outer = row(parent, filled ? 0 : width);
  if (url) outer.url = url;
  const stack = outer.addStack();
  stack.layoutVertically();
  if (!filled) outer.addSpacer();
  return stack;
}

function rule(parent, width) {
  const line = parent.addStack();
  line.size = new Size(width, 1);
  line.backgroundColor = COLORS.rule;
}

function bar(parent, width, height, color) {
  const box = parent.addStack();
  box.size = new Size(width, height);
  box.cornerRadius = height / 2;
  box.backgroundColor = color;
  return box;
}

function goalBar(parent, width, ratio) {
  const track = bar(parent, width, 4, COLORS.rule);
  track.layoutHorizontally();
  const done = ratio > 0 ? Math.max(4, Math.round(width * Math.min(1, ratio))) : 0;
  if (done) bar(track, done, 4, COLORS.olive);
  if (done < width) track.addSpacer(width - done);
}

function targetSegments(parent, width, done, target) {
  const line = row(parent);
  const gap = 3;
  const size = (width - gap * (target - 1)) / target;
  for (let index = 0; index < target; index += 1) {
    if (index) line.addSpacer(gap);
    bar(line, size, 4, index < done ? COLORS.olive : COLORS.rule);
  }
}

// Çizgi tek renk çizilip tintColor ile boyanır; böylece açık/koyu geçişinde doğru kalır.
function sparkline(parent, values, width, height) {
  const canvas = new DrawContext();
  canvas.size = new Size(width, height);
  canvas.opaque = false;
  canvas.respectScreenScale = true;
  canvas.setStrokeColor(Color.black());
  canvas.setFillColor(Color.black());
  canvas.setLineWidth(1.75);

  const known = values.filter((value) => value !== null);
  const min = Math.min(...known);
  const span = Math.max(...known) - min;
  const inset = 4; // Son noktanın kesilmemesi için; sol kenar metinle hizalı kalır.
  const point = (value, index) => new Point(
    1 + (index * (width - inset - 1)) / (values.length - 1),
    span === 0 ? height / 2 : height - inset - ((value - min) / span) * (height - inset * 2),
  );
  const path = new Path();
  let drawing = false;
  let last;
  values.forEach((value, index) => {
    if (value === null) {
      drawing = false; // Eksik gün boşluk kalır, ara değer uydurulmaz.
      return;
    }
    last = point(value, index);
    if (drawing) path.addLine(last);
    else path.move(last);
    drawing = true;
  });
  canvas.addPath(path);
  canvas.strokePath();
  canvas.fillEllipse(new Rect(last.x - 3, last.y - 3, 6, 6));

  const image = parent.addImage(canvas.getImage());
  image.imageSize = new Size(width, height);
  image.tintColor = COLORS.olive;
}

function growthText(account) {
  if (account.growth === null) return account.state === "manual" ? "7 günlük değişim yok" : "Değişim verisi yok";
  if (account.growth === 0) return "7 günde değişmedi";
  return `${account.growth > 0 ? "↑" : "↓"} ${grouped(Math.abs(account.growth))} · 7 gün`;
}

function growthColor(account) {
  return account.growth > 0 ? COLORS.olive : COLORS.muted;
}

function asOfText(account) {
  if (account.state === "missing") return "Veri yok";
  return account.state === "manual" ? `Elle, ${shortDay(account.asOf)}` : `${shortDay(account.asOf)} verisi`;
}

function statusColor(status) {
  return status === "fresh" ? COLORS.olive : COLORS.alert;
}

function followersBlock(parent, model, size) {
  const { account } = model;
  text(parent, "Takipçi", sans(11), COLORS.muted);
  text(parent, account.followers === null ? "—" : grouped(account.followers), serif(size),
    account.state === "fresh" ? COLORS.ink : COLORS.muted, { shrink: 0.6 });
  text(parent, growthText(account), sansMedium(11), growthColor(account), { shrink: 0.8 });
}

function reachBlock(parent, model, width, sparkHeight) {
  const { reach, spark } = model.account;
  const partial = reach && reach.days < 30;
  text(parent, partial ? `Erişim · ${reach.days} günlük veri` : "Erişim · 30 gün", sans(11), COLORS.muted, { shrink: 0.8 });
  text(parent, reach ? compact(reach.total) : "—", serif(20), reach && !reach.stale ? COLORS.ink : COLORS.muted, { shrink: 0.7 });
  parent.addSpacer(3);
  if (spark) {
    sparkline(parent, spark, width, sparkHeight);
    text(parent, "Günlük erişim, son 7 gün", sans(9), COLORS.muted, { shrink: 0.8 });
  } else text(parent, "Günlük erişim verisi yok", sans(10), COLORS.muted, { shrink: 0.8 });
}

function plannedWhen(post, settings, now) {
  const today = dayKey(now, settings.timezone);
  const distance = daysBetween(today, post.day);
  const day = distance === 0 ? "Bugün" : distance === 1 ? "Yarın" : `${shortDay(post.day)} ${WEEKDAYS[weekday(post.day)]}`;
  return post.timed ? `${day} ${clock(new Date(post.planned), settings.timezone)}` : day;
}

function nextTitle(content) {
  if (!content) return "Veri yok";
  return content.next ? content.next.title || "Başlıksız içerik" : "Planlanmış içerik yok";
}

function footer(parent, model, settings, now, width) {
  const line = row(parent, width);
  text(line, `● ${STATUS_TEXT[model.status]}`, sansMedium(10), statusColor(model.status));
  line.addSpacer();
  const synced = model.syncedAt ? stamp(model.syncedAt, now, settings.timezone) : "hiç";
  text(line, `${asOfText(model.account)} · Yenileme ${synced}`, sans(10), COLORS.muted, { shrink: 0.7 });
}

function drawSmall(widget, model, settings, now, width) {
  const { account } = model;
  followersBlock(widget, model, 34);
  widget.addSpacer();
  const ratio = account.followers === null ? null : account.followers / settings.followerGoal;
  goalBar(widget, width, ratio || 0);
  widget.addSpacer(4);
  text(widget, `${ratio === null ? "—" : percent(ratio)} · hedef ${grouped(settings.followerGoal)}`, sans(11), COLORS.ink);
  widget.addSpacer(6);
  text(widget, `● ${STATUS_TEXT[model.status]}`, sansMedium(10), statusColor(model.status), { shrink: 0.8 });
  const synced = model.syncedAt ? stamp(model.syncedAt, now, settings.timezone) : "hiç yenilenmedi";
  text(widget, `${asOfText(account)} · ${synced}`, sans(9), COLORS.muted, { shrink: 0.7 });
  const link = settings.links.performance || settings.links.goal;
  if (link) widget.url = link;
}

function metricsRow(widget, model, settings, width, size, sparkHeight) {
  const columnWidth = Math.floor((width - 16) / 2);
  const line = widget.addStack();
  line.layoutHorizontally();
  line.topAlignContent();
  followersBlock(column(line, columnWidth, settings.links.goal), model, size);
  line.addSpacer(16);
  reachBlock(column(line, columnWidth, settings.links.analytics, Boolean(model.account.spark)), model, columnWidth, sparkHeight);
}

function drawMedium(widget, model, settings, now, width) {
  const { content } = model;
  metricsRow(widget, model, settings, width, 34, 24);
  widget.addSpacer();
  rule(widget, width);
  widget.addSpacer(7);
  const next = row(widget, width);
  const link = (content && content.next && content.next.url) || settings.links.calendar;
  if (link) next.url = link;
  text(next, "Sıradaki", sans(11), COLORS.muted);
  next.addSpacer(8);
  text(next, nextTitle(content), sansMedium(12), COLORS.ink);
  next.addSpacer();
  if (content && content.next) text(next, plannedWhen(content.next, settings, now), sans(11), COLORS.olive);
  widget.addSpacer(6);
  footer(widget, model, settings, now, width);
}

function drawLarge(widget, model, settings, now, width) {
  const { account, content } = model;
  const { links, weeklyTargets, followerGoal } = settings;
  const columnWidth = Math.floor((width - 16) / 2);

  metricsRow(widget, model, settings, width, 38, 28);
  widget.addSpacer(10);
  const ratio = account.followers === null ? null : account.followers / followerGoal;
  goalBar(widget, width, ratio || 0);
  widget.addSpacer(5);
  const goal = row(widget, width);
  text(goal, `Yıl hedefi ${grouped(followerGoal)}`, sans(11), COLORS.muted);
  goal.addSpacer();
  text(goal, ratio === null ? "—" : percent(ratio), sansMedium(11), COLORS.ink);

  widget.addSpacer();
  rule(widget, width);
  widget.addSpacer();

  const middle = widget.addStack();
  middle.layoutHorizontally();
  middle.topAlignContent();
  const week = column(middle, columnWidth, links.calendar, true);
  text(week, "Bu hafta yayında", sans(11), COLORS.muted);
  week.addSpacer(5);
  for (const [label, key] of [["Reels", "reels"], ["Carousel", "carousel"]]) {
    const line = row(week, columnWidth);
    text(line, label, sansMedium(12), COLORS.ink);
    line.addSpacer();
    text(line, `${content ? content.week[key] : "—"} / ${weeklyTargets[key]}`, sans(12), COLORS.ink);
    week.addSpacer(3);
    targetSegments(week, columnWidth, content ? content.week[key] : 0, weeklyTargets[key]);
    if (key === "reels") week.addSpacer(7);
  }
  middle.addSpacer(16);
  const next = column(middle, columnWidth, (content && content.next && content.next.url) || links.calendar);
  text(next, "Sıradaki", sans(11), COLORS.muted);
  next.addSpacer(5);
  text(next, nextTitle(content), serif(14), content && content.next ? COLORS.ink : COLORS.muted, { lines: 2 });
  if (content && content.next) {
    next.addSpacer(3);
    const details = [plannedWhen(content.next, settings, now), content.next.stage].filter(Boolean).join(" · ");
    text(next, details, sans(11), COLORS.olive, { shrink: 0.8 });
  }

  widget.addSpacer();
  rule(widget, width);
  widget.addSpacer();

  const best = content && content.best;
  const top = column(widget, width, (best && best.url) || links.performance);
  const windows = settings.bestContentWindows;
  text(top, `En iyi içerik · Son ${best ? best.window : windows[windows.length - 1]} gün`, sans(11), COLORS.muted);
  top.addSpacer(3);
  if (best) {
    text(top, best.title || "Başlıksız içerik", serif(15), COLORS.ink);
    top.addSpacer(3);
    const numbers = [["views", "görüntülenme"], ["saves", "kaydetme"], ["shares", "paylaşım"]]
      .filter(([key]) => finiteOrNull(best[key]) !== null)
      .map(([key, label]) => `${compact(best[key])} ${label}`);
    text(top, numbers.join(" · "), sans(11), COLORS.muted, { shrink: 0.8 });
    top.addSpacer(2);
    text(top, `Yayın ${shortDay(best.day)} · ${best.dataDay ? `${shortDay(best.dataDay)} verisi` : "veri tarihi yok"}`,
      sans(10), best.stale ? COLORS.alert : COLORS.muted);
  } else {
    text(top, content ? "Bu dönemde ölçülmüş yayın yok" : "Veri yok", serif(14), COLORS.muted);
  }

  widget.addSpacer();
  footer(widget, model, settings, now, width);
}

function drawMessage(widget, title, detail) {
  text(widget, "Creator Dashboard", sans(11), COLORS.muted);
  widget.addSpacer(6);
  text(widget, title, serif(18), COLORS.ink, { lines: 2, shrink: 0.8 });
  widget.addSpacer(4);
  text(widget, detail, sans(11), COLORS.muted, { lines: 4, shrink: 0.8 });
  widget.addSpacer();
  widget.url = URLScheme.forRunningScript();
}

function contentWidth(family, padding) {
  // En dar güncel ölçü 402 pt genişlikteki ekranda 162/344, daha dar ekranlarda 158/338 kabul edilir.
  const screen = Math.min(Device.screenSize().width, Device.screenSize().height);
  const wide = screen >= 402;
  return (family === "small" ? (wide ? 162 : 158) : (wide ? 344 : 338)) - padding * 2;
}

async function createWidget(family, now, force) {
  const widget = new ListWidget();
  const padding = family === "large" ? 16 : 14;
  widget.backgroundColor = COLORS.paper;
  widget.setPadding(padding, padding, padding, padding);

  const settings = loadSettings();
  if (settings.problem) {
    drawMessage(widget, "Kurulum gerekli", settings.problem);
    return widget;
  }
  if (!Keychain.contains(TOKEN_KEY)) {
    drawMessage(widget, "Kurulum gerekli", "Dokun ve Notion anahtarını kaydet");
    return widget;
  }

  const cache = await loadData(Keychain.get(TOKEN_KEY), settings, now, force);
  const model = buildModel(cache, settings, now);
  const width = contentWidth(family, padding);
  if (family === "large") drawLarge(widget, model, settings, now, width);
  else if (family === "medium") drawMedium(widget, model, settings, now, width);
  else drawSmall(widget, model, settings, now, width);

  // iOS için "en erken" zamandır; gerçek yenileme zamanına iOS karar verir.
  widget.refreshAfterDate = new Date(Math.max(now.getTime() + settings.refreshMinutes * 60000, cache.retryAt || 0));
  return widget;
}

// ---------------------------------------------------------------- Uygulama içi menü

async function showMessage(title, message) {
  const alert = new Alert();
  alert.title = title;
  alert.message = message;
  alert.addAction("Tamam");
  await alert.presentAlert();
}

async function askForToken() {
  const alert = new Alert();
  alert.title = "Notion anahtarı";
  alert.message = "Yalnızca bu iPhone'un Anahtar Zinciri'nde saklanır.";
  alert.addSecureTextField("ntn_…");
  alert.addAction("Kaydet");
  alert.addCancelAction("Vazgeç");
  if ((await alert.presentAlert()) !== 0) return;
  const token = alert.textFieldValue(0).trim();
  if (!token) return;
  Keychain.set(TOKEN_KEY, token);
  clearCache();
  await testConnection();
}

async function testConnection() {
  const settings = loadSettings();
  if (settings.problem) return showMessage("Kurulum eksik", settings.problem);
  if (!Keychain.contains(TOKEN_KEY)) return showMessage("Kurulum eksik", "Önce Notion anahtarını kaydet.");
  const token = Keychain.get(TOKEN_KEY);
  const lines = [];
  try {
    const { posts } = await fetchContent(token, settings, new Date());
    lines.push(`✓ İçerik veritabanı: ${posts.length} ilgili kayıt`);
  } catch (error) {
    lines.push(`✗ İçerik veritabanı: ${error.message}`);
  }
  try {
    const { snapshot, manualFollowers } = await fetchAccount(token, settings);
    lines.push("✓ Hedef sayfası okundu");
    if (snapshot && snapshot.days) lines.push(`✓ Günlük özet: ${snapshot.days.length} gün`);
    else if (snapshot) lines.push("✗ Günlük özet bozuk, okunamadı");
    else lines.push(`– Günlük özet henüz yok${manualFollowers === null ? "" : "; elle girilen takipçi sayısı kullanılacak"}`);
  } catch (error) {
    lines.push(`✗ Hedef sayfası: ${error.message}`);
  }
  return showMessage("Bağlantı testi", lines.join("\n"));
}

async function runMenu() {
  const menu = new Alert();
  menu.title = `Creator Dashboard ${VERSION}`;
  const actions = [
    ["Önizle: küçük", async () => (await createWidget("small", new Date())).presentSmall()],
    ["Önizle: orta", async () => (await createWidget("medium", new Date())).presentMedium()],
    ["Önizle: büyük", async () => (await createWidget("large", new Date())).presentLarge()],
    ["Şimdi yenile", async () => (await createWidget("large", new Date(), true)).presentLarge()],
    ["Bağlantıyı test et", testConnection],
    [Keychain.contains(TOKEN_KEY) ? "Notion anahtarını değiştir" : "Notion anahtarını kaydet", askForToken],
  ];
  for (const [label] of actions) menu.addAction(label);
  menu.addDestructiveAction("Anahtarı ve önbelleği sil");
  menu.addCancelAction("Kapat");

  const choice = await menu.presentSheet();
  if (choice === -1) return;
  if (choice < actions.length) {
    await actions[choice][1]();
    return;
  }
  if (Keychain.contains(TOKEN_KEY)) Keychain.remove(TOKEN_KEY);
  clearCache();
  await showMessage("Silindi", "Notion anahtarı ve önbellek bu iPhone'dan silindi.");
}

if (config.runsInWidget) {
  Script.setWidget(await createWidget(config.widgetFamily, new Date()));
} else {
  await runMenu();
}
Script.complete();
