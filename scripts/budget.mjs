// Stops the build when the page gets heavier than the plan permits.
import { readdirSync, readFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';

const problems = [];
const scripts = readdirSync('dist/_astro').filter((f) => f.endsWith('.js'));
const scene = scripts.filter((f) => f.startsWith('scene.'));
const size = scene.reduce((sum, f) => sum + gzipSync(readFileSync(`dist/_astro/${f}`)).length, 0);
if (!scene.length) problems.push('there is no 3D bundle');
if (size > 210_000) problems.push(`the 3D bundle is ${size} bytes (gzip), limit 210000`);
const html = readFileSync('dist/index.html', 'utf8');
for (const [tag] of html.matchAll(/<script\b[^>]*\bsrc=[^>]*>/g)) {
  if (!/\bdefer\b|type="module"/.test(tag)) problems.push(`a script blocks the first paint: ${tag}`);
}
console.log(problems.join('\n') || `budget fine: 3D bundle ${size} bytes (gzip)`);
process.exit(problems.length ? 1 : 0);
