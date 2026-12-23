#!/usr/bin/env node
// كام نص اتترجم في حزمة اللغة، مقابل نصوص المحرر كلها.
// الاستخدام: node scripts/i18n-coverage.mjs <vscode-web dir>
import { readFile } from 'node:fs/promises';
import path from 'node:path';

const src = process.argv[2] ?? 'vscode-web';
const pack = 'extensions/vscode-language-pack-ar/translations/main.i18n.json';

const keys = JSON.parse(await readFile(path.join(src, 'out/nls.keys.json'), 'utf8'));
const translations = JSON.parse(await readFile(pack, 'utf8')).contents ?? {};

let total = 0;
let done = 0;
const perModule = [];
for (const [mod, modKeys] of keys) {
	const list = Array.isArray(modKeys) ? modKeys : [];
	const mine = translations[mod] ?? {};
	const hit = list.filter((k) => typeof mine[k] === 'string' && mine[k].trim() !== '').length;
	total += list.length;
	done += hit;
	if (hit > 0) {
		perModule.push([mod, hit, list.length]);
	}
}

// مفاتيح في الحزمة مش موجودة في المحرر = ترجمة قديمة أو غلط
let stray = 0;
const known = new Map(keys.map(([mod, list]) => [mod, new Set(Array.isArray(list) ? list : [])]));
for (const [mod, entries] of Object.entries(translations)) {
	const set = known.get(mod);
	for (const key of Object.keys(entries)) {
		if (!set || !set.has(key)) {
			stray++;
			console.error(`مفتاح مش موجود في المحرر: ${mod} -> ${key}`);
		}
	}
}

perModule.sort((a, b) => b[1] - a[1]);
for (const [mod, hit, all] of perModule) {
	console.log(`${String(hit).padStart(5)} / ${String(all).padEnd(5)} ${mod}`);
}
console.log(`\nالإجمالي: ${done} / ${total} نص (${((done / total) * 100).toFixed(1)}%)`);
console.log(`مفاتيح مش معروفة: ${stray}`);
if (stray > 0) {
	process.exitCode = 1;
}
