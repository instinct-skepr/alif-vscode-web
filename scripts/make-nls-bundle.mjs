#!/usr/bin/env node
// بيولّد حزمة نصوص المحرر بالعربي من حزمة اللغة.
// المفاتيح في main.i18n.json بنفس ترتيب nls.keys.json، فالربط مباشر:
// كل نص ليه ترجمة بياخدها، واللي ملهوش بيفضل إنجليزي.
//
// الاستخدام: node scripts/make-nls-bundle.mjs <build dir> [pack path]
import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';

const dir = process.argv[2];
const packPath = process.argv[3] ?? 'extensions/vscode-language-pack-ar/translations/main.i18n.json';

if (!dir) {
	console.error('usage: make-nls-bundle.mjs <build dir> [pack path]');
	process.exit(1);
}

const keys = JSON.parse(await readFile(path.join(dir, 'out/nls.keys.json'), 'utf8'));
const english = JSON.parse(await readFile(path.join(dir, 'out/nls.messages.json'), 'utf8'));
const pack = JSON.parse(await readFile(packPath, 'utf8'));
const contents = pack.contents ?? {};

const out = [];
let translated = 0;
let index = 0;

for (const [mod, list] of keys) {
	const mine = contents[mod] ?? {};
	for (const key of list ?? []) {
		const en = english[index++];
		const ar = mine[key];
		if (typeof ar === 'string' && ar.trim() !== '') {
			out.push(ar);
			translated++;
		} else {
			out.push(en);
		}
	}
}

// لو الأرقام ما طابقتش، الترتيب اتغيّر ومفيش أمان نكمل
if (out.length !== english.length) {
	console.error(`nls: ${out.length} نصوص مقابل ${english.length} في الحزمة الأصلية، الترتيب مش متطابق`);
	process.exit(1);
}

const header = `/*---------------------------------------------------------
 * نصوص المحرر بالعربي، مولّدة من extensions/vscode-language-pack-ar
 * ${translated} من ${english.length} نص مترجم، والباقي إنجليزي.
 *--------------------------------------------------------*/`;
const body = `globalThis._VSCODE_NLS_MESSAGES=${JSON.stringify(out)};`;

await writeFile(path.join(dir, 'out/nls.messages.js'), `${header}\n${body}\n`, 'utf8');
await writeFile(path.join(dir, 'out/nls.messages.json'), `${JSON.stringify(out)}\n`, 'utf8');

console.log(`nls: ${translated} / ${out.length} نص بالعربي (${((translated / out.length) * 100).toFixed(1)}%)`);
