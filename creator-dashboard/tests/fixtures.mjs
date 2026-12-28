// UYDURMA test verisi. Gerçek hesap verisi değildir ve widget'a hiçbir zaman girmez.
import { createRequire } from "node:module";
import { readFileSync } from "node:fs";

const module = { exports: {} };
new Function("module", readFileSync(new URL("../CreatorDashboardConfig.example.js", import.meta.url), "utf8"))(module);

export const NOW = "2027-03-10T11:30:00Z"; // Çarşamba 14:30, İstanbul
export const SETTINGS = {
  ...module.exports,
  account: "@ornek_hesap",
  notion: { ...module.exports.notion, contentDataSourceId: "content-id", goalPageId: "goal-id" },
  links: {
    performance: "https://example.com/performance",
    calendar: "https://example.com/calendar",
    goal: "https://example.com/goal",
    analytics: "https://example.com/analytics",
  },
};

const DAY = 86400000;
export function snapshotDays({ last = "2027-03-09", count = 31, followers = (i) => 12000 + i * 20, reach = (i) => 1000 + ((i * 370) % 900) } = {}) {
  return Array.from({ length: count }, (_, i) => [
    new Date(Date.parse(last) - (count - 1 - i) * DAY).toISOString().slice(0, 10), followers(i), reach(i),
  ]);
}

const date = (start) => ({ type: "date", date: start ? { start } : null });
const select = (name) => ({ type: "select", select: name ? { name } : null });
const number = (value) => ({ type: "number", number: value ?? null });
export function post(values) {
  return {
    url: `https://www.notion.so/${values.id || "post"}`,
    properties: {
      "Başlık": { type: "title", title: [{ plain_text: values.title || "" }] },
      "Aşama": select(values.stage), "Format": select(values.format),
      "Yayın planı": date(values.planned), "Yayın tarihi": date(values.published), "Veri tarihi": date(values.dataDate),
      "Görüntülenme": number(values.views), "Kaydetme": number(values.saves), "Paylaşım": number(values.shares),
    },
  };
}

export const POSTS = [
  post({ id: "a", title: "Örnek: Neden erteleriz?", stage: "Yayınlandı", format: "Reels", published: "2027-03-08", planned: "2027-03-08", dataDate: "2027-03-10", views: 18400, saves: 640, shares: 310 }),
  post({ id: "b", title: "Örnek: Hafıza seçicidir", stage: "Yayınlandı", format: "Reels", published: "2027-03-09", dataDate: "2027-03-10", views: 6200, saves: 90, shares: 45 }),
  post({ id: "c", title: "Örnek: Üç kitap", stage: "Yayınlandı", format: "Carousel", published: "2027-03-07", dataDate: "2027-03-10", views: 9100, saves: 700, shares: 120 }),
  post({ id: "d", title: "Örnek: Seçim paradoksu markette", stage: "Planlandı", format: "Reels", planned: "2027-03-11T19:00:00+03:00" }),
  post({ id: "e", title: "Örnek: Daha sonraki", stage: "Planlandı", format: "Carousel", planned: "2027-03-14" }),
];

export function notion({ posts = POSTS, days = snapshotDays(), snapshotText, manual = 1500, override = () => null } = {}) {
  return (request) => {
    const custom = override(request);
    if (custom) return custom;
    if (request.url.includes("/data_sources/")) return { body: { results: posts, has_more: false } };
    if (request.url.includes("/blocks/")) {
      const content = snapshotText ?? (days ? JSON.stringify({ schema: "creator-dashboard/1", days }) : null);
      // Notion uzun metni parçalara bölebilir; okuyucu birleştirmeli.
      const parts = content ? content.match(/[\s\S]{1,300}/g) : [];
      return { body: { results: content ? [{ type: "paragraph" }, { type: "code", code: { rich_text: parts.map((plain_text) => ({ plain_text })) } }] : [] } };
    }
    return { body: { last_edited_time: "2027-03-01T08:00:00Z", properties: { "Şu an": number(manual) } } };
  };
}
