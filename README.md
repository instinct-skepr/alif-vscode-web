# الف في المتصفح — Code - OSS for the web with RTL and the Alif extension

Builds Code - OSS (the open-source VS Code) for the browser, with these additions:

1. **`patches/0001-rtl-autodetect.patch`** — per-line RTL detection from
   [microsoft/vscode#311934](https://github.com/microsoft/vscode/pull/311934). A line that
   contains Arabic is laid out right-to-left on its own; an English line next to it stays
   left-to-right. It adds the editor setting `editor.rtlAutoDetect` (off by default; the
   Alif extension turns it on for `.alif` files).
2. **`patches/0002-web-workbench-shell-entry.patch`** — the web build target bundles the
   workbench as a library (`vs/workbench/workbench.web.main.internal`) and not the browser
   shell (`vs/code/browser/workbench/workbench`) that `workbench.html` loads and that calls
   `create()`. Without this the page loads and stays blank. The patch adds the shell to the
   web target's entry points and to its CSS entry points.
3. **`extensions/alif`** — the Alif extension from
   [iskepr/AlifExtension](https://github.com/iskepr/AlifExtension), packaged as a built-in
   **web** extension: language, grammar, snippets, theme, icon theme, hover, completion,
   formatter and diagnostics, plus the RTL command. It is one CommonJS file, because the
   browser extension host loads the entry with `new Function(...)` and a `require` that only
   knows `vscode` — no relative requires, no ES modules. The same file is the `main` entry,
   so the Linux build loads it as a normal node extension. See `extensions/alif/README.md`.
4. **`patches/0003-browser-workspace-folder.patch`** — a writable workspace that lives in the
   browser. It registers an IndexedDB file system (`alif-fs:`) and opens `alif-fs:/alif` as
   the workspace folder on load, so the page starts with a folder open and *New File*,
   save and reload all work with no remote and no server.
5. **`patches/0004-rtl-gutter.patch`** — the gutter on the right. It adds the editor option
   `editor.rtlGutter`: the line numbers, the folding strip and the glyph margin move to the
   right edge, the text starts at the left, and the code runs right up to the numbers with no
   extra gap between them. The Alif extension turns it on for `.alif` files.

GitHub Actions builds it on Microsoft's public code, publishes the static output to GitHub
Pages, and builds the Linux x64 and Windows x64 apps. One release with a fixed tag,
`alif-latest`, carries all three artefacts, and it is only published when all three builds
succeed:

| artefact | how to run it |
| --- | --- |
| `alif-web.zip` | unzip and serve it as a static site (the Pages site is the same files) |
| `VSCode-linux-x64.tar.gz` | untar, then `./VSCode-linux-x64/code` |
| `VSCode-win32-x64.zip` | unzip, then `Code.exe`. A portable build, not a setup.exe |

The scheduled run resolves stable every morning and skips the build when neither our code nor
VS Code has moved since the last green run. The release is never deleted first: the assets of
the last good build are only replaced once a new build has succeeded, so a failed run leaves
the previous release in place.

Workspace trust is switched off in the web build only, by `scripts/make-static-site.mjs`, which
writes the web page's configuration. That is the flag the browser workbench reads
(`IWorkbenchConstructionOptions.enableWorkspaceTrust`); the desktop app is not built from that
page and never sees it, so it keeps asking before it trusts a folder. The web app can only ever
open the folder it creates itself in the browser.

Nothing is built on anyone's laptop.

The icon comes from `branding/taif-icon-256.png`: `scripts/make-static-site.mjs` copies the
favicon and the 192/512 icons into the site, the Linux job copies the 512 one over the
packaged app's window icon, and the Windows job copies `branding/code.ico` over the icon the
exe is built with. `branding/taif-*.png` are the same mark at the other sizes.

## Which VS Code it builds

Nothing is pinned. The `resolve` job asks Microsoft's own stable update endpoint
(`https://update.code.visualstudio.com/api/update/linux-x64/stable/latest`) for the current
stable version and its commit, and the web, Linux and Windows jobs all build that commit. The
build that was current when this was written is 1.151.1,
`5333c1dd678257d8b3d71cbd683e0923ad2d3d0d`.

The trade is real: the editor code these patches touch moves with every release, so a new
stable can break a patch without warning. The patch step is therefore strict. Each patch is
applied on its own and a failure stops the job with an error naming the patch, the file and
the hunk, instead of building an editor with the patch missing. `.github/workflows/check-upstream.yml`
runs the same check every morning against whatever stable is current, so a break shows up
there before he hits it.

### What was repaired in the upstream patch

The PR as published does not compile. Two hunks are malformed:

- `standaloneEnums.ts` adds `rtlAutoDetect = 161` while `wordWrapIndicator = 161` stays,
  and adds a second `doubleClickSelectsBlock = 174` with no comma after it.
- `editorOptions.ts` inserts the new member in the middle of the `EditorOption` const enum,
  which renumbers every option after it and leaves `standaloneEnums.ts` / `monaco.d.ts`
  (which carry explicit numbers) out of sync.

This repo's patch keeps the feature and fixes the plumbing:

- the enum member is appended at the end of `EditorOption`, so existing ordinals do not move;
- `standaloneEnums.ts` and `monaco.d.ts` get the new member at the end (`rtlAutoDetect = 180`
  on 1.151.1, with `rtlGutter = 181` added by patch 0004), and the duplicated
  `doubleClickSelectsBlock` line is dropped;
- `_getTextDirection()` and the four tests are kept as the author wrote them.

All four patches apply in order to 1.151.1 with no fuzz.

## How the build works

`.github/workflows/build-pages.yml` follows Microsoft's own web pipeline
(`build/azure-pipelines/web/product-build-web.yml`):

```
node build/npm/preinstall.ts
npm ci
npm run gulp core-ci            # type-check (tsgo), transpile, bundle
npm run gulp vscode-web-min-ci  # -> ../vscode-web
```

then `scripts/make-static-site.mjs` turns that folder into a site.

The Alif extension is picked up automatically: the web build packages every
`extensions/*/package.json` that has a `browser` entry (`isWebExtension()` in
`build/lib/extensions.ts`), so the only wiring is copying the folder in before the build.
The workflow fails early if the manifest ever loses its `browser` entry.

### Why the extra script

`vscode-web` has no `index.html`. It ships
`out/vs/code/browser/workbench/workbench.html`, a template whose
`{{WORKBENCH_WEB_CONFIGURATION}}`, `{{WORKBENCH_WEB_BASE_URL}}` and `{{...NONCE}}`
placeholders are normally filled in per request by a Node server (`scripts/code-web.js`,
code-server, vscode.dev). Pages serves files, so `scripts/make-static-site.mjs` renders the
template once at build time, HTML-attribute-encodes the config the same way
`renderWorkbenchTemplate()` in `src/vs/server/node/webClientServer.ts` does, and resolves
the base URL against the page so the site also works under `/<repo>/`.

## Moving to a newer VS Code

1. Nothing to change in the workflow: it resolves the current stable by itself.
2. When a patch stops applying, re-apply it by hand against the new commit; the editor code
   around `_getTextDirection()` and the `EditorOption` enum does move. Keep the new enum
   members last, and renumber `standaloneEnums.ts` and `monaco.d.ts` to match, then regenerate
   the patch with `git diff` from a checkout at that commit.
3. If `vscode-web-min-ci` or `core-ci` no longer exist, look at
   `build/gulpfile.vscode.web.ts` and the Azure web pipeline for their new names.
4. `scripts/make-static-site.mjs` fails loudly if a placeholder is left unfilled, so a
   template change shows up as a red build rather than a blank page.

## Running it locally

Needs Node from `.nvmrc` (24.18.0), about 10 GB of disk and a machine with more than 2 GB
of RAM. The full sequence is the four commands above, then:

```
node scripts/make-static-site.mjs ../vscode-web site
npx http-server site      # or any static file server
```

`./scripts/code-web` in the VS Code checkout is the developer server, and it does not use
this repo's index.html.

## What works in the browser, and what does not

Works: the editor, the Alif language (colours, snippets, hover, completion, formatting,
indent diagnostics), the Alif theme and file icons, per-line RTL via `editor.rtlAutoDetect`,
line numbers on the right via `editor.rtlGutter` (both on for `.alif` files), and
`الف: افتح مثال` to open a sample file.

It also opens with a workspace folder ready, so files can be created and saved:

- The folder is `alif` in the explorer, backed by the browser's IndexedDB. The first time the
  page opens it holds one example file (`example.alif`).
- A new file goes in that folder and stays there after a reload, a tab close, or a browser
  restart, on the same browser profile. Nothing is uploaded anywhere.
- The folder is per browser profile: clearing the site's data, or another browser or another
  device, starts empty. There is no sync between them.

The editor also opens with a set of default settings (minimap off, tabs hidden, activity bar
on top, sidebar on the right, autosave after a delay, Abyss theme, 15px text, the Alif gutter
and RTL options). They live in `contributes.configurationDefaults` of `extensions/alif`, so
they apply to the web build and to the Linux build alike, and any of them can be overridden
in the user's own settings.

Does not work, by nature of a browser:

- **Running Alif programs.** The desktop extension spawns the `alif` interpreter through
  `child_process`. The button is still there and explains this instead of failing silently.
- **Installing extensions from the Marketplace**, settings sync, terminals, remote: this
  build has no extension gallery or sync service configured.

## Layout

```
.github/workflows/build-pages.yml                build + deploy
patches/0001-rtl-autodetect.patch                PR #311934, repaired (see above)
patches/0002-web-workbench-shell-entry.patch     makes the web target emit the browser shell
patches/0003-browser-workspace-folder.patch      IndexedDB workspace folder so files can be saved
patches/0004-rtl-gutter.patch                    line numbers and gutter on the right
extensions/alif/                                 Alif extension, web build
                                                 (also carries the default settings, see below)
scripts/make-static-site.mjs                     vscode-web -> Pages-ready site
branding/                                        the app icon, generated from taif-icon-256.png
```
