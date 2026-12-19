// Decodifica media-src/**/*.b64 para public/media/** antes do build.
// A mídia fica em base64 no repo porque o push disponível só aceita texto.
import { readdirSync, readFileSync, writeFileSync, mkdirSync, statSync } from 'fs';
import { join, dirname } from 'path';
const walk = (dir) => readdirSync(dir).flatMap((n) => {
  const p = join(dir, n);
  return statSync(p).isDirectory() ? walk(p) : [p];
});
for (const file of walk('media-src')) {
  if (!file.endsWith('.b64')) continue;
  const out = join('public/media', file.slice('media-src/'.length, -4));
  mkdirSync(dirname(out), { recursive: true });
  writeFileSync(out, Buffer.from(readFileSync(file, 'utf8'), 'base64'));
}
console.log('media decodificada para public/media');
