// Her şeyi birbirine bağlayan dosya: arayüz ↔ sahne ↔ el takibi.
import { createBrainScene } from './brainScene.js';
import { createGestureTracker } from './gestures.js';
import { createHandTracker, describeCameraError } from './handTracking.js';
import { GROUPS } from './anatomy.js';

const $ = (id) => document.getElementById(id);
const canvas = $('scene');
const status = $('status');
const cameraButton = $('camera');
const preview = $('preview');

const setStatus = (text) => {
  // Aynı metni tekrar yazma (ekran okuyucular her karede konuşmasın).
  if (status.textContent !== text) status.textContent = text;
};

let brain;
try {
  brain = createBrainScene(canvas);
} catch (error) {
  $('loading').textContent = 'WebGL is not available in this browser.';
  throw error;
}
brain
  .load('/models/brain.glb')
  .then(() => {
    $('loading').hidden = true;
    openButton.disabled = false;
  })
  .catch((error) => {
    console.error(error);
    $('loading').textContent = 'The brain model could not be loaded.';
  });

// ---- Açık beyin: bölge listesi, isim etiketi, bilgi kartı ----
const openButton = $('open');
const legend = $('legend');
const tooltip = $('tooltip');
let focused = null;

const fullName = (part) => (part.side ? `${part.nameTr} · ${part.side.toLocaleLowerCase('tr')}` : part.nameTr);

function showTooltip(part, x, y) {
  brain.hover(part?.id ?? null);
  tooltip.hidden = !part;
  if (!part) return;
  tooltip.textContent = fullName(part);
  tooltip.style.left = `${Math.min(x, innerWidth - tooltip.offsetWidth - 20)}px`;
  tooltip.style.top = `${y}px`;
}

function showInfo(group, title, english = '') {
  $('info').hidden = !group;
  if (!group) return;
  $('info-group').textContent = group.label;
  $('info-name').textContent = title ?? group.label;
  $('info-text').textContent = group.info;
  $('info-en').textContent = english;
}

function select(id) {
  const part = brain.select(id);
  if (part) showInfo(part.group, fullName(part), part.name);
  else showInfo(GROUPS.find((g) => g.id === focused));
}

function focusGroup(id) {
  focused = id;
  brain.focusGroup(id);
  for (const button of legend.children) button.setAttribute('aria-pressed', button.dataset.group === id);
  showInfo(GROUPS.find((g) => g.id === id));
}

for (const group of GROUPS) {
  const button = document.createElement('button');
  button.type = 'button';
  button.dataset.group = group.id;
  button.setAttribute('aria-pressed', 'false');
  button.style.setProperty('--c', `#${group.color.toString(16).padStart(6, '0')}`);
  button.append(document.createElement('i'), group.label);
  button.addEventListener('click', () => focusGroup(focused === group.id ? null : group.id));
  legend.append(button);
}

function showOpenState() {
  const open = brain.isOpen();
  openButton.textContent = open ? 'Close Brain' : 'Open Brain';
  openButton.setAttribute('aria-pressed', open);
  legend.hidden = !open;
  if (!open) {
    focusGroup(null);
    tooltip.hidden = true;
  }
}

openButton.addEventListener('click', () => {
  brain.setOpen(!brain.isOpen());
  showOpenState();
});
addEventListener('keydown', (event) => {
  if (event.key === 'Escape') focusGroup(null);
});

// ---- Fare / dokunmatik (yedek kontrol) ----
let drag = null;
let lastPick = 0;
canvas.addEventListener('pointerdown', (event) => {
  drag = { x: event.clientX, y: event.clientY, moved: 0 };
  tooltip.hidden = true;
  canvas.setPointerCapture(event.pointerId);
});
canvas.addEventListener('pointermove', (event) => {
  if (drag) {
    const dx = event.clientX - drag.x;
    const dy = event.clientY - drag.y;
    brain.rotateBy(dx * 0.008, dy * 0.008);
    drag = { x: event.clientX, y: event.clientY, moved: drag.moved + Math.abs(dx) + Math.abs(dy) };
  } else if (performance.now() - lastPick > 60) {
    // Işın testi pahalıdır; saniyede ~16 kez yeter.
    lastPick = performance.now();
    showTooltip(brain.pick(event.clientX, event.clientY), event.clientX, event.clientY);
  }
});
canvas.addEventListener('pointerup', (event) => {
  // Sürüklemeden bırakıldıysa bu bir tıklamadır.
  if (drag && drag.moved < 6 && brain.isOpen()) select(brain.pick(event.clientX, event.clientY)?.id ?? null);
  drag = null;
});
canvas.addEventListener('pointercancel', () => (drag = null));
canvas.addEventListener('pointerleave', () => showTooltip(null));
canvas.addEventListener(
  'wheel',
  (event) => {
    event.preventDefault();
    brain.scaleBy(Math.exp(-event.deltaY * 0.001));
  },
  { passive: false },
);

// ---- El hareketleri ----
let gestures = createGestureTracker();
const MESSAGES = {
  none: 'No hands detected',
  idle: 'Hand detected · pinch to grab, or show two hands to resize',
  grab: 'Pinching · move your hand to rotate',
  zoom: 'Two hands · move apart or together to resize',
  point: 'Pointing · hold still on a part or button to select',
};

// ---- Parmakla işaret etme: imleç bir hedefte beklerse "tıklar" ----
const DWELL_MS = 900;
const cursorEl = $('cursor');
let dwell = { key: null, since: 0, done: false };

function pointAt(cursor) {
  cursorEl.hidden = !cursor;
  if (!cursor) {
    if (dwell.key) showTooltip(null);
    dwell = { key: null, since: 0, done: false };
    return;
  }
  const x = cursor.x * innerWidth;
  const y = cursor.y * innerHeight;
  cursorEl.style.left = `${x}px`;
  cursorEl.style.top = `${y}px`;

  // Kamerayı kapatma düğmesi hariç: yanlışlıkla kapanmasın.
  const button = document.elementFromPoint(x, y)?.closest('button:not(#camera):not(:disabled)');
  const part = button ? null : brain.pick(x, y);
  showTooltip(part, x, y);

  const key = button ?? part?.id ?? null;
  if (key !== dwell.key) dwell = { key, since: performance.now(), done: false };
  const progress = key && !dwell.done ? Math.min(1, (performance.now() - dwell.since) / DWELL_MS) : 0;
  cursorEl.style.setProperty('--p', progress);
  if (progress === 1) {
    dwell.done = true;
    if (button) button.click();
    else select(part.id);
  }
}

const hands = createHandTracker({
  video: $('video'),
  overlay: $('overlay'),
  onHands(landmarks, aspect) {
    const { mode, dx, dy, scale, cursor } = gestures.update(landmarks, aspect);
    pointAt(cursor);
    brain.rotateBy(dx, dy);
    brain.scaleBy(scale);
    setStatus(MESSAGES[mode]);
  },
  onEnded() {
    showCameraOff('The camera was disconnected.');
  },
});

let cameraOn = false;
function showCameraOff(message) {
  cameraOn = false;
  preview.hidden = true;
  pointAt(null);
  cameraButton.textContent = 'Enable Camera';
  setStatus(message);
}

cameraButton.addEventListener('click', async () => {
  if (cameraOn) {
    hands.stop();
    showCameraOff('Camera off · drag to rotate, scroll to resize');
    return;
  }
  cameraButton.disabled = true;
  preview.hidden = false;
  setStatus('Starting camera and hand tracking…');
  gestures = createGestureTracker();
  try {
    await hands.start();
    cameraOn = true;
    cameraButton.textContent = 'Disable Camera';
  } catch (error) {
    console.error(error);
    showCameraOff(describeCameraError(error));
  } finally {
    cameraButton.disabled = false;
  }
});

$('reset').addEventListener('click', () => {
  brain.reset();
  showOpenState();
});
