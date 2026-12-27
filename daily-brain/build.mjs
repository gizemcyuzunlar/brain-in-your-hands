// concepts.json + widget.src.js → "The Daily Brain.js" (iPhone'a kopyalanacak tek dosya)
import { readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

const at = (name) => new URL(name, import.meta.url);
export const OUTPUT = at('The Daily Brain.js');

export function build() {
  const concepts = JSON.parse(readFileSync(at('concepts.json'), 'utf8'));
  const rows = concepts.map((c) => `  ${JSON.stringify(c)},`).join('\n');
  const header = [
    '// Variables used by Scriptable.',
    '// These must be at the very top of the file. Do not edit.',
    '// icon-color: purple; icon-glyph: brain;',
    '',
  ].join('\n');
  const source = readFileSync(at('widget.src.js'), 'utf8');
  return header + source.replace('[/*DATA*/]', () => `[\n${rows}\n]`);
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  writeFileSync(OUTPUT, build());
  console.log('Hazır: daily-brain/The Daily Brain.js');
}
