# الف — نسخة الويب

This is [iskepr/AlifExtension](https://github.com/iskepr/AlifExtension) (v0.6.7) rebuilt as
a **web extension** so it can ship as a built-in extension inside a browser build of
Code - OSS.

## What changed from the desktop extension

| Desktop (`main: src/extension.js`) | Here (`browser: src/web.js`) |
| --- | --- |
| `src/script/RTL.js` appended `direction: rtl` CSS to `workbench.desktop.main.css`, using `fs` and `sudo-prompt` | `src/rtl.js` toggles the editor setting `editor.rtlAutoDetect`, which the build patches in; `configurationDefaults` turns it on for `[alif]` |
| `src/script/runAlif.js` spawned `alif <file>` via `child_process` | `src/run.js` keeps the command and the shortcut and explains that running needs a local interpreter |
| hover, formatter, completions, auto-import, diagnostics | ported unchanged to ES modules (`src/hover.js`, `formatter.js`, `completions.js`, `autoImport.js`, `diagnostics.js`) |
| `sudo-prompt` dependency | dropped, nothing in a browser can use it |

Two small fixes while porting:

- `diagnostics.js` called `checkTemplateSyntax()`, whose definition is commented out in the
  original, so the first diagnostics run would have thrown. The call is gone.
- `hoverProvider.js` now returns early when the cursor is not on a word, instead of calling
  `document.getText(undefined)` and reading the whole document.

Added: `src/sample.js` (`الف: افتح مثال`, `alt+shift+a`), which opens an untitled Alif
document. A browser build has no folder to open, so this is how the language support is
visible straight away.

Everything else — grammar, snippets, theme, icon theme, menus, keybinding — is the
original manifest, minus the desktop-only `alif.previewScripts` contribution.
