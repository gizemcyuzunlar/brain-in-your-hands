// Scriptable'ın kullanılan küçük bir bölümünün taklidi: testler ve Windows'ta önizleme için.
import { readFileSync } from "node:fs";

const source = readFileSync(new URL("../IdeaInbox.js", import.meta.url), "utf8");
const AsyncFunction = (async () => {}).constructor;

function makeFileManager(files, root) {
  const missing = (path) => { throw new Error(`Dosya yok: ${path}`); };
  return {
    joinPath: (a, b) => `${a}/${b}`,
    documentsDirectory: () => root,
    fileExists: (path) => files.has(path) || files.has(`${path}/`),
    createDirectory: (path) => files.set(`${path}/`, null),
    listContents: (path) => [...files.keys()]
      .filter((key) => key.startsWith(`${path}/`) && !key.slice(path.length + 1).includes("/") && key !== `${path}/`)
      .map((key) => key.slice(path.length + 1)),
    readString: (path) => (files.has(path) ? files.get(path) : missing(path)),
    writeString: (path, text) => files.set(path, text),
    // Gerçek Scriptable gibi: hedef varsa üzerine yazar, kaynak yoksa hata verir.
    move: (from, to) => {
      if (!files.has(from)) missing(from);
      const text = files.get(from);
      files.delete(from);
      files.set(to, text);
    },
    isFileDownloaded: () => true,
    downloadFileFromiCloud: async () => {},
  };
}

class Node {
  constructor(kind, props = {}) { Object.assign(this, { kind, children: [] }, props); }
  add(node) { this.children.push(node); return node; }
  addText(text) { return this.add(new Node("text", { text })); }
  addImage(image) { return this.add(new Node("image", { image })); }
  addStack() { return this.add(new Node("stack")); }
  addSpacer(length) { return this.add(new Node("spacer", { length })); }
  setPadding(...padding) { this.padding = padding; }
  centerAlignContent() { this.align = "center"; }
  bottomAlignContent() { this.align = "flex-end"; }
}

/** Bir "telefon": dosyaları ve Keychain'i çalıştırmalar arasında korunur. */
export function makePhone({ server, configured = true, categories = [] } = {}) {
  const local = new Map();
  const cloud = new Map([["cloud/IdeaInbox/", null]]);
  const keychain = new Map();
  if (configured) {
    keychain.set("idea-inbox.notion-token", "test-token");
    local.set("local/IdeaInbox/settings.json", JSON.stringify({ dataSourceId: "ds", categories }));
  }

  async function run({ parameter = null, texts = [], widget = null, widgetParameter = null, app = false, answers = [], now } = {}) {
    const output = { alerts: [] };
    const queue = [...answers];
    class Request {
      constructor(url) { this.url = url; }
      async loadString() {
        const { status, body } = await server({
          method: this.method, path: this.url.replace("https://api.notion.com/v1/", ""),
          body: this.body ? JSON.parse(this.body) : null, headers: this.headers,
        });
        this.response = { statusCode: status };
        return typeof body === "string" ? body : JSON.stringify(body);
      }
    }
    class Alert {
      addAction() {} addCancelAction() {} addTextField() {} addSecureTextField() {}
      textFieldValue() { return this.answer.text; }
      async presentAlert() {
        output.alerts.push(`${this.title}: ${this.message}`);
        this.answer = this.title === "Notion bağlantısı" || /bulunamadı/.test(this.title) ? queue.shift() : {};
        return this.answer.cancel ? -1 : 0;
      }
      async presentSheet() { return queue.shift().choice; }
    }
    class FakeDate extends Date {
      constructor(...a) { if (a.length) super(...a); else super(now ?? Date.now()); }
      static now() { return now ?? Date.now(); }
    }
    const scope = {
      FileManager: { local: () => makeFileManager(local, "local"), iCloud: () => makeFileManager(cloud, "cloud") },
      Keychain: {
        contains: (k) => keychain.has(k), get: (k) => keychain.get(k), set: (k, v) => keychain.set(k, v),
      },
      Request, Alert, Date: FakeDate,
      args: { shortcutParameter: parameter, plainTexts: texts, widgetParameter },
      config: { runsInWidget: Boolean(widget), widgetFamily: widget, runsInApp: app },
      Script: {
        setWidget: (w) => { output.widget = w; },
        setShortcutOutput: (value) => { output.message = value; },
        complete: () => { output.completed = true; },
      },
      console: { warn: (m) => { output.warning = m; } },
      Color: class { constructor(hex) { this.hex = hex; } },
      Font: class { constructor(name, size) { Object.assign(this, { name, size }); } },
      Size: class { constructor(width, height) { Object.assign(this, { width, height }); } },
      LinearGradient: class {},
      SFSymbol: { named: (name) => ({ image: { symbol: name } }) },
      ListWidget: class extends Node { constructor() { super("widget"); } },
    };
    await new AsyncFunction(...Object.keys(scope), source)(...Object.values(scope));
    return output;
  }

  const names = (dir) => [...local.keys()].filter((k) => k.startsWith(`local/IdeaInbox/${dir}/`) && k.endsWith(".json"));
  return { run, local, cloud, keychain, names };
}

/** Bellekte çalışan sahte Notion. `state.mode` ile arızalar canlandırılır. */
export function makeNotion() {
  const state = { mode: "ok", pages: [], calls: [] };
  async function server(call) {
    state.calls.push(call);
    if (state.mode === "offline") throw new Error("The Internet connection appears to be offline.");
    if (typeof state.mode === "number") return { status: state.mode, body: { message: `hata ${state.mode}` } };
    if (state.mode === "gateway") return { status: 502, body: "<html>Bad gateway</html>" };
    if (call.path === "pages") {
      if (state.rejectText && JSON.stringify(call.body).includes(state.rejectText)) {
        return { status: 400, body: { message: "validation_error" } };
      }
      state.pages.push(call.body.properties);
      if (state.mode === "lost-reply") throw new Error("The request timed out.");
      return { status: 200, body: { id: "p" } };
    }
    if (call.path === "data_sources/ds/query") {
      const equals = call.body.filter.rich_text?.equals;
      const text = (p) => p.map((t) => t.text.content).join("");
      const results = state.pages
        .filter((p) => (equals ? text(p["Yakalama ID"].rich_text) === equals : true))
        .map((p) => ({
          created_time: p["Yakalanma"].date.start,
          properties: { "Fikir": { title: [{ plain_text: text(p["Fikir"].title) }] }, "Yakalanma": p["Yakalanma"] },
        })).reverse();
      return { status: 200, body: { results, has_more: false } };
    }
    if (call.path === "search") return { status: 200, body: { results: state.sources || [] } };
    return { status: 404, body: { message: "yok" } };
  }
  return { state, server };
}
