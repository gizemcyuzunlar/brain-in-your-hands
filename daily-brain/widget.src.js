// The Daily Brain — günde bir bilimsel kavram.
// Bu dosya kaynaktır. iPhone'a kopyalanacak dosyayı `node daily-brain/build.mjs` üretir.

const CONFIG = {
  // Notion: "Bir Şeyler Anlatıcam" veri kaynağı. Bu bir şifre değildir; erişim anahtarı Keychain'de durur.
  dataSourceId: "bfdb5956-529e-44c2-b09f-e223d153195a",
  notionVersion: "2025-09-03",
  tokenKey: "daily-brain.notion-token",
  stateFile: "daily-brain-state.json",
}

const CONCEPTS = [/*DATA*/]

// ───────────────────────── Tarih ve durum ─────────────────────────

function dayKey(date) {
  const p = (n) => String(n).padStart(2, "0")
  return `${date.getFullYear()}-${p(date.getMonth() + 1)}-${p(date.getDate())}`
}

function nextMidnight(now) {
  // Gece yarısından bir dakika sonrası, yerel saatle.
  return new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 0, 1)
}

function statePath() {
  const fm = FileManager.local()
  return fm.joinPath(fm.documentsDirectory(), CONFIG.stateFile)
}

function loadState() {
  const fm = FileManager.local()
  for (const path of [statePath(), statePath() + ".bak"]) {
    try {
      if (!fm.fileExists(path)) continue
      const s = JSON.parse(fm.readString(path))
      if (s && s.days && typeof s.days === "object") return { days: s.days, notion: s.notion || {} }
    } catch (e) {
      console.warn(`State file unreadable: ${e}`)
    }
  }
  return { days: {}, notion: {} }
}

function saveState(state) {
  const fm = FileManager.local()
  const json = JSON.stringify(state)
  fm.writeString(statePath(), json)
  fm.writeString(statePath() + ".bak", json)
}

// Aynı gün hep aynı kavram. Yeni günde: hiç gösterilmemiş ilk kavram; hepsi
// gösterildiyse en uzun süredir görülmeyen. Sonuç yalnızca geçmişe bağlı olduğu
// için aynı anda yenilenen iki widget farklı kavram seçemez.
function pickConcept(days, key) {
  const known = CONCEPTS.find((c) => c.id === days[key])
  if (known) return known
  const last = {}
  for (const d of Object.keys(days).sort()) last[days[d]] = d
  return CONCEPTS.reduce((best, c) => ((last[c.id] || "") < (last[best.id] || "") ? c : best))
}

function today(now = new Date()) {
  const key = dayKey(now)
  const state = loadState()
  const concept = pickConcept(state.days, key)
  if (state.days[key] !== concept.id) {
    state.days[key] = concept.id
    try {
      saveState(state)
    } catch (e) {
      // Diske yazılamıyorsa geçmiş ilerlemez; takvim gününe göre seçmek yine her gün yeni kavram verir.
      console.warn(`State not saved: ${e}`)
      return { concept: byCalendar(now), issue: null }
    }
  }
  return { concept, issue: issueNumber(state, key) }
}

function byCalendar(now) {
  const day = Math.floor(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) / 86400000)
  return CONCEPTS[day % CONCEPTS.length]
}

function issueNumber(state, key) {
  return Object.keys(state.days).sort().indexOf(key) + 1
}

function issueLabel(issue) {
  return issue ? `No. ${String(issue).padStart(3, "0")}` : "The Daily Brain"
}

// ───────────────────────── Tasarım ─────────────────────────

const INK = "#2B2930"
const MUTED = "#6A6572"
const PLUM = "#75678F"
const IVORY = "#F6F1E6"
const LAVENDER = "#D3CBE0"

// Tek sayılı günler fildişi kart, çift sayılı günler lavanta kart.
function themeFor(issue) {
  return (issue || 1) % 2 ? { card: IVORY, plate: LAVENDER } : { card: LAVENDER, plate: IVORY }
}

const color = (hex, alpha = 1) => new Color(hex, alpha)
const serif = (size) => new Font("Georgia-Bold", size)
const serifItalic = (size) => new Font("Georgia-Italic", size)
const sans = (size) => new Font("HelveticaNeue", size)
const sansMedium = (size) => new Font("HelveticaNeue-Medium", size)

// iOS, satıra sığmayan uzun kelimeyi küçültmek yerine ortasından böler.
// Bu yüzden başlık boyu en uzun kelimeye göre seçilir.
function titleFont(name, size, width) {
  const longest = Math.max(...name.split(/[\s-]/).map((word) => word.length))
  return serif(Math.min(size, Math.floor((width / (longest * 0.6)) * 2) / 2))
}

function citation(c) {
  // Dört ve daha çok yazarda dar alana ilk isim sığar; tam liste ayrıntı görünümündedir.
  const names = c.source.authors.split(/, | & /)
  return `${names.length > 3 ? `${names[0]} et al.` : c.source.authors}, ${c.source.year}`
}

// ───────────────────────── Çizimler ─────────────────────────
// Her kavramın 100×100'lük bir alanda kendi çizimi var. Arka plan saydam:
// iOS'un renkli/şeffaf ana ekran modlarında da okunur kalır.

function pen(size, paper) {
  const k = size / 100
  const ctx = new DrawContext()
  ctx.size = new Size(size, size)
  ctx.opaque = false
  ctx.respectScreenScale = true
  const rect = (x, y, w, h) => new Rect(x * k, y * k, w * k, h * k)
  const pt = ([x, y]) => new Point(x * k, y * k)
  const stroke = (col, w, a) => {
    ctx.setStrokeColor(color(col, a))
    ctx.setLineWidth(w * k)
  }
  const d = {
    ctx,
    paper,
    dot(x, y, r, col = INK, a = 1) {
      ctx.setFillColor(color(col, a))
      ctx.fillEllipse(rect(x - r, y - r, r * 2, r * 2))
    },
    ring(x, y, r, col = INK, w = 1, a = 1) {
      stroke(col, w, a)
      ctx.strokeEllipse(rect(x - r, y - r, r * 2, r * 2))
    },
    oval(x, y, rx, ry, col = INK, w = 0, a = 1) {
      const box = rect(x - rx, y - ry, rx * 2, ry * 2)
      if (w) {
        stroke(col, w, a)
        ctx.strokeEllipse(box)
      } else {
        ctx.setFillColor(color(col, a))
        ctx.fillEllipse(box)
      }
    },
    box(x, y, w, h, col = INK, a = 1) {
      ctx.setFillColor(color(col, a))
      ctx.fillRect(rect(x, y, w, h))
    },
    frame(x, y, w, h, col = INK, lw = 1, a = 1) {
      stroke(col, lw, a)
      ctx.strokeRect(rect(x, y, w, h))
    },
    path(points, col = INK, w = 1, a = 1, closed = false) {
      const p = new Path()
      p.move(pt(points[0]))
      for (const q of points.slice(1)) p.addLine(pt(q))
      if (closed) p.closeSubpath()
      ctx.addPath(p)
      stroke(col, w, a)
      ctx.strokePath()
    },
    shape(points, col = INK, a = 1) {
      const p = new Path()
      p.move(pt(points[0]))
      for (const q of points.slice(1)) p.addLine(pt(q))
      p.closeSubpath()
      ctx.addPath(p)
      ctx.setFillColor(color(col, a))
      ctx.fillPath()
    },
    line(x1, y1, x2, y2, col = INK, w = 1, a = 1) {
      d.path([[x1, y1], [x2, y2]], col, w, a)
    },
    dash(x1, y1, x2, y2, col = INK, w = 1, n = 9) {
      for (let i = 0; i < n; i++) {
        const t0 = i / n
        const t1 = (i + 0.5) / n
        d.line(x1 + (x2 - x1) * t0, y1 + (y2 - y1) * t0, x1 + (x2 - x1) * t1, y1 + (y2 - y1) * t1, col, w)
      }
    },
    plot(f, x0, x1, col = INK, w = 1, a = 1) {
      const pts = []
      for (let i = 0; i <= 48; i++) {
        const x = x0 + ((x1 - x0) * i) / 48
        pts.push([x, f(x)])
      }
      d.path(pts, col, w, a)
    },
    arc(cx, cy, r, from, to, col = INK, w = 1) {
      const pts = []
      for (let i = 0; i <= 24; i++) {
        const t = ((from + ((to - from) * i) / 24) * Math.PI) / 180
        pts.push([cx + r * Math.cos(t), cy + r * Math.sin(t)])
      }
      d.path(pts, col, w)
    },
  }
  return d
}

const range = (n) => Array.from({ length: n }, (_, i) => i)
const polar = (cx, cy, r, deg) => [cx + r * Math.cos((deg * Math.PI) / 180), cy + r * Math.sin((deg * Math.PI) / 180)]

const ART = {
  "reward-prediction-error": (d) => {
    // Üç satır: beklenmedik ödül, işarete kayan yanıt, gelmeyen ödül.
    const rows = [[24, 66, 1], [54, 32, 1], [84, 66, -1]]
    for (const [y, at, sign] of rows) {
      for (const i of range(21)) {
        const x = 10 + i * 4
        const near = Math.abs(x - at) < 7
        const h = near ? (sign > 0 ? 18 - Math.abs(x - at) : 0) : 4
        if (h) d.line(x, y, x, y - h, near ? PLUM : INK, near ? 2 : 1)
      }
    }
  },
  "von-restorff-effect": (d) => {
    for (const r of range(5)) for (const c of range(5)) {
      if (r === 3 && c === 1) d.dot(14 + c * 18, 14 + r * 18, 8, PLUM)
      else d.ring(14 + c * 18, 14 + r * 18, 4.5)
    }
  },
  "loss-aversion": (d) => {
    d.line(8, 50, 92, 50, INK, 0.7)
    d.line(50, 8, 50, 92, INK, 0.7)
    d.plot((x) => 50 - 3.4 * Math.pow(x - 50, 0.55), 50, 90, INK, 2)
    d.plot((x) => 50 + 7.0 * Math.pow(50 - x, 0.48), 14, 50, PLUM, 3)
    d.dot(50, 50, 2.4)
  },
  "ikea-effect": (d) => {
    const slab = (y, col, a) => d.shape([[50, y - 13], [88, y], [50, y + 13], [12, y]], col, a)
    d.dash(50, 14, 50, 86, INK, 0.8, 14)
    slab(78, INK, 1)
    slab(52, PLUM, 1)
    d.path([[50, 13], [88, 26], [50, 39], [12, 26]], INK, 1.4, 1, true)
  },
  "spotlight-effect": (d) => {
    d.shape([[50, 6], [78, 84], [22, 84]], d.paper, 0.75)
    d.oval(50, 84, 28, 7, PLUM)
    d.dot(50, 62, 5)
    d.line(50, 68, 50, 83, INK, 3)
    for (const x of [6, 14, 86, 94]) d.ring(x, 74, 2.6, INK, 0.9)
  },
  "subtraction-neglect": (d) => {
    for (const r of range(3)) for (const c of range(3)) {
      const x = 14 + c * 26
      const y = 14 + r * 26
      if (r === 1 && c === 2) d.frame(x + 1, y + 1, 18, 18, PLUM, 1)
      else d.box(x, y, 20, 20, INK)
    }
  },
  "place-cells": (d) => {
    d.frame(8, 8, 84, 84, INK, 1.2)
    const pts = range(150).map((i) => [50 + 36 * Math.sin(i * 0.13), 50 + 35 * Math.sin(i * 0.097 + 0.8)])
    d.path(pts, INK, 0.7, 0.75)
    for (const [x, y] of [[66, 32], [70, 38], [62, 38], [73, 30], [67, 26], [60, 30], [76, 37], [68, 44]]) d.dot(x, y, 3.2, PLUM)
  },
  "testing-effect": (d) => {
    d.line(10, 90, 92, 90, INK, 0.8)
    d.plot((x) => 84 - 66 * Math.exp(-(x - 10) / 24), 10, 92, INK, 1.4)
    d.plot((x) => 60 - 32 * Math.exp(-(x - 10) / 34), 10, 92, PLUM, 3)
    d.dot(92, 57, 3.6, PLUM)
    d.ring(92, 82, 3, INK, 1.2)
  },
  "anchoring": (d) => {
    d.line(6, 62, 94, 62, INK, 0.9)
    for (const i of range(12)) d.line(6 + i * 8, 62, 6 + i * 8, 66, INK, 0.7)
    d.line(70, 12, 70, 62, PLUM, 3)
    d.dot(70, 12, 6, PLUM)
    const est = [[62, 3.6], [54, 3], [46, 2.4], [39, 1.8], [33, 1.3]]
    for (const [x, r] of est) d.dot(x, 52, r)
    d.ring(14, 52, 4, INK, 1)
  },
  "choice-overload": (d) => {
    for (const r of range(4)) for (const c of range(6)) {
      const few = r === 1 && c === 2
      if (few) d.dot(12.5 + c * 15, 27 + r * 15, 6, PLUM)
      else d.ring(12.5 + c * 15, 27 + r * 15, 5.4, INK, 1)
    }
  },
  "bystander-effect": (d) => {
    for (const i of range(10)) {
      const [x, y] = polar(50, 50, 38, i * 36)
      d.dot(x, y, 5)
    }
    d.ring(50, 50, 20, INK, 0.6)
    d.dot(50, 50, 6, PLUM)
  },
  "functional-fixedness": (d) => {
    d.line(8, 58, 92, 58, INK, 0.8)
    d.box(26, 58, 48, 26, PLUM)
    d.box(45, 26, 10, 32, INK)
    d.line(50, 26, 50, 21, INK, 1)
    d.oval(50, 15, 3.4, 6.5, d.paper)
    d.oval(50, 15, 3.4, 6.5, INK, 0.9)
  },
  "taxi-driver-hippocampus": (d) => {
    for (const p of [14, 32, 50, 68, 86]) d.line(p, 8, p, 92, INK, 0.7, 0.8)
    for (const p of [14, 32, 50, 68, 86]) d.line(8, p, 92, p, INK, 0.7, 0.8)
    d.line(8, 78, 92, 22, INK, 0.7, 0.8)
    d.path([[14, 86], [14, 50], [50, 50], [50, 32], [68, 32], [68, 14], [86, 14]], PLUM, 3.4)
    d.dot(14, 86, 4)
    d.dot(86, 14, 4)
  },
  "inattentional-blindness": (d) => {
    d.oval(56, 52, 24, 38, PLUM, 0, 0.45)
    const dots = [[14, 20], [34, 12], [24, 42], [46, 30], [70, 18], [86, 34], [16, 68], [40, 60], [62, 48], [82, 62], [30, 86], [56, 80], [78, 88]]
    for (const [x, y] of dots) d.ring(x, y, 4.6, INK, 1.2)
    d.path([[14, 20], [24, 42], [40, 60], [62, 48], [86, 34]], INK, 0.7)
  },
  "default-effect": (d) => {
    d.box(16, 22, 22, 22, PLUM)
    d.path([[21, 33], [26, 38], [33, 28]], d.paper, 2.4)
    d.line(48, 33, 88, 33, INK, 2)
    d.frame(17, 59, 20, 20, INK, 1.2)
    d.line(48, 69, 76, 69, INK, 1)
  },
  "decoy-effect": (d) => {
    d.path([[12, 8], [12, 88], [92, 88]], INK, 0.9)
    d.dot(32, 28, 6)
    d.dot(72, 60, 9, PLUM)
    d.ring(60, 73, 5, INK, 1)
    d.dash(60, 73, 72, 60, INK, 0.8, 4)
  },
  "mere-exposure": (d) => {
    for (const i of range(5)) {
      const alpha = 0.15 + i * 0.2
      d.dot(20 + i * 15, 50, 15, i === 4 ? PLUM : INK, i === 4 ? 1 : alpha)
    }
    for (const i of range(5)) d.ring(20 + i * 15, 50, 15, INK, 0.7)
  },
  "walking-and-creativity": (d) => {
    for (const i of range(6)) {
      const side = i % 2 ? 7 : -7
      d.oval(14 + i * 13 + side * 0.5, 82 - i * 10 + side, 3.4, 5.4, INK)
    }
    for (const a of range(9)) {
      const [x, y] = polar(84, 18, 5, a * 40)
      const [x2, y2] = polar(84, 18, 12, a * 40)
      d.line(x, y, x2, y2, PLUM, 1.6)
    }
  },
  "memory-reconsolidation": (d) => {
    d.arc(48, 52, 32, 10, 290, INK, 5)
    d.arc(54, 45, 32, 300, 358, PLUM, 5)
    d.arc(48, 52, 21, 0, 360, INK, 0.7)
    d.dot(48, 52, 3)
  },
  "mcgurk-effect": (d) => {
    const lip = (s) => (x) => 60 + s * 17 * Math.sin(((x - 16) / 68) * Math.PI)
    d.plot(lip(-1), 16, 84, INK, 2)
    d.plot(lip(1), 16, 84, INK, 2)
    d.plot((x) => 60 - 3 * Math.sin(((x - 16) / 68) * Math.PI * 2), 16, 84, INK, 1)
    d.plot((x) => 22 + 10 * Math.sin((x - 8) * 0.45) * Math.sin(((x - 8) / 84) * Math.PI), 8, 92, PLUM, 2.2)
  },
  "endowment-effect": (d) => {
    d.ring(68, 56, 12, PLUM, 4)
    d.box(28, 36, 38, 42, PLUM)
    d.line(18, 82, 80, 82, INK, 1)
    d.line(36, 28, 36, 16, INK, 1.4)
    d.line(47, 28, 47, 10, INK, 1.4)
    d.line(58, 28, 58, 16, INK, 1.4)
  },
  "price-placebo": (d) => {
    const glass = (x, fill) => {
      d.shape([[x - 13, 34], [x + 13, 34], [x + 8, 52], [x, 56], [x - 8, 52]], fill)
      d.path([[x - 15, 20], [x - 13, 38], [x - 8, 52], [x, 56], [x + 8, 52], [x + 13, 38], [x + 15, 20]], INK, 1.3)
      d.line(x, 56, x, 82, INK, 1.3)
      d.line(x - 10, 82, x + 10, 82, INK, 1.3)
    }
    glass(28, INK)
    glass(72, PLUM)
    d.line(62, 10, 82, 10, PLUM, 2.4)
    d.line(26, 10, 30, 10, INK, 2.4)
  },
  "false-consensus": (d) => {
    const at = [[50, 50], [18, 18], [50, 12], [82, 18], [88, 50], [82, 82], [50, 88], [18, 82], [12, 50]]
    for (const [x, y] of at.slice(1)) d.line(50, 50, x, y, INK, 0.7)
    for (const [x, y] of at.slice(1)) {
      d.dot(x, y, 7, d.paper)
      d.ring(x, y, 7, PLUM, 1.4)
    }
    d.dot(50, 50, 9, PLUM)
  },
  "einstellung-effect": (d) => {
    d.path([[14, 70], [14, 14], [86, 14], [86, 40], [36, 40], [36, 88], [86, 88], [86, 70]], INK, 2)
    d.dash(20, 70, 80, 70, PLUM, 2.6, 9)
    d.dot(14, 70, 5)
    d.dot(86, 70, 5, PLUM)
  },
  "rubber-hand-illusion": (d) => {
    const hand = (x, s, col, w) => {
      const tips = [[-14, 40], [-7, 20], [0, 14], [7, 19], [14, 30]]
      for (const [dx, y] of tips) d.line(x + s * dx, y, x + s * dx * 0.75, 62, col, w)
      d.shape([[x - 14, 58], [x + 14, 58], [x + 9, 84], [x - 9, 84]], col)
    }
    hand(26, 1, INK, 5)
    hand(74, -1, PLUM, 5)
    d.dash(50, 10, 50, 90, INK, 0.9, 12)
  },
  "serial-position-effect": (d) => {
    const ys = [34, 46, 56, 62, 65, 66, 64, 58, 44, 28, 14]
    d.line(8, 88, 92, 88, INK, 0.8)
    ys.forEach((y, i) => {
      const x = 10 + i * 8
      d.line(x, 88, x, y, INK, 0.6)
      d.dot(x, y, i < 2 || i > 8 ? 4 : 2.6, i < 2 || i > 8 ? PLUM : INK)
    })
  },
  "present-bias": (d) => {
    const hs = [74, 40, 36, 32, 29, 26, 23]
    hs.forEach((h, i) => d.box(10 + i * 12, 88 - h, 7, h, i ? INK : PLUM))
    d.line(6, 88, 94, 88, INK, 0.8)
  },
  "goal-gradient": (d) => {
    const xs = [8, 27, 43, 56, 66, 74]
    d.line(8, 50, 80, 50, INK, 0.7)
    xs.forEach((x) => d.dot(x, 50, 3.4))
    d.ring(86, 50, 11, PLUM, 2)
    d.dot(86, 50, 5, PLUM)
  },
  "pluralistic-ignorance": (d) => {
    for (const r of range(3)) for (const c of range(3)) {
      d.dot(20 + c * 30, 20 + r * 30, 11.5, INK)
      d.dot(20 + c * 30, 20 + r * 30, 4, d.paper)
    }
    d.ring(50, 50, 14, PLUM, 2)
  },
  "production-blocking": (d) => {
    for (const i of range(7)) d.line(8, 14 + i * 12, 56, 50, INK, 1)
    for (const i of range(7)) d.dot(8, 14 + i * 12, 3)
    d.line(56, 8, 56, 45, INK, 3)
    d.line(56, 55, 56, 92, INK, 3)
    d.line(56, 50, 84, 50, PLUM, 3)
    d.dot(86, 50, 6, PLUM)
  },
  "default-mode-network": (d) => {
    d.oval(50, 48, 42, 32, INK, 1.2)
    const n = [[20, 44], [36, 28], [58, 24], [76, 42], [66, 62], [42, 66], [48, 46]]
    for (const [a, b] of [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 0], [6, 0], [6, 2], [6, 4], [6, 3], [6, 5]]) d.line(...n[a], ...n[b], INK, 0.7)
    n.forEach(([x, y], i) => d.dot(x, y, i === 6 ? 6 : 3.6, PLUM))
  },
  "misinformation-effect": (d) => {
    const c = [44, 46]
    const spokes = [8, 46, 88, 130, 172, 214, 262, 312]
    for (const a of spokes) d.path([c, polar(...c, 26, a + 4), polar(...c, 50, a)], INK, 1)
    for (const r of [13, 27]) d.path(spokes.map((a, i) => polar(...c, r + (i % 3) * 3, a + 2)), r === 13 ? PLUM : INK, r === 13 ? 2.2 : 0.9, 1, true)
    d.dot(...c, 3.4, PLUM)
  },
  "peak-end-rule": (d) => {
    const f = (x) => 80 - 56 * Math.exp(-Math.pow((x - 40) / 14, 2)) - 26 * Math.exp(-Math.pow((x - 92) / 18, 2))
    d.line(8, 88, 92, 88, INK, 0.8)
    d.plot(f, 8, 92, INK, 1.6)
    d.dot(40, 24, 5, PLUM)
    d.dot(92, 54, 5, PLUM)
  },
  "credit-card-premium": (d) => {
    for (const i of range(4)) {
      d.oval(74, 84 - i * 7, 16, 5, d.paper)
      d.oval(74, 84 - i * 7, 16, 5, INK, 1)
    }
    d.shape([[8, 26], [74, 14], [82, 52], [16, 64]], PLUM)
    d.shape([[10, 34], [75.6, 22], [77.4, 31], [11.8, 43]], INK)
  },
  "watching-eyes": (d) => {
    const lid = (s) => (x) => 50 + s * 24 * Math.sin(((x - 8) / 84) * Math.PI)
    d.plot(lid(-1), 8, 92, INK, 2)
    d.plot(lid(1), 8, 92, INK, 2)
    d.dot(50, 50, 16, PLUM)
    d.dot(50, 50, 7)
    d.dot(55, 45, 2.4, d.paper)
  },
  "remote-associates": (d) => {
    const far = [[14, 22], [88, 34], [36, 88]]
    for (const [x, y] of far) {
      d.line(52, 48, x, y, PLUM, 1.6)
      d.ring(x, y, 7, INK, 1.4)
    }
    d.dot(52, 48, 8, PLUM)
  },
}

function artImage(concept, size, paper) {
  try {
    const d = pen(size, paper)
    ART[concept.id](d)
    return d.ctx.getImage()
  } catch (e) {
    console.warn(`No illustration for ${concept.id}: ${e}`)
    return null
  }
}

// ───────────────────────── Widget ─────────────────────────

function put(stack, text, font, hex = INK, lines = 1, minScale = 1) {
  const t = stack.addText(text)
  t.font = font
  t.textColor = color(hex)
  t.lineLimit = lines
  t.minimumScaleFactor = minScale
  return t
}

function putArt(stack, concept, size, paper) {
  const img = artImage(concept, size, paper)
  if (!img) return
  const w = stack.addImage(img)
  w.imageSize = new Size(size, size)
}

function detailURL(concept) {
  const base = URLScheme.forRunningScript()
  return `${base}${base.includes("?") ? "&" : "?"}view=detail&id=${encodeURIComponent(concept.id)}`
}

function buildWidget(family, { concept, issue }) {
  const theme = themeFor(issue)
  const w = new ListWidget()
  w.backgroundColor = color(theme.card)
  w.url = detailURL(concept)
  w.refreshAfterDate = nextMidnight(new Date())
  if (family === "small") buildSmall(w, concept, issue, theme)
  else if (family === "large" || family === "extraLarge") buildLarge(w, concept, issue, theme)
  else if (String(family).startsWith("accessory")) put(w, concept.name, sansMedium(13), INK, 2, 0.7)
  else buildMedium(w, concept, issue, theme)
  return w
}

function buildSmall(w, concept, issue, theme) {
  w.setPadding(14, 14, 14, 14)
  const top = w.addStack()
  top.layoutHorizontally()
  top.topAlignContent()
  put(top, issueLabel(issue), sansMedium(9.5), MUTED)
  top.addSpacer()
  putArt(top, concept, 46, theme.plate)
  w.addSpacer()
  put(w, concept.name, titleFont(concept.name, concept.name.length > 18 ? 15 : 17, 128), INK, 3, 0.7)
  w.addSpacer(4)
  put(w, concept.hook, sans(10.5), INK, 3, 0.8)
}

function buildMedium(w, concept, issue, theme) {
  w.setPadding(0, 0, 0, 0)
  const row = w.addStack()
  row.layoutHorizontally()

  const text = row.addStack()
  text.layoutVertically()
  text.setPadding(16, 16, 16, 12)
  put(text, `${issueLabel(issue)}   ${concept.field}`, sansMedium(9.5), MUTED)
  text.addSpacer()
  put(text, concept.name, titleFont(concept.name, 20, 180), INK, 2, 0.7)
  text.addSpacer(5)
  put(text, concept.hook, serifItalic(13), INK, 2, 0.8)
  text.addSpacer()
  put(text, citation(concept), sans(9.5), MUTED, 1, 0.8)

  row.addSpacer(0)
  const plate = row.addStack()
  plate.layoutVertically()
  plate.backgroundColor = color(theme.plate)
  plate.setPadding(0, 14, 0, 14)
  plate.addSpacer()
  putArt(plate, concept, 100, theme.card)
  plate.addSpacer()
}

function buildLarge(w, concept, issue, theme) {
  w.setPadding(16, 18, 16, 18)
  const top = w.addStack()
  top.layoutHorizontally()
  put(top, "The Daily Brain", sansMedium(10.5), INK)
  top.addSpacer()
  put(top, issueLabel(issue), sansMedium(10.5), MUTED)
  w.addSpacer(9)

  const plate = w.addStack()
  plate.layoutHorizontally()
  plate.backgroundColor = color(theme.plate)
  plate.setPadding(9, 0, 9, 0)
  plate.addSpacer()
  putArt(plate, concept, 100, theme.card)
  plate.addSpacer()

  w.addSpacer()
  put(w, concept.name, serif(24), INK, 1, 0.65)
  w.addSpacer(6)
  put(w, concept.en, sans(13), INK, 9, 0.8)
  w.addSpacer()
  const foot = w.addStack()
  foot.layoutHorizontally()
  put(foot, citation(concept), sans(9.5), MUTED, 1, 0.8)
  foot.addSpacer(10)
  put(foot, concept.field, sans(9.5), MUTED)
}

function fallbackWidget() {
  // Çizim ya da yerleşim beklenmedik biçimde bozulursa: yalnızca metin.
  const concept = byCalendar(new Date())
  const w = new ListWidget()
  w.backgroundColor = color(IVORY)
  w.refreshAfterDate = nextMidnight(new Date())
  const name = w.addText(concept.name)
  name.font = Font.boldSystemFont(17)
  name.textColor = color(INK)
  const hook = w.addText(concept.hook)
  hook.font = Font.systemFont(12)
  hook.textColor = color(INK)
  return w
}

// ───────────────────────── Notion ─────────────────────────

const TEMA = {
  "Neuroscience": "Nörobilim",
  "Cognitive Psychology": "Psikoloji",
  "Behavioral Economics": "Psikoloji",
  "Consumer Behavior": "Nöropazarlama",
  "Social Psychology": "Psikoloji",
  "Creativity Research": "Yaratıcılık",
}

class NotionError extends Error {
  constructor(message, status) {
    super(message)
    this.status = status
  }
}

async function notion(method, path, body) {
  if (!Keychain.contains(CONFIG.tokenKey)) {
    throw new NotionError("Notion is not connected yet. Open Scriptable, run The Daily Brain and choose Notion setup.")
  }
  const r = new Request(`https://api.notion.com/v1/${path}`)
  r.method = method
  r.timeoutInterval = 20
  r.headers = {
    "Authorization": `Bearer ${Keychain.get(CONFIG.tokenKey)}`,
    "Notion-Version": CONFIG.notionVersion,
    "Content-Type": "application/json",
  }
  if (body) r.body = JSON.stringify(body)
  let json
  try {
    json = await r.loadJSON()
  } catch (e) {
    const status = r.response && r.response.statusCode
    if (!status) throw new NotionError("No connection. Nothing was lost: try again when you are online.")
    throw new NotionError(`Notion sent an unreadable answer (${status}). Try again later.`, status)
  }
  const status = r.response.statusCode
  if (status >= 200 && status < 300) return json
  const known = {
    401: "Notion rejected the token. It may have expired or been revoked: run Notion setup again with a new one.",
    403: "The Notion connection is missing a permission. It needs to read, insert and update content.",
    404: "Notion cannot find the content database. In Notion, give your connection access to it.",
    429: "Notion is busy. Wait a minute and try again.",
  }
  throw new NotionError(known[status] || `Notion error ${status}: ${json.message || "unknown"}`, status)
}

// Karşılaştırma için: küçük harf, aksansız, noktalamasız. "İzlenme Etkisi" = "izlenme etkisi".
function fold(text) {
  return String(text)
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/ı/g, "i")
    .replace(/[^a-z0-9]+/g, " ")
    .trim()
    .replace(/^the /, "")
}

function sameTopic(concept, title) {
  const names = new Set([concept.name, concept.nameTr, `${concept.nameTr} (${concept.name})`, ...concept.aliases].map(fold))
  // "Pratfall Effect — Çerez videosu" gibi başlıklarda her parça ayrıca denenir.
  const parts = [title, ...title.split(/[|—:()]| [-–] /)].map(fold).filter(Boolean)
  return parts.some((p) => names.has(p))
}

function pageTitle(page) {
  const prop = Object.values(page.properties || {}).find((p) => p.type === "title")
  return prop ? prop.title.map((t) => t.plain_text).join("") : ""
}

async function findExisting(concept) {
  let cursor
  do {
    const body = { page_size: 100 }
    if (cursor) body.start_cursor = cursor
    const res = await notion("POST", `data_sources/${CONFIG.dataSourceId}/query`, body)
    const hit = res.results.find((p) => sameTopic(concept, pageTitle(p)))
    if (hit) return hit
    cursor = res.has_more ? res.next_cursor : null
  } while (cursor)
  return null
}

const rich = (content, extra = {}) => ({
  type: "text",
  text: { content, link: extra.link ? { url: extra.link } : null },
  annotations: { bold: !!extra.bold, italic: !!extra.italic, color: extra.color || "default" },
})
const block = (type, ...spans) => ({ object: "block", type, [type]: { rich_text: spans } })
const doiURL = (doi) => `https://doi.org/${doi}`
const marker = (concept) => `The Daily Brain · ${concept.id}`

function researchBlocks(c) {
  const src = c.source
  const out = [
    block("paragraph", rich(c.tr)),
    block("quote", rich(c.en, { italic: true })),
    block("bulleted_list_item", rich("Gerçek hayatta: ", { bold: true }), rich(c.application)),
  ]
  if (c.caveat) out.push(block("bulleted_list_item", rich("Dikkat: ", { bold: true }), rich(c.caveat)))
  out.push(block("bulleted_list_item", rich("Kaynak: ", { bold: true }), rich(`${src.authors} (${src.year}). ${src.title}. ${src.journal}. `), rich(doiURL(src.doi), { link: doiURL(src.doi) })))
  for (const a of c.also || []) out.push(block("bulleted_list_item", rich("Ek kaynak: ", { bold: true }), rich(`${a.label}. `), rich(doiURL(a.doi), { link: doiURL(a.doi) })))
  return out
}

function newPageBlocks(c) {
  return [
    block("heading_3", rich("Araştırma ve kaynaklar")),
    ...researchBlocks(c),
    block("heading_3", rich("Hook ve ana fikir")),
    block("paragraph", rich(c.reel)),
    block("heading_3", rich("Senaryo / slayt planı")),
    block("paragraph"),
    block("heading_3", rich("Yayın ve öğrenimler")),
    block("paragraph"),
    block("paragraph", rich(marker(c), { color: "gray" })),
  ]
}

function appendBlocks(c) {
  return [
    block("heading_3", rich("The Daily Brain notu")),
    ...researchBlocks(c),
    block("bulleted_list_item", rich("Reels açısı: ", { bold: true }), rich(c.reel)),
    block("paragraph", rich(marker(c), { color: "gray" })),
  ]
}

function pageProperties(c, schema) {
  const props = {}
  const titleName = Object.keys(schema).find((n) => schema[n].type === "title")
  props[titleName] = { title: [rich(`${c.nameTr} (${c.name})`)] }
  // Yalnızca veritabanında gerçekten var olan alan ve seçenekler yazılır; yeni seçenek yaratılmaz.
  const select = (name, value) => {
    const p = schema[name]
    if (p && p.type === "select" && p.select.options.some((o) => o.name === value)) props[name] = { select: { name: value } }
  }
  select("Aşama", "Fikir")
  select("Format", "Reels")
  select("Tema", TEMA[c.field])
  const next = schema["Sonraki adım"]
  if (next && next.type === "rich_text") {
    props["Sonraki adım"] = { rich_text: [rich("Kaynağı aç ve oku; Reels açısını kendi hayatından tek bir örnekle somutlaştır.")] }
  }
  return props
}

function remember(concept, page) {
  try {
    const state = loadState()
    state.notion[concept.id] = { id: page.id, url: page.url }
    saveState(state)
  } catch (e) {
    console.warn(`Notion link not stored locally: ${e}`)
  }
}

async function saveToNotion(concept) {
  // 1) Bu telefondan kaydedildiyse, başlığı sonradan değişmiş olsa bile sayfayı tanı.
  const known = loadState().notion[concept.id]
  if (known) {
    try {
      const page = await notion("GET", `pages/${known.id}`)
      if (!page.in_trash && !page.archived) return { kind: "saved", url: page.url }
    } catch (e) {
      if (e.status !== 404) throw e
    }
  }
  // 2) Başlıklarda ara. Arama başarısız olursa hata yükselir ve hiçbir şey oluşturulmaz.
  const existing = await findExisting(concept)
  if (existing) return { kind: "exists", url: existing.url, id: existing.id, title: pageTitle(existing) }
  // 3) Oluştur.
  const source = await notion("GET", `data_sources/${CONFIG.dataSourceId}`)
  const page = await notion("POST", "pages", {
    parent: { type: "data_source_id", data_source_id: CONFIG.dataSourceId },
    properties: pageProperties(concept, source.properties),
    children: newPageBlocks(concept),
  })
  remember(concept, page)
  return { kind: "created", url: page.url }
}

async function appendToNotion(concept, found) {
  let cursor
  do {
    const res = await notion("GET", `blocks/${found.id}/children?page_size=100${cursor ? `&start_cursor=${encodeURIComponent(cursor)}` : ""}`)
    for (const b of res.results) {
      const spans = (b[b.type] && b[b.type].rich_text) || []
      if (spans.map((t) => t.plain_text).join("") === marker(concept)) {
        remember(concept, found)
        return { kind: "saved", url: found.url }
      }
    }
    cursor = res.has_more ? res.next_cursor : null
  } while (cursor)
  await notion("PATCH", `blocks/${found.id}/children`, { children: appendBlocks(concept) })
  remember(concept, found)
  return { kind: "appended", url: found.url }
}

async function setupNotion() {
  const ask = new Alert()
  ask.title = "Notion setup"
  ask.message = "Paste the access token of your Notion connection. It is stored only in this iPhone's Keychain."
  ask.addSecureTextField("Token")
  ask.addAction("Save and test")
  if (Keychain.contains(CONFIG.tokenKey)) ask.addDestructiveAction("Remove saved token")
  ask.addCancelAction("Cancel")
  const choice = await ask.presentAlert()
  if (choice === -1) return
  if (choice === 1) {
    Keychain.remove(CONFIG.tokenKey)
    return tell("Token removed", "The Daily Brain can no longer reach Notion.")
  }
  const token = ask.textFieldValue(0).trim()
  if (!token) return tell("No token entered", "Nothing was changed.")
  Keychain.set(CONFIG.tokenKey, token)
  try {
    const source = await notion("GET", `data_sources/${CONFIG.dataSourceId}`)
    const name = (source.title || []).map((t) => t.plain_text).join("").trim()
    await tell("Connected", `The token works and can read “${name}”.`)
  } catch (e) {
    await tell("Token saved, but the test failed", e.message)
  }
}

async function tell(title, message) {
  const a = new Alert()
  a.title = title
  a.message = message
  a.addCancelAction("OK")
  await a.presentAlert()
}

// ───────────────────────── Ayrıntı görünümü ─────────────────────────

const esc = (s) => String(s).replace(/[&<>"']/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[ch])

function detailHTML(c, issue) {
  const theme = themeFor(issue)
  const img = artImage(c, 260, theme.card)
  const art = img ? `<div class="plate"><img alt="" src="data:image/png;base64,${Data.fromPNG(img).toBase64String()}"></div>` : ""
  const s = c.source
  const also = (c.also || []).map((a) => `<p><a href="${esc(doiURL(a.doi))}">${esc(a.label)}</a></p>`).join("")
  return `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<style>
:root { color-scheme: light; }
* { box-sizing: border-box; margin: 0; }
body { background: ${theme.card}; color: ${INK}; font: 17px/1.5 "Helvetica Neue", Helvetica, Arial, sans-serif; padding: 22px 22px calc(112px + env(safe-area-inset-bottom)); -webkit-text-size-adjust: 100%; }
main { max-width: 620px; margin: 0 auto; }
.top { display: flex; justify-content: space-between; font-size: 13px; font-weight: 500; margin-bottom: 14px; }
.top span:last-child, .field { color: #5C5764; }
.plate { background: ${theme.plate}; display: flex; justify-content: center; padding: 30px; }
.plate img { width: 210px; height: 210px; }
.field { font-size: 14px; margin-top: 24px; }
h1 { font: 700 38px/1.08 Georgia, serif; letter-spacing: -0.01em; margin: 4px 0 12px; text-wrap: balance; }
.hook { font: italic 21px/1.35 Georgia, serif; margin-bottom: 20px; text-wrap: balance; }
section { border-top: 1px solid ${INK}; margin-top: 30px; padding-top: 12px; }
h2 { font-size: 15px; font-weight: 700; margin-bottom: 8px; }
h3 { font: 700 25px/1.15 Georgia, serif; margin-bottom: 10px; }
section p + p { margin-top: 8px; }
a { color: ${INK}; text-decoration-thickness: 1px; text-underline-offset: 3px; overflow-wrap: anywhere; }
.bar { position: fixed; left: 0; right: 0; bottom: 0; background: ${theme.card}; border-top: 1px solid ${INK}; padding: 12px 22px calc(12px + env(safe-area-inset-bottom)); }
.bar div { max-width: 620px; margin: 0 auto; }
#status { font-size: 14px; line-height: 1.4; margin-bottom: 10px; }
#status:empty { display: none; }
.actions { display: flex; gap: 10px; }
.actions a { flex: 1; min-height: 48px; display: flex; align-items: center; justify-content: center; text-align: center; text-decoration: none; font-weight: 500; font-size: 16px; line-height: 1.2; padding: 6px 10px; border: 1px solid ${INK}; }
.actions a.primary { background: ${INK}; color: ${IVORY}; }
.actions a.primary:active { background: ${PLUM}; }
.busy a { pointer-events: none; opacity: .45; }
</style></head><body><main>
<div class="top"><span>The Daily Brain</span><span>${esc(issueLabel(issue))}</span></div>
${art}
<p class="field">${esc(c.field)}</p>
<h1>${esc(c.name)}</h1>
<p class="hook">${esc(c.hook)}</p>
<p>${esc(c.en)}</p>
<section><h2>In the real world</h2><p>${esc(c.application)}</p></section>
<section lang="tr"><h2>Türkçe</h2><h3>${esc(c.nameTr)}</h3><p>${esc(c.tr)}</p></section>
<section lang="tr"><h2>Reels açısı</h2><p>${esc(c.reel)}</p></section>
${c.caveat ? `<section lang="tr"><h2>Dikkat</h2><p>${esc(c.caveat)}</p></section>` : ""}
<section><h2>Source</h2><p>${esc(s.authors)} (${s.year}). ${esc(s.title)}. <em>${esc(s.journal)}</em>.</p><p><a href="${esc(doiURL(s.doi))}">doi.org/${esc(s.doi)}</a></p>${also}</section>
</main>
<div class="bar"><div><p id="status" role="status"></p><div class="actions" id="actions"><a class="primary" href="dailybrain://save">Save to Notion</a></div></div></div>
<script>
function show(message, buttons, busy) {
  document.getElementById("status").textContent = message;
  var box = document.getElementById("actions");
  box.className = busy ? "actions busy" : "actions";
  if (!buttons) return;
  box.textContent = "";
  buttons.forEach(function (b) {
    var a = document.createElement("a");
    a.href = b.href; a.textContent = b.label; if (b.primary) a.className = "primary";
    box.appendChild(a);
  });
}
</script></body></html>`
}

async function showDetail(concept, issue) {
  const view = new WebView()
  let busy = false
  let found = null

  const show = (message, buttons, isBusy = false) =>
    view.evaluateJavaScript(`show(${JSON.stringify(message)}, ${JSON.stringify(buttons || null)}, ${isBusy}); 0`).catch((e) => console.warn(String(e)))

  const report = (result) => {
    const open = { label: "Open in Notion", href: result.url, primary: true }
    if (result.kind === "created") return show("Saved to Bir Şeyler Anlatıcam.", [open])
    if (result.kind === "saved") return show("Already saved. No second copy was made.", [open])
    if (result.kind === "appended") return show("Added to the existing page.", [open])
    found = result
    return show(`You already have a page on this: “${result.title}”.`, [{ label: "Add to that page", href: "dailybrain://append", primary: true }, { label: "Open it", href: result.url }])
  }

  const act = async (work) => {
    if (busy) return
    busy = true
    try {
      await show("Talking to Notion…", null, true)
      await report(await work())
    } catch (e) {
      await show(e instanceof NotionError ? e.message : `Something went wrong: ${e.message || e}`, null)
    } finally {
      busy = false
    }
  }

  view.shouldAllowRequest = (request) => {
    const url = request.url
    if (url.startsWith("dailybrain://save")) act(() => saveToNotion(concept))
    else if (url.startsWith("dailybrain://append")) found && act(() => appendToNotion(concept, found))
    else if (url.startsWith("https://")) Safari.open(url)
    else return true
    return false
  }

  await view.loadHTML(detailHTML(concept, issue))
  await view.present()
}

// ───────────────────────── Başlangıç ─────────────────────────

async function menu() {
  const card = today()
  const a = new Alert()
  a.title = "The Daily Brain"
  a.message = `${issueLabel(card.issue)}: ${card.concept.name}`
  a.addAction("Open today's card")
  a.addAction("Notion setup")
  a.addAction("Preview small")
  a.addAction("Preview medium")
  a.addAction("Preview large")
  a.addCancelAction("Close")
  const choice = await a.presentSheet()
  if (choice === 0) await showDetail(card.concept, card.issue)
  if (choice === 1) await setupNotion()
  if (choice === 2) await buildWidget("small", card).presentSmall()
  if (choice === 3) await buildWidget("medium", card).presentMedium()
  if (choice === 4) await buildWidget("large", card).presentLarge()
}

async function main() {
  if (config.runsInWidget || config.runsInAccessoryWidget) {
    let widget
    try {
      widget = buildWidget(config.widgetFamily || "medium", today())
    } catch (e) {
      console.error(e)
      widget = fallbackWidget()
    }
    Script.setWidget(widget)
    return
  }
  const query = args.queryParameters || {}
  if (query.view === "detail") {
    // Widget henüz yenilenmemiş olabilir: ekranda hangi kart varsa o açılır.
    const state = loadState()
    const shown = CONCEPTS.find((c) => c.id === query.id)
    const day = shown && Object.keys(state.days).sort().reverse().find((d) => state.days[d] === shown.id)
    if (day) return showDetail(shown, issueNumber(state, day))
    if (shown) return showDetail(shown, null)
    const card = today()
    return showDetail(card.concept, card.issue)
  }
  await menu()
}

await main()
Script.complete()
