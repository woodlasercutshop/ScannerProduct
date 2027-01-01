// Сборка сервера в один файл: node src/build.mjs <папка node_modules>
import { createRequire } from 'node:module'; import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const H = path.dirname(fileURLToPath(import.meta.url)), NM = path.resolve(process.argv[2] || 'node_modules'), OUT = path.join(H, '..', 'vitrina'); fs.mkdirSync(OUT + '/db', { recursive: true });
const r = await createRequire(NM + '/')('esbuild').build({ entryPoints: [H + '/server.mjs'], outfile: OUT + '/server.mjs', bundle: true, platform: 'node', format: 'esm', target: 'node20', nodePaths: [NM], legalComments: 'none', charset: 'utf8', banner: { js: "import { createRequire as __cr } from 'node:module'; const require = __cr(import.meta.url);" } });
console.log('server.mjs', fs.statSync(OUT + '/server.mjs').size, r.warnings.length);
