#!/usr/bin/env node
// Turn the `vscode-web` folder produced by `npm run gulp vscode-web-min-ci` into
// something GitHub Pages can serve.
//
// The build emits `out/vs/code/browser/workbench/workbench.html`, which is a
// template: a Node server (scripts/code-web.js, code-server, vscode.dev) fills in
// {{WORKBENCH_WEB_CONFIGURATION}}, {{WORKBENCH_WEB_BASE_URL}} and friends on every
// request. Pages serves static files, so this script renders that template once,
// at build time, and writes it out as index.html.
//
// Everything is written relative to the page, so the site also works when Pages
// serves it from a sub-path such as https://user.github.io/<repo>/.
//
// usage: node make-static-site.mjs <vscode-web dir> <output dir>

import { cp, mkdir, readFile, stat, writeFile } from 'node:fs/promises';
import { randomBytes } from 'node:crypto';
import path from 'node:path';
import process from 'node:process';
import { fileURLToPath } from 'node:url';

// the repository root, wherever this script is run from
const repoRoot = path.dirname(path.dirname(fileURLToPath(import.meta.url)));

const [src, dest] = process.argv.slice(2);

if (!src || !dest) {
	console.error('usage: make-static-site.mjs <vscode-web dir> <output dir>');
	process.exit(1);
}

const exists = async (p) => {
	try {
		await stat(p);
		return true;
	} catch {
		return false;
	}
};

const workbenchHtml = path.join(src, 'out/vs/code/browser/workbench/workbench.html');

if (!(await exists(workbenchHtml))) {
	console.error(`missing ${workbenchHtml} - did the web build actually run?`);
	process.exit(1);
}

let version = '0.0.0';
const builtPackageJson = path.join(src, 'package.json');
if (await exists(builtPackageJson)) {
	version = JSON.parse(await readFile(builtPackageJson, 'utf8')).version ?? version;
}

const commit = process.env.VSCODE_COMMIT ?? '';

const configuration = {
	productConfiguration: {
		embedderIdentifier: 'web',
		version,
		commit
	},
	// No trust prompt: the only workspace this page opens is the browser one it
	// creates itself, so asking the user to trust it would just be a click.
	enableWorkspaceTrust: false,
	webviewEndpoint: './out/vs/workbench/contrib/webview/browser/pre/',
	developmentOptions: { logLevel: 'Info' }
};

await mkdir(dest, { recursive: true });
await cp(src, dest, { recursive: true });

// The app identity. These are generated from branding/taif-icon-256.png at the sizes the
// page and manifest.json ask for, and they replace the stock Code - OSS icons.
for (const [from, to] of [
	['branding/favicon.ico', 'favicon.ico'],
	['branding/code-192.png', 'code-192.png'],
	['branding/code-512.png', 'code-512.png']
]) {
	const source = path.join(repoRoot, from);
	if (!(await exists(source))) {
		console.error(`missing ${from} - regenerate the icons from branding/taif-icon-256.png`);
		process.exit(1);
	}
	await cp(source, path.join(dest, to));
}

// The page is blank, not broken, when these are missing, so check them here.
// workbench.js/workbench.css come from the browser shell entry that
// patches/0002-web-workbench-shell-entry.patch adds to the web build target.
for (const relative of [
	'out/vs/code/browser/workbench/workbench.js',
	'out/vs/code/browser/workbench/workbench.css'
]) {
	if (!(await exists(path.join(dest, relative)))) {
		console.error(`missing ${relative} in the build output`);
		console.error('the web target built the workbench library but not the browser shell that boots it;');
		console.error('check that patches/0002-web-workbench-shell-entry.patch was applied before the build.');
		process.exit(1);
	}
}

let html = await readFile(workbenchHtml, 'utf8');

// These four are copied to the root of the build output by the gulp packaging
// task, not to resources/server, so point them at where they really land.
html = html
	.replaceAll('{{WORKBENCH_WEB_BASE_URL}}/resources/server/favicon.ico', './favicon.ico')
	.replaceAll('{{WORKBENCH_WEB_BASE_URL}}/resources/server/manifest.json', './manifest.json')
	.replaceAll('{{WORKBENCH_WEB_BASE_URL}}/resources/server/code-192.png', './code-192.png')
	.replaceAll('{{WORKBENCH_WEB_BASE_URL}}/resources/server/code-512.png', './code-512.png');

// The base URL is a per-request value on a server. On Pages the workbench sits
// at the site root, so resolve it against the page itself; this keeps working
// under /<repo>/ as well.
html = html.replace(', window.location.origin)', ', window.location.href)');

// Same substitution the Node server does (src/vs/server/node/webClientServer.ts:
// renderWorkbenchTemplate), including HTML attribute encoding: the workbench
// config is JSON and goes inside a double-quoted attribute.
const escapeAttribute = (value) => value.replace(/[&<>"']/g, (ch) => ({
	'&': '&amp;',
	'<': '&lt;',
	'>': '&gt;',
	'"': '&quot;',
	"'": '&#39;'
}[ch]));

const values = {
	WORKBENCH_WEB_BASE_URL: '.',
	WORKBENCH_NLS_FALLBACK_URL: './out/nls.messages.js',
	WORKBENCH_NLS_URL: '',
	WORKBENCH_AUTH_SESSION: '',
	WORKBENCH_WEB_CONFIGURATION: JSON.stringify(configuration),
	WORKBENCH_SCRIPT_NONCE: randomBytes(16).toString('base64url')
};

html = html.replace(/\{\{([^}]+)\}\}/g, (_match, key) => escapeAttribute(values[key] ?? 'undefined'));

// No translation build, so there is no non-English NLS bundle; drop the empty
// script tag instead of leaving src="".
html = html.replace(/\s*<script type="module" src=""><\/script>/g, '');

const left = html.match(/\{\{[A-Z_]+\}\}/g);
if (left) {
	console.error(`placeholders left in the template: ${[...new Set(left)].join(', ')}`);
	process.exit(1);
}

// اللغة العربية افتراضي: المحرر بيقرا اللغة المختارة من localStorage،
// فبنحطها قبل ما يشتغل، من غير ما نتغلب على اختيار المستخدم لو اختار حاجة تانية
const localeSeed = `<script nonce="${values.WORKBENCH_SCRIPT_NONCE}">try{if(!localStorage.getItem('vscode.nls.locale')){localStorage.setItem('vscode.nls.locale','ar');localStorage.setItem('vscode.nls.languagePackExtensionId','skepr.vscode-language-pack-ar');}}catch(e){}</script>`;
html = html.replace('</head>', () => localeSeed + '\n</head>');

// الزجاج: ستايل واحد بيتحط في الصفحة، فمش محتاجين باتش على المحرر
const glass = path.join(repoRoot, 'styles/glass.css');
if (await exists(glass)) {
	const css = await readFile(glass, 'utf8');
	html = html.replace('</head>', () => `<style>\n${css}\n</style>\n</head>`);
}

await writeFile(path.join(dest, 'index.html'), html, 'utf8');
await writeFile(path.join(dest, '.nojekyll'), '');

console.log(`index.html written for Code - OSS ${version}${commit ? ` (${commit.slice(0, 12)})` : ''}`);
console.log(`site: ${dest}`);
