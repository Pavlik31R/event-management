// Розмір ресурсів, які браузер завантажує на старті (з dist/index.html), у стисненому вигляді.
//   npm run build && node scripts/initial-size.mjs
import { readFileSync } from 'node:fs';
import { gzipSync, brotliCompressSync } from 'node:zlib';

const html = readFileSync('dist/index.html', 'utf-8');
const files = [...html.matchAll(/(?:href|src)="(\/assets\/[^"]+)"/g)].map((m) => m[1]);

let totalGzip = 0;
let totalBrotli = 0;
let totalRaw = 0;
console.log('Початкове завантаження:');
for (const file of [...new Set(files)]) {
  const buffer = readFileSync(`dist${file}`);
  const gzip = gzipSync(buffer).length;
  const brotli = brotliCompressSync(buffer).length;
  totalRaw += buffer.length;
  totalGzip += gzip;
  totalBrotli += brotli;
  console.log(`  ${file.padEnd(42)} ${(buffer.length / 1024).toFixed(1).padStart(7)} кБ  gzip ${(gzip / 1024).toFixed(1).padStart(6)} кБ`);
}
console.log(`\nРАЗОМ: ${(totalRaw / 1024).toFixed(0)} кБ, gzip ${(totalGzip / 1024).toFixed(1)} кБ, brotli ${(totalBrotli / 1024).toFixed(1)} кБ`);
