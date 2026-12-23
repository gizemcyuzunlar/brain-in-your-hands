// MediaPipe'ın WebAssembly dosyalarını node_modules'tan public/ içine kopyalar.
// Böylece uygulama hiçbir CDN'e bağlanmadan, tamamen kendi sunucusundan çalışır.
import { cp } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

const from = fileURLToPath(new URL('../node_modules/@mediapipe/tasks-vision/wasm', import.meta.url));
const to = fileURLToPath(new URL('../public/mediapipe/wasm', import.meta.url));
await cp(from, to, { recursive: true });
