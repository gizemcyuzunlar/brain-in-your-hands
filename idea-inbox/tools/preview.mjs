// Widget'ları gerçek IdeaInbox.js ile çizip previews/index.html üretir:  node idea-inbox/tools/preview.mjs
// Yaklaşık bir taklittir; yazı tipi, simge ve ölçüler iPhone'da küçük farklar gösterir.
import { writeFileSync } from "node:fs";
import { makeNotion, makePhone } from "./scriptable-mock.mjs";

const SIZES = { small: [162, 162], medium: [344, 162], large: [344, 366] };
const ICONS = {
  "pencil": '<path d="M4 20l1-5L16 4l4 4L9 19z M14 6l4 4" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>',
  "mic.fill": '<rect x="8.5" y="2" width="7" height="12" rx="3.5" fill="currentColor"/><path d="M5 11a7 7 0 0014 0M12 18v4M8 22h8" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
  "link": '<path d="M10 14a4 4 0 006 0l4-4a4 4 0 00-6-6l-1 1M14 10a4 4 0 00-6 0l-4 4a4 4 0 006 6l1-1" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
};
const escape = (s) => s.replace(/[&<>]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" })[c]);

function draw(node, vertical) {
  if (node.kind === "text") {
    const { name, size } = node.font;
    return `<span style="font:${name.includes("Italic") ? "italic " : ""}${size}px/1.2 Georgia,serif;color:${node.textColor.hex};-webkit-line-clamp:${node.lineLimit}">${escape(node.text)}</span>`;
  }
  if (node.kind === "image") {
    return `<svg viewBox="0 0 24 24" width="${node.imageSize.width}" height="${node.imageSize.height}" style="color:${node.tintColor.hex}">${ICONS[node.image.symbol]}</svg>`;
  }
  if (node.kind === "spacer") {
    return `<i style="${node.length ? `flex:0 0 ${node.length}px` : "flex:1 1 0"}"></i>`;
  }
  const css = [
    `gap:${node.spacing || 0}px`, `align-items:${node.align || "stretch"}`,
    node.padding && `padding:${node.padding.map((n) => `${n}px`).join(" ")}`,
    node.backgroundColor && `background:${node.backgroundColor.hex}`,
    node.cornerRadius && `border-radius:${node.cornerRadius}px`,
    node.size?.height && `height:${node.size.height}px;flex:none`,
    node.url && !vertical && "flex:1 1 0",
  ].filter(Boolean).join(";");
  return `<div class="row" style="${css}">${node.children.map((c) => draw(c, false)).join("")}</div>`;
}

const notion = makeNotion();
const phone = makePhone({ server: notion.server });
const now = Date.now();
const samples = [ // Uydurma örnekler
  ["Asansörde geçen altı saniyelik diziler", 4400], ["Şehirdeki sesleri toplayan bir harita", 1700], ["Kahve fincanından okunan kısa hikâyeler", 300],
  ["Bekleme salonları için tek soruluk oyun", 95], ["Bir reklam yalnızca kokuyla anlatılsa?", 12],
];
for (const [text, minutes] of samples) {
  const date = new Date(now - minutes * 60000).toISOString();
  await phone.run({ parameter: `##fikir|${date}|konus|Capture Idea\n${text}` });
}
const figures = [];
async function add(family, caption, options = {}) {
  const { widget } = await phone.run({ widget: family, ...options });
  const [w, h] = SIZES[family];
  const body = widget.children.map((c) => draw(c, true)).join("");
  figures.push(`<figure><div class="widget" style="width:${w}px;height:${h}px;padding:${widget.padding[0]}px">${body}</div><figcaption>${caption}</figcaption></figure>`);
}
await add("small", "Küçük");
await add("small", "Küçük · parametre: speak", { widgetParameter: "speak" });
await add("medium", "Orta");
await add("large", "Büyük");
notion.state.mode = "offline";
await phone.run({ parameter: `##fikir|${new Date(now).toISOString()}|yaz|Write Idea\nUçakta gelen fikir` });
await add("large", "Büyük · çevrimdışı");

writeFileSync(new URL("../previews/index.html", import.meta.url), `<!doctype html><html lang="tr"><meta charset="utf-8"><title>Idea Inbox önizleme</title><style>
body{margin:0;padding:40px;background:#c9beb0;font:12px Georgia,serif;color:#2e2a26;display:flex;flex-wrap:wrap;gap:32px;width:760px}
figure{margin:0}figcaption{margin-top:10px;text-align:center}
.widget{box-sizing:border-box;border-radius:24px;background:linear-gradient(#faf5ea,#f6efe2);display:flex;flex-direction:column;overflow:hidden;box-shadow:0 4px 14px #0002}
.row{display:flex}.row svg{flex:none}
span{display:-webkit-box;-webkit-box-orient:vertical;overflow:hidden}
</style>${figures.join("\n")}</html>\n`);
