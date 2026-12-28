// Scriptable'ın widget'ta kullanılan API'lerinin küçük bir taklidi.
// Gerçek CreatorDashboard.js dosyası değiştirilmeden bununla çalıştırılır.
import { readFileSync } from "node:fs";

const SOURCE = readFileSync(new URL("../CreatorDashboard.js", import.meta.url), "utf8");
const AsyncFunction = (async () => {}).constructor;

class Color {
  constructor(hex) { this.light = hex; this.dark = hex; }
  static dynamic(light, dark) { return Object.assign(new Color(light.light), { dark: dark.light }); }
  static black() { return new Color("#000000"); }
}
class Font {
  constructor(name, size) { Object.assign(this, { name, size, weight: 400 }); }
  static systemFont(size) { return new Font("system", size); }
  static mediumSystemFont(size) { return Object.assign(new Font("system", size), { weight: 500 }); }
}
class Size { constructor(width, height) { this.width = width; this.height = height; } }
class Point { constructor(x, y) { this.x = x; this.y = y; } }
class Rect { constructor(x, y, width, height) { Object.assign(this, { x, y, width, height }); } }
class Path {
  d = "";
  move(p) { this.d += `M${p.x} ${p.y}`; }
  addLine(p) { this.d += `L${p.x} ${p.y}`; }
}
class DrawContext {
  shapes = "";
  setStrokeColor() {}
  setFillColor() {}
  setLineWidth(width) { this.lineWidth = width; }
  addPath(path) { this.path = path; }
  strokePath() {
    this.shapes += `<path d="${this.path.d}" fill="none" stroke="currentColor" stroke-width="${this.lineWidth}" stroke-linejoin="round"/>`;
  }
  fillEllipse(r) {
    this.shapes += `<ellipse cx="${r.x + r.width / 2}" cy="${r.y + r.height / 2}" rx="${r.width / 2}" ry="${r.height / 2}" fill="currentColor"/>`;
  }
  getImage() { return { size: this.size, svg: this.shapes, path: this.path.d }; }
}

class Stack {
  kind = "stack";
  axis = "horizontal";
  align = "flex-start";
  children = [];
  add(child) { this.children.push(child); return child; }
  addStack() { return this.add(new Stack()); }
  addText(text) {
    if (typeof text !== "string") throw new TypeError("addText yalnızca metin alır");
    return this.add({ kind: "text", text });
  }
  addImage(image) { return this.add({ kind: "image", image }); }
  addSpacer(length = null) { return this.add({ kind: "spacer", length }); }
  layoutHorizontally() { this.axis = "horizontal"; }
  layoutVertically() { this.axis = "vertical"; }
  topAlignContent() { this.align = "flex-start"; }
  centerAlignContent() { this.align = "center"; }
}
class ListWidget extends Stack {
  axis = "vertical";
  setPadding(...padding) { this.padding = padding; }
}

export function createWorld({ now, settings, token, respond, files = {}, screen = [402, 874] }) {
  const world = { files, requests: [], logs: [], keychain: new Map(), now: new Date(now), respond };
  if (token) world.keychain.set("creator-dashboard.notion-token", token);

  class FakeDate extends Date {
    constructor(...args) { super(...(args.length ? args : [world.now.getTime()])); }
  }
  class Request {
    constructor(url) { this.url = url; }
    async loadString() {
      world.requests.push(this);
      const { status = 200, body = {}, headers = {} } = await world.respond(this);
      this.response = { statusCode: status, headers };
      return typeof body === "string" ? body : JSON.stringify(body);
    }
  }
  const fileManager = {
    documentsDirectory: () => "/docs",
    joinPath: (a, b) => `${a}/${b}`,
    fileExists: (path) => path in world.files,
    readString: (path) => world.files[path],
    writeString: (path, value) => { world.files[path] = value; },
    remove: (path) => { delete world.files[path]; },
  };
  const log = (...args) => world.logs.push(args.map(String).join(" "));

  world.run = async (family) => {
    world.widget = null;
    const globals = {
      Color, Font, Size, Point, Rect, Path, DrawContext, ListWidget, Request, Date: FakeDate,
      FileManager: { local: () => fileManager },
      Keychain: {
        contains: (key) => world.keychain.has(key),
        get: (key) => world.keychain.get(key),
      },
      Device: { screenSize: () => new Size(...screen) },
      URLScheme: { forRunningScript: () => "scriptable:///run/CreatorDashboard" },
      Script: { setWidget: (widget) => { world.widget = widget; }, complete() {} },
      config: { runsInWidget: true, widgetFamily: family },
      console: { log, warn: log, error: log },
      importModule: () => {
        if (!settings) throw new Error("module not found");
        return settings;
      },
    };
    await new AsyncFunction(...Object.keys(globals), SOURCE)(...Object.values(globals));
    return world.widget;
  };
  return world;
}

export function flatten(node) {
  return [node, ...(node.children || []).flatMap(flatten)];
}

export function texts(widget) {
  return flatten(widget).filter((node) => node.kind === "text").map((node) => node.text);
}

// iOS'ta esnek boşluk da en az bu kadar yer kaplar. Sığmayan içerik ortalanır ve iki yandan kesilir.
const MIN_SPACER = 8;

export function minWidth(node) {
  if (node.kind === "spacer") return node.length ?? MIN_SPACER;
  if (node.kind === "image") return node.imageSize.width;
  if (node.kind === "text") return 0;
  if (node.size && node.size.width > 0) return node.size.width;
  return contentMinWidth(node);
}

export function contentMinWidth(node) {
  const widths = node.children.filter((c) => node.axis === "horizontal" || c.kind !== "spacer").map(minWidth);
  return node.axis === "horizontal" ? widths.reduce((sum, w) => sum + w, 0) : Math.max(0, ...widths);
}

// ---- Önizleme: aynı widget ağacını HTML'e çevirir (iOS'un yerleşimine yakın, birebir değil).

const escape = (value) => value.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);
const flexible = (node) => node.kind === "spacer" && node.length === null;
const stretches = (node) => node.kind === "stack" && !(node.size && node.size.width > 0)
  && (node.axis === "horizontal" ? node.children.some((c) => flexible(c) || stretches(c)) : node.children.some(stretches));

export function toHtml(node, theme, parentAxis) {
  const css = [];
  if (node.kind === "spacer") {
    return `<i style="${node.length === null ? `flex:1 0 ${parentAxis === "horizontal" ? MIN_SPACER : 0}px` : `flex:0 0 ${node.length}px`}"></i>`;
  }
  if (node.kind === "text") {
    css.push(`font:${node.font.weight} ${node.font.size}px/1.2 ${node.font.name === "system" ? "Inter" : "Gelasio,Georgia,serif"}`);
    css.push(`color:${node.textColor[theme]}`, "min-width:0", "overflow:hidden");
    css.push(node.lineLimit > 1
      ? `display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:${node.lineLimit}`
      : "white-space:nowrap;text-overflow:ellipsis;flex-shrink:1;max-width:100%");
    return `<span data-text style="${css.join(";")}">${escape(node.text)}</span>`;
  }
  if (node.kind === "image") {
    const { width, height } = node.imageSize;
    return `<svg width="${width}" height="${height}" style="color:${node.tintColor[theme]};flex:none">${node.image.svg}</svg>`;
  }
  css.push("display:flex", "box-sizing:border-box", "min-width:0");
  css.push(`flex-direction:${node.axis === "horizontal" ? "row" : "column"}`);
  css.push(`align-items:${node.axis === "horizontal" ? node.align : "flex-start"}`);
  if (node.size && node.size.width > 0) css.push(`width:${node.size.width}px`, "flex-shrink:0");
  else if (stretches(node)) css.push(parentAxis === "horizontal" ? "flex:1" : "align-self:stretch");
  if (node.size && node.size.height > 0) css.push(`height:${node.size.height}px`, "flex-shrink:0");
  if (node.backgroundColor) css.push(`background:${node.backgroundColor[theme]}`);
  if (node.cornerRadius) css.push(`border-radius:${node.cornerRadius}px`);
  if (node.padding) css.push(`padding:${node.padding.map((p) => `${p}px`).join(" ")}`, "width:100%", "height:100%");
  return `<div style="${css.join(";")}">${node.children.map((c) => toHtml(c, theme, node.axis)).join("")}</div>`;
}
