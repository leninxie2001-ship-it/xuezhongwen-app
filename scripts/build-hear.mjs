// Copies the program that runs the speech model in browsers (ONNX Runtime Web, MIT License) to public/hear/ort/.
// The model itself is in the repository, in public/hear/zh-1/. `npm run build:web` runs this; run it once by hand
// before `npx expo start --web`.
import { copyFileSync, mkdirSync, rmSync } from 'node:fs';

const from = 'node_modules/onnxruntime-web/dist', to = 'public/hear/ort';
rmSync(to, { recursive: true, force: true });
mkdirSync(to, { recursive: true });
for (const f of ['ort.wasm.min.js', 'ort-wasm-simd-threaded.mjs', 'ort-wasm-simd-threaded.wasm']) copyFileSync(`${from}/${f}`, `${to}/${f}`);
