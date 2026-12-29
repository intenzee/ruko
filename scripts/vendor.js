// Copies the picture-reading engine and fonts out of node_modules so the app loads nothing from other sites.
import { cpSync, mkdirSync } from 'node:fs';
const nm = 'node_modules/', out = 'public/vendor/';
mkdirSync(out + 'core', { recursive: true }); mkdirSync(out + 'lang', { recursive: true }); mkdirSync(out + 'fonts', { recursive: true });
cpSync(nm + 'tesseract.js/dist/tesseract.esm.min.js', out + 'tesseract.esm.min.js');
cpSync(nm + 'tesseract.js/dist/worker.min.js', out + 'worker.min.js');
for (const v of ['-', '-simd-', '-relaxedsimd-']) cpSync(`${nm}tesseract.js-core/tesseract-core${v}lstm.wasm.js`, `${out}core/tesseract-core${v}lstm.wasm.js`);
for (const l of ['eng', 'hin', 'ben']) cpSync(`${nm}@tesseract.js-data/${l}/4.0.0_best_int/${l}.traineddata.gz`, `${out}lang/${l}.traineddata.gz`);
for (const f of ['mukta/files/mukta-latin-400', 'mukta/files/mukta-latin-700', 'mukta/files/mukta-latin-800', 'mukta/files/mukta-devanagari-400', 'mukta/files/mukta-devanagari-700', 'mukta/files/mukta-devanagari-800', 'hind-siliguri/files/hind-siliguri-bengali-400', 'hind-siliguri/files/hind-siliguri-bengali-700'])
  cpSync(`${nm}@fontsource/${f}-normal.woff2`, `${out}fonts/${f.split('/').pop()}.woff2`);
