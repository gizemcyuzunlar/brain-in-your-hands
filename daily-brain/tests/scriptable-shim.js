// Scriptable API'sinin kullandığımız kısmının taklidi. "The Daily Brain.js" dosyasını
// Node'da ya da tarayıcıda, telefondakiyle aynı kaynak koddan çalıştırmaya yarar.
// Tanımlı olmayan bir özelliğe yazmak hata verir; böylece yazım yanlışları yakalanır.

const strict = (target) => new Proxy(target, {
  set(o, k, v) {
    if (!(k in o)) throw new Error(`Scriptable API'sinde böyle bir özellik yok: ${String(k)}`);
    o[k] = v;
    return true;
  },
});

class Size { constructor(width, height) { this.width = width; this.height = height; } }
class Point { constructor(x, y) { if (!Number.isFinite(x + y)) throw new Error('Geçersiz nokta'); this.x = x; this.y = y; } }
class Rect { constructor(x, y, w, h) { if (!Number.isFinite(x + y + w + h)) throw new Error('Geçersiz alan'); Object.assign(this, { x, y, width: w, height: h }); } }
class Color { constructor(hex, alpha = 1) { if (!/^#[0-9A-F]{6}$/i.test(hex)) throw new Error(`Geçersiz renk: ${hex}`); this.hex = hex; this.alpha = alpha; } }
class Font {
  constructor(name, size) { this.name = name; this.size = size; }
  static systemFont(size) { return new Font('System', size); }
  static boldSystemFont(size) { return new Font('System-Bold', size); }
}
class Path {
  constructor() { this.d = ''; }
  move(p) { this.d += `M${p.x} ${p.y}`; }
  addLine(p) { this.d += `L${p.x} ${p.y}`; }
  closeSubpath() { this.d += 'Z'; }
}
class DrawContext {
  constructor() {
    const ops = [];
    let fill, stroke, width = 1, path = '';
    const paint = (kind) => kind === 'fill'
      ? `fill="${fill.hex}" fill-opacity="${fill.alpha}"`
      : `fill="none" stroke="${stroke.hex}" stroke-opacity="${stroke.alpha}" stroke-width="${width}"`;
    const rect = (r, kind) => ops.push(`<rect x="${r.x}" y="${r.y}" width="${r.width}" height="${r.height}" ${paint(kind)}/>`);
    const oval = (r, kind) => ops.push(`<ellipse cx="${r.x + r.width / 2}" cy="${r.y + r.height / 2}" rx="${r.width / 2}" ry="${r.height / 2}" ${paint(kind)}/>`);
    const draw = (kind) => { ops.push(`<path d="${path}" ${paint(kind)}/>`); path = ''; };
    return strict({
      size: null, opaque: true, respectScreenScale: false,
      setFillColor(c) { fill = c; }, setStrokeColor(c) { stroke = c; }, setLineWidth(w) { width = w; },
      fillRect: (r) => rect(r, 'fill'), strokeRect: (r) => rect(r, 'stroke'),
      fillEllipse: (r) => oval(r, 'fill'), strokeEllipse: (r) => oval(r, 'stroke'),
      addPath(p) { path += p.d; }, fillPath: () => draw('fill'), strokePath: () => draw('stroke'),
      getImage() {
        return { size: this.size, ops: ops.length, svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${this.size.width} ${this.size.height}">${ops.join('')}</svg>` };
      },
    });
  }
}

function container(kind, extra) {
  const children = [];
  return strict({
    kind, children, backgroundColor: null, url: null, spacing: 0, padding: null,
    setPadding(...p) { this.padding = p; },
    addText(text) {
      if (typeof text !== 'string') throw new Error('addText yalnızca metin alır');
      const t = strict({ kind: 'text', text, font: null, textColor: null, lineLimit: 0, minimumScaleFactor: 1 });
      children.push(t); return t;
    },
    addImage(image) { const i = strict({ kind: 'image', image, imageSize: null }); children.push(i); return i; },
    addSpacer(length = null) { children.push({ kind: 'spacer', length }); },
    addStack() {
      const s = container('stack', {
        size: null, axis: 'horizontal', align: 'top',
        layoutHorizontally() { this.axis = 'horizontal'; }, layoutVertically() { this.axis = 'vertical'; },
        topAlignContent() { this.align = 'top'; },
      });
      children.push(s); return s;
    },
    ...extra,
  });
}

export const texts = (node) => (node.kind === 'text' ? [node.text] : (node.children || []).flatMap(texts));
export const images = (node) => (node.kind === 'image' ? [node.image] : (node.children || []).flatMap(images));

const AsyncFunction = (async () => {}).constructor;

// device: çalıştırmalar arasında kalıcı olan telefon durumu (dosyalar ve Keychain).
export const newDevice = () => ({ files: {}, keychain: {}, readOnly: false });

export async function run(source, { device = newDevice(), now = new Date(2026, 11, 28, 9), config = {}, query = {}, fetch = null, alerts = [], onPresent = async () => {}, patch = {} } = {}) {
  const out = { device, widget: null, alerts: [], opened: [], js: [], html: null, previews: [], warnings: [], completed: false };
  class FixedDate extends Date { constructor(...a) { super(...(a.length ? a : [now.getTime()])); } }

  class ListWidget {
    constructor() {
      const preview = (n) => async function () { out.previews.push([n, this]); };
      return container('widget', { refreshAfterDate: null, presentSmall: preview('small'), presentMedium: preview('medium'), presentLarge: preview('large') });
    }
  }
  class WebView {
    async loadHTML(html) { out.html = html; }
    async evaluateJavaScript(js) { out.js.push(js); return 0; }
    async present() {
      await onPresent({
        tap: async (url) => { const allowed = this.shouldAllowRequest({ url }); for (let i = 0; i < 60; i++) await null; await new Promise((r) => setTimeout(r)); return allowed; },
        last: () => { let shown; new Function('show', out.js.at(-1))((message, buttons, busy) => { shown = { message, buttons, busy }; }); return shown; },
      });
    }
  }
  class Alert {
    constructor() { this.actions = []; }
    addAction(t) { this.actions.push(t); }
    addDestructiveAction(t) { this.actions.push(t); }
    addCancelAction() {}
    addSecureTextField() {}
    textFieldValue() { return this.answer.text; }
    async presentAlert() {
      out.alerts.push({ title: this.title, message: this.message, actions: this.actions });
      this.answer = alerts.shift() ?? { choice: -1 };
      return this.answer.choice;
    }
    presentSheet() { return this.presentAlert(); }
  }
  class Request {
    constructor(url) { this.url = url; }
    async loadJSON() {
      if (!fetch) throw new Error('The Internet connection appears to be offline.');
      const { status, json } = await fetch({ method: this.method, url: this.url, headers: this.headers, body: this.body && JSON.parse(this.body) });
      this.response = { statusCode: status };
      if (json === undefined) throw new Error('JSON Parse error');
      return structuredClone(json);
    }
  }
  const fm = {
    documentsDirectory: () => '/docs', joinPath: (a, b) => `${a}/${b}`,
    fileExists: (p) => p in device.files, readString: (p) => device.files[p],
    writeString(p, s) { if (device.readOnly) throw new Error('disk dolu'); device.files[p] = s; },
  };
  const globals = {
    Date: FixedDate, ListWidget, WebView, Alert, Request, DrawContext, Path, Size, Point, Rect, Color, Font,
    FileManager: { local: () => fm },
    Keychain: {
      contains: (k) => k in device.keychain, set: (k, v) => { device.keychain[k] = v; },
      get: (k) => { if (!(k in device.keychain)) throw new Error('Anahtar yok'); return device.keychain[k]; },
      remove: (k) => { delete device.keychain[k]; },
    },
    URLScheme: { forRunningScript: () => 'scriptable:///run/The%20Daily%20Brain' },
    Safari: { open: (u) => out.opened.push(u) },
    Data: { fromPNG: (img) => ({ toBase64String: () => btoa(img.svg) }) },
    Script: { setWidget: (w) => { out.widget = w; }, complete: () => { out.completed = true; } },
    config: { runsInWidget: false, runsInAccessoryWidget: false, widgetFamily: null, ...config },
    args: { queryParameters: query },
    console: { log() {}, warn: (m) => out.warnings.push(m), error: (m) => out.warnings.push(m) },
    ...patch,
  };
  await new AsyncFunction(...Object.keys(globals), source)(...Object.values(globals));
  return out;
}
