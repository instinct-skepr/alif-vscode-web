# alif-vscode-web - Agent Guide

Code - OSS built from Microsoft's current stable with five patches, plus the Alif extension
(`extensions/alif`), published as a static site on GitHub Pages, as a Linux x64 tarball and
as a Windows x64 zip, all in one release with the tag `alif-latest`. The extension also ships
on its own to Open VSX.

## Language
Reply to the owner in Arabic. Code, paths, commits and technical terms stay in English.
Comments in code: Arabic, one line, only when the reason is not obvious from the code itself.

## Read this first (save tokens)
- `extensions/alif/src/web.js` is one CommonJS file on purpose. Do not split it and do not
  add a `require` of anything but `vscode`: the browser extension host loads it with
  `new Function` and a `require` that knows only `vscode`. `extensions/alif/DEVELOPING.md`
  explains why, and it is not packaged.
- Never read: `vscode/` (the checkout is not in this repo), `vscode-web/`, `site/`,
  `node_modules/`, `artifacts/`. All of them are build output.
- The build is three parallel jobs in `.github/workflows/build-pages.yml` (web, linux,
  windows) plus `resolve` and `release`. A change to one job almost always needs the same
  change in the other two.
- `patches/*.patch` apply in name order to whatever stable `resolve` finds that morning.
  There is no pinned commit anywhere, so a patch can stop applying without anyone touching
  this repo. `check-upstream.yml` runs the same check every morning.

## Repository map
| Path | What |
|---|---|
| `patches/0001-rtl-autodetect.patch` | per-line RTL, from microsoft/vscode#311934, repaired (see README) |
| `patches/0002-web-workbench-shell-entry.patch` | makes the web target emit the browser shell |
| `patches/0003-browser-workspace-folder.patch` | IndexedDB workspace folder so files can be saved |
| `patches/0004-rtl-gutter.patch` | line numbers and the gutter on the right |
| `patches/0005-startup-fallback.patch` | the "still downloading" message on the page |
| `extensions/alif/` | the Alif extension: language, grammar, snippets, theme, icons, providers |
| `extensions/alif/app.defaults.json` | editor chrome the app ships with, merged into the built-in copy at build time |
| `scripts/make-static-site.mjs` | turns `vscode-web` into a Pages-ready site, and inlines `styles/glass.css` into it |
| `styles/glass.css` | the glass look: blur, edges, shadows. The web page inlines it, the desktop jobs append it to `workbench.desktop.main.css` |
| `branding/` | the app icon set |

## The extension
- `package.json` `main` and `browser` both point at `src/web.js`. Both must load. Anything
  desktop-only needs an `isWeb()` guard, and the guard has to leave the feature working on
  desktop and saying why in the browser.
- No Node APIs: no `child_process`, `fs`, `path`, `os`, `process`. Files go through
  `vscode.workspace`.
- `app.defaults.json` never goes into `package.json`. Those settings belong to the app build
  and are merged by the workflow; publishing them would rearrange the editor of anyone who
  installs the extension from a marketplace.
- `configurationDefaults` in the manifest stays `[alif]`-scoped. A global default in a
  language extension is a bug.

## What to run before proposing a change
There is no local build: the editor needs about 10 GB of disk, more than 2 GB of RAM and
roughly half an hour. Verification is:

```bash
node --check extensions/alif/src/web.js          # syntax
cd extensions/alif && npx @vscode/vsce package   # packages, and prints the file list
unzip -l aliflang-*.vsix                         # nothing stray, LICENSE and README inside
git apply --check patches/*.patch                # only inside a checkout of the resolved commit
```

For a change to `web.js`, also load it the way the browser does: `new Function('module',
'exports', 'require', source)` with a `require` that throws for anything but `vscode`, then
call `activate()` with a stub `vscode` module and a stub context. If it throws there, it
throws in the browser.

The real check is the workflow: a red build names the job and the step. Do not merge a
change to the workflow without watching one run of it.

## Performance rules
- The page loads three files: `workbench.js` (27 MB, 7 MB gzipped), `workbench.css` (2.4 MB)
  and `nls.messages.js` (1.7 MB). That is the paint cost, and it is upstream VS Code code.
  Do not pretend a change fixed it.
- The artifact is what the release ships. Dead weight in it (a second copy of the bundle, the
  sessions entry, unused language servers, `nls.*.json`) is removed in the "Trim the web
  build" step. If you add something to that list, measure it first and say the number in the
  comment.
- Inside the extension, work that touches the whole document goes through a debounce or a
  cache keyed on `document.version`. Nothing runs on every keystroke.

## The UI language
There is no official Arabic language pack: microsoft/vscode-loc ships 14 locales and Arabic is not
one of them, and `MS-CEINTL.vscode-language-pack-ar` does not exist on the Marketplace or on Open
VSIX. The workbench has no RTL layout either. Until the owner decides to maintain a pack of our own,
the UI stays English and the Arabic is in the content: the editor, the extension strings and the
per-line RTL. Do not claim the editor is in Arabic.

## Red lines
- Never commit to `main` and never merge. Work on a branch, open a PR, and let the owner merge.
- Never publish to Open VSX or create an account. The owner publishes.
- Never delete or rewrite the `alif-latest` release by hand. The release job replaces its
  assets only after all three builds succeed, and that order is the whole safety net.
- Never make a patch step non-fatal, and never let a build continue with a patch missing.
- Never move the new `EditorOption` members out of the end of the enum: `standaloneEnums.ts`
  and `monaco.d.ts` carry explicit numbers, and renumbering them silently breaks the RTL
  options.
- No new dependencies in the extension. It has none, and that is why it packages in 52 KB.

## Style
- Shortest code that reads. One-line Arabic comments only where the reason is not obvious.
- Manifest strings, command titles and settings descriptions are Arabic, and they are part of
  the product; change them with the owner's words, not your own.
- Arabic text in this repo: `آخر` not `أخر`, no tashkeel in new copy.
- Do not invent features, numbers or benchmarks. If a number was not measured, say it was
  not measured.

## Git, review and release
- Branch off `main`, one PR per piece of work, related fixes together. The owner merges.
- The owner runs every diff through several AI reviewers and expects each note judged on its
  merits: apply the right ones, reject the wrong ones with a one-line reason.
- `main` deploys the Pages site and the `alif-latest` release. There is no staging.

## Known deviations (do not copy them, fix only when asked)
- The `sessions` surface and the second copy of the workbench bundle are still built before
  they are trimmed. Removing them from the build target would be cheaper than deleting them
  afterwards, but it means patching esbuild's entry list.
- `node_modules/@vscode/tree-sitter-wasm` (24 MB) ships and is referenced from the workbench
  bundle. It is probably never fetched for `.alif`, but nothing here proves that.
- The snippets put a `:` at the end of block openers (`دالة اسم():`), while the example file
  and `web.js` write blocks without one. One of the two is wrong; the owner has not said which.
- The desktop and Windows builds still bundle every language server the web build drops.
