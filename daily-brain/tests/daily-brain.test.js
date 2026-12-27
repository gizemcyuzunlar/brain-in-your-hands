import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { build, OUTPUT } from '../build.mjs';
import { run, newDevice, texts, images } from './scriptable-shim.js';

const source = readFileSync(OUTPUT, 'utf8');
const concepts = JSON.parse(readFileSync(new URL('../concepts.json', import.meta.url), 'utf8'));
const TOKEN = 'daily-brain.notion-token';
const day = (n) => new Date(2026, 11, 28 + n, 9);
const widget = (family = 'medium', opts = {}) => run(source, { config: { runsInWidget: true, widgetFamily: family }, ...opts });
const shownId = (out) => new URL(out.widget.url.replace('scriptable:///', 'https://x/')).searchParams.get('id');

// ── Veri seti ──

test('üretilen dosya kaynaklarla güncel', () => assert.equal(source, build()));

test('veri seti: en az 30 kavram, zorunlu alanlar dolu, kimlik ve kaynaklar benzersiz', () => {
  assert.ok(concepts.length >= 30);
  for (const c of concepts) {
    for (const k of ['id', 'field', 'name', 'nameTr', 'hook', 'en', 'tr', 'application', 'reel']) assert.ok(c[k]?.trim(), `${c.id}: ${k}`);
    assert.match(c.source.doi, /^10\.\d{4,9}\/\S+$/);
    assert.ok(c.source.authors && c.source.title && c.source.journal);
    assert.ok(c.source.year > 1900 && c.source.year <= 2026);
  }
  for (const pick of [(c) => c.id, (c) => c.name, (c) => c.nameTr, (c) => c.source.doi]) {
    assert.equal(new Set(concepts.map(pick)).size, concepts.length);
  }
});

test('kaynak kodda erişim anahtarı yok', () => assert.doesNotMatch(source, /\b(ntn_|secret_)[A-Za-z0-9]/));

// ── Günlük seçim ──

test('her gün yeni kavram; bütün liste bitmeden tekrar yok', async () => {
  const device = newDevice();
  const seen = [];
  for (let i = 0; i < concepts.length; i++) seen.push(shownId(await widget('small', { device, now: day(i) })));
  assert.equal(new Set(seen).size, concepts.length);
  // Liste bitince en eski gösterilen geri gelir.
  assert.equal(shownId(await widget('small', { device, now: day(concepts.length) })), seen[0]);
});

test('aynı gün üç boyut ve uygulama aynı kavramı gösterir', async () => {
  const device = newDevice();
  const ids = [];
  for (const f of ['small', 'medium', 'large']) ids.push(shownId(await widget(f, { device })));
  assert.equal(new Set(ids).size, 1);
  const app = await run(source, { device, now: new Date(2026, 11, 28, 23, 59), query: { view: 'detail' } });
  assert.ok(app.html.includes(concepts.find((c) => c.id === ids[0]).nameTr));
});

test('widget bakılmayan günler kavram harcamaz', async () => {
  const device = newDevice();
  await widget('small', { device, now: day(0) });
  assert.equal(shownId(await widget('small', { device, now: day(9) })), concepts[1].id);
});

test('yenileme zamanı bir sonraki yerel gece yarısından hemen sonra', async () => {
  const { widget: w } = await widget('small', { now: new Date(2026, 11, 31, 22) });
  assert.equal(w.refreshAfterDate.getTime(), new Date(2027, 0, 1, 0, 1).getTime());
});

// ── Dayanıklılık ──

test('internet ve Notion olmadan bütün boyutlar çalışır', async () => {
  for (const f of ['small', 'medium', 'large', 'extraLarge', 'accessoryRectangular']) {
    const out = await widget(f);
    assert.ok(texts(out.widget).includes(concepts[0].name), f);
    assert.ok(out.completed);
  }
});

test('her kavramın çizimi hatasız', async () => {
  const device = newDevice();
  for (let i = 0; i < concepts.length; i++) {
    const out = await widget('large', { device, now: day(i) });
    assert.deepEqual(out.warnings, []);
    assert.ok(images(out.widget)[0].ops > 2);
  }
});

test('bozuk durum dosyasında yedek kullanılır, ikisi de bozuksa baştan başlar', async () => {
  const device = newDevice();
  await widget('small', { device, now: day(0) });
  device.files['/docs/daily-brain-state.json'] = '{yarım';
  assert.equal(shownId(await widget('small', { device, now: day(1) })), concepts[1].id);
  for (const k in device.files) device.files[k] = '?';
  assert.equal(shownId(await widget('small', { device, now: day(2) })), concepts[0].id);
});

test('diske yazılamasa bile her gün farklı kavram gelir', async () => {
  const device = { ...newDevice(), readOnly: true };
  assert.notEqual(shownId(await widget('small', { device, now: day(0) })), shownId(await widget('small', { device, now: day(1) })));
});

test('çizim bozulursa metin kalır; yerleşim bozulursa yedek widget gelir', async () => {
  const broken = { DrawContext: class { constructor() { throw new Error('x'); } } };
  assert.ok(texts((await widget('large', { patch: broken })).widget).includes(concepts[0].en));
  const out = await widget('large', { patch: { URLScheme: { forRunningScript() { throw new Error('x'); } } } });
  assert.equal(texts(out.widget).length, 2);
});

// ── Ayrıntı görünümü ──

test('widget dokunuşu, gün değişmiş olsa da ekrandaki kavramı açar', async () => {
  const device = newDevice();
  await widget('small', { device, now: day(0) });
  const out = await run(source, { device, now: day(1), query: { view: 'detail', id: concepts[0].id } });
  for (const k of ['nameTr', 'name']) assert.ok(out.html.includes(concepts[0][k]));
  assert.ok(out.html.includes(`https://doi.org/${concepts[0].source.doi}`));
  assert.ok(out.html.includes('No. 001'));
});

test('kaynak bağlantısı Safari ile açılır, sayfa içinde gezinilmez', async () => {
  let allowed;
  const out = await run(source, { query: { view: 'detail' }, onPresent: async (p) => { allowed = await p.tap('https://doi.org/10.1/x'); } });
  assert.equal(allowed, false);
  assert.deepEqual(out.opened, ['https://doi.org/10.1/x']);
});

// ── Notion ──

const select = (...names) => ({ type: 'select', select: { options: names.map((name) => ({ name })) } });
function fakeNotion(titles = [], { schema, fail } = {}) {
  const pages = titles.map((t, i) => ({ id: `p${i}`, title: t }));
  const db = { pages, calls: [], children: {} };
  const view = (p) => ({ id: p.id, url: `https://www.notion.so/${p.id}`, in_trash: !!p.trash, properties: { 'Başlık': { type: 'title', title: [{ plain_text: p.title }] } } });
  const store = (id, blocks) => (db.children[id] ??= []).push(...blocks.map((b) => ({ ...b, [b.type]: { rich_text: b[b.type].rich_text.map((t) => ({ plain_text: t.text.content })) } })));
  db.fetch = async ({ method, url, headers, body }) => {
    const path = url.replace('https://api.notion.com/v1/', '');
    db.calls.push(`${method} ${path}`);
    assert.equal(headers['Notion-Version'], '2025-09-03');
    if (headers.Authorization !== 'Bearer ntn_test') return { status: 401, json: {} };
    const forced = fail?.(method, path, body, db);
    if (forced) return forced;
    if (path.endsWith('/query')) {
      const live = pages.filter((p) => !p.trash);
      const from = Number(body.start_cursor ?? 0);
      const slice = live.slice(from, from + 100);
      const more = from + 100 < live.length;
      return { status: 200, json: { results: slice.map(view), has_more: more, next_cursor: more ? String(from + 100) : null } };
    }
    if (path.startsWith('data_sources/')) {
      return { status: 200, json: { title: [{ plain_text: 'Bir Şeyler Anlatıcam ' }], properties: schema ?? { 'Başlık': { type: 'title' }, 'Aşama': select('Fikir', 'Yayınlandı'), 'Format': select('Reels'), 'Tema': select('Psikoloji', 'Nörobilim', 'Nöropazarlama', 'Yaratıcılık'), 'Sonraki adım': { type: 'rich_text' } } } };
    }
    if (method === 'POST' && path === 'pages') {
      const key = Object.keys(body.properties).find((k) => body.properties[k].title);
      const p = { id: `new${pages.length}`, title: body.properties[key].title[0].text.content, body };
      pages.push(p); store(p.id, body.children);
      return { status: 200, json: view(p) };
    }
    const [, kind, id] = path.match(/^(pages|blocks)\/(\w+)/);
    if (kind === 'pages') { const p = pages.find((x) => x.id === id); return p ? { status: 200, json: view(p) } : { status: 404, json: {} }; }
    if (method === 'PATCH') { store(id, body.children); return { status: 200, json: {} }; }
    return { status: 200, json: { results: db.children[id] ?? [], has_more: false } };
  };
  return db;
}
const connected = () => ({ ...newDevice(), keychain: { [TOKEN]: 'ntn_test' } });
async function save(db, { device = connected(), id = 'loss-aversion', taps = ['save'] } = {}) {
  let screen;
  const out = await run(source, { device, fetch: db?.fetch, query: { view: 'detail', id }, onPresent: async (p) => {
    for (const t of taps) await p.tap(`dailybrain://${t}`);
    screen = p.last();
  } });
  return { ...screen, out, device };
}
const creates = (db) => db.calls.filter((c) => c === 'POST pages').length;

test('Notion: yeni kavram doğru alanlarla kaydedilir', async () => {
  const db = fakeNotion(['Oyun Teorisi']);
  const r = await save(db, { id: 'anchoring' });
  assert.match(r.message, /^Saved/);
  const { body } = db.pages.at(-1);
  assert.equal(body.parent.data_source_id, 'bfdb5956-529e-44c2-b09f-e223d153195a');
  assert.equal(body.properties['Başlık'].title[0].text.content, 'Çıpalama Etkisi (Anchoring)');
  assert.equal(body.properties['Aşama'].select.name, 'Fikir');
  assert.equal(body.properties['Format'].select.name, 'Reels');
  assert.equal(body.properties['Tema'].select.name, 'Psikoloji');
  assert.ok(JSON.stringify(body.children).includes('https://doi.org/10.1126/science.185.4157.1124'));
});

test('Notion: aynı kavram ikinci kez oluşturulmaz (tekrar dokunma, başlık değişmesi, yeni telefon)', async () => {
  const db = fakeNotion();
  const { device } = await save(db, { taps: ['save', 'save'] });
  assert.equal(creates(db), 1);
  const oldTitle = db.pages[0].title;
  db.pages[0].title = 'Bambaşka bir başlık';
  assert.match((await save(db, { device })).message, /Already saved/);
  db.pages[0].title = oldTitle;
  assert.match((await save(db)).message, /already have a page/);
  assert.equal(creates(db), 1);
});

test('Notion: aynı anda iki dokunuş tek kayıt üretir', async () => {
  const db = fakeNotion();
  await run(source, { device: connected(), fetch: db.fetch, query: { view: 'detail' }, onPresent: async (p) => { await Promise.all([p.tap('dailybrain://save'), p.tap('dailybrain://save')]); } });
  assert.equal(creates(db), 1);
});

test('Notion: mevcut Türkçe başlıklar tanınır', async () => {
  const cases = { 'loss-aversion': 'Kayıptan Kaçınma', 'choice-overload': 'Satisfier - Generalist | Seçim Paradoksu', 'reward-prediction-error': 'Dopamin ödülde değil, beklentide.', 'watching-eyes': 'Bağış kutusunun üzerindeki gözler - izlenme etkisi', 'present-bias': 'Zaman Miyobu', 'default-effect': 'Dürtme Teorisi', 'ikea-effect': 'ıkea etkisi — taslak' };
  for (const [id, title] of Object.entries(cases)) {
    const db = fakeNotion(['Oyun Teorisi', title]);
    const r = await save(db, { id });
    assert.ok(r.message.includes(title), id);
    assert.equal(creates(db), 0);
  }
});

test('Notion: ikinci sayfadaki (100+) kayıt da bulunur', async () => {
  const db = fakeNotion([...Array.from({ length: 130 }, (_, i) => `Fikir ${i}`), 'Kayıptan Kaçınma']);
  assert.match((await save(db)).message, /already have a page/);
});

test('Notion: mevcut sayfaya ekleme yalnızca bir kez yapılır, var olan içerik değişmez', async () => {
  const db = fakeNotion(['Kayıptan Kaçınma']);
  db.children.p0 = [{ type: 'paragraph', paragraph: { rich_text: [{ plain_text: 'eski notum' }] } }];
  assert.match((await save(db, { taps: ['save', 'append'] })).message, /Added/);
  assert.equal(db.children.p0[0].paragraph.rich_text[0].plain_text, 'eski notum');
  const count = db.children.p0.length;
  assert.match((await save(db, { taps: ['save', 'append'] })).message, /Already saved/);
  assert.equal(db.children.p0.length, count);
});

test('Notion: arama başarısızsa hiçbir şey oluşturulmaz; hata anlaşılır', async () => {
  for (const [status, text] of [[404, /give your connection access/], [429, /busy/], [500, /500/]]) {
    const db = fakeNotion([], { fail: (m, p) => p.endsWith('/query') && { status, json: { message: 'x' } } });
    assert.match((await save(db)).message, text);
    assert.equal(creates(db), 0);
  }
  assert.match((await save(null)).message, /No connection/);
  assert.match((await save(fakeNotion(), { device: newDevice() })).message, /not connected yet/);
  assert.match((await save(fakeNotion(), { device: { ...newDevice(), keychain: { [TOKEN]: 'eski' } } })).message, /rejected the token/);
});

test('Notion: kayıt oluşup yanıt kaybolursa yeniden denemek kopya üretmez', async () => {
  let lost = false;
  const db = fakeNotion([], { fail: (m, p, body, self) => {
    if (m === 'POST' && p === 'pages' && !lost) { lost = true; self.pages.push({ id: 'x1', title: body.properties['Başlık'].title[0].text.content }); throw new Error('timeout'); }
  } });
  assert.match((await save(db)).message, /No connection/);
  assert.match((await save(db)).message, /already have a page/);
  assert.equal(db.pages.length, 1);
});

test('Notion: çöpe atılan kayıt yeniden kaydedilebilir', async () => {
  const db = fakeNotion();
  const { device } = await save(db);
  db.pages[0].trash = true;
  assert.match((await save(db, { device })).message, /^Saved/);
});

test('Notion: veritabanında olmayan alan ve seçenekler yazılmaz', async () => {
  const db = fakeNotion([], { schema: { 'Ad': { type: 'title' }, 'Tema': select('Başka') } });
  await save(db);
  assert.deepEqual(Object.keys(db.pages[0].body.properties), ['Ad']);
});

test('kurulum: anahtar Keychain\'e yazılır, sınanır ve silinebilir', async () => {
  const device = newDevice();
  const ok = await run(source, { device, fetch: fakeNotion().fetch, alerts: [{ choice: 1 }, { choice: 0, text: ' ntn_test ' }] });
  assert.equal(device.keychain[TOKEN], 'ntn_test');
  assert.equal(ok.alerts.at(-1).title, 'Connected');
  assert.ok(!JSON.stringify(device.files).includes('ntn_test'));
  await run(source, { device, alerts: [{ choice: 1 }, { choice: 1 }] });
  assert.deepEqual(device.keychain, {});
});

test('menüden üç boyutun önizlemesi açılır', async () => {
  for (const [choice, name] of [[2, 'small'], [3, 'medium'], [4, 'large']]) {
    assert.equal((await run(source, { alerts: [{ choice }] })).previews[0][0], name);
  }
});
